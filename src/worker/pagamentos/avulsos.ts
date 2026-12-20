/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { aniversario } from "../../dominio/vigencia";
import { lerCorpo, validar } from "../../sdk/validacao";
import { type Ambiente, type Politica, exige, iso, Falha } from "../ambiente";
import type { Evento } from "../../aplicacao/eventos/efeitos";

/** Somente a resposta do binding autenticado contém dados usados no efeito. */
type Leitura =
  | { situacao: "sem-pagamento" }
  | { situacao: "aguardar" | "recusado"; contrato: string; cobranca: string }
  | {
      situacao: "confirmado" | "estornado";
      contrato: string;
      cobranca: string;
      conta: string;
      valorMenor: number;
      meio: string;
      inicio: string;
    };

/** Uma consulta não pode avançar o cursor em erro remoto ou converter falha em crédito. */
async function ler(
  e: Ambiente,
  p: Politica,
  produto: string,
  rota: string,
  dados: object,
) {
  exige(e.AMBIENTE === "teste" && e.PAGAMENTOS && p.moeda === "BRL", 503);
  const r = await e.PAGAMENTOS.fetch(
    new Request("https://interno/" + rota, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(4500),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ambiente: e.AMBIENTE,
        conta: p.conta,
        produto,
        ...dados,
      }),
    }),
  );
  exige(
    r.status === 200,
    r.status === 403 ? 403 : 503,
    "pagamento-nao-verificado",
  );
  return (await lerCorpo(r, 4096)) as Leitura;
}

/** MP3. A primeira cobrança válida reserva a compra. Uma segunda exige revisão, nunca nova vigência. */
async function normalizar(
  e: Ambiente,
  p: Politica,
  produto: string,
  v: Leitura,
): Promise<Evento | undefined> {
  if (v.situacao === "sem-pagamento") return;
  const c = await e.DB.prepare(
    `SELECT c.meio,c.criado,o.dados,a.fuso FROM avulsos a
    JOIN contratos c ON a.produto=c.produto AND a.contrato=c.id
    JOIN ofertas o ON o.produto=c.produto AND o.plano=c.plano AND o.oferta=c.oferta AND o.versao=c.versao
    WHERE a.produto=? AND a.contrato=? AND a.ambiente=? AND a.provedor=? AND a.conta=?`,
  )
    .bind(produto, v.contrato, e.AMBIENTE, p.provedor, p.conta)
    .first<{ meio: string; criado: string; dados: string; fuso: string }>();
  if (!("inicio" in v)) {
    // Guardar sem crédito até para recusa. O comprador ainda pode tentar outro cartão.
    exige(c && ["aguardar", "recusado"].includes(v.situacao), 409, "escopo");
    await e.DB.prepare(
      "INSERT INTO avisos_avulsos VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING",
    )
      .bind(produto, v.contrato, v.cobranca, v.situacao, iso(Date.now()))
      .run();
    return;
  }
  exige(
    c &&
      c.meio === v.meio &&
      v.conta === p.conta &&
      v.inicio >= c.criado &&
      Date.parse(v.inicio) <= Date.now() + 300000 &&
      /^\d+$/.test(v.cobranca) &&
      ["confirmado", "estornado"].includes(v.situacao),
    409,
    "escopo",
  );
  const o = JSON.parse(c.dados);
  exige(
    validar("Oferta", o) &&
      o.valorMenor === v.valorMenor &&
      o.moeda === "BRL" &&
      o.renovacao === "manual" &&
      ["mensal", "anual"].includes(o.periodo),
    409,
    "oferta",
  );
  const fim = aniversario(v.inicio, o.periodo === "mensal" ? 1 : 12, c.fuso);
  const r = await e.DB.prepare(
    `UPDATE avulsos SET cobranca=?,aprovado=? WHERE produto=? AND contrato=?
    AND (cobranca IS NULL OR (cobranca=? AND aprovado=?))`,
  )
    .bind(v.cobranca, v.inicio, produto, v.contrato, v.cobranca, v.inicio)
    .run();
  exige(r.meta.changes, 409, "cobranca-divergente");
  return {
    ambiente: e.AMBIENTE,
    produto,
    provedor: p.provedor,
    conta: p.conta,
    evento: v.cobranca + "-" + v.situacao,
    contrato: v.contrato,
    cobranca: v.cobranca,
    moeda: "BRL",
    valorMenor: v.valorMenor,
    inicio: v.inicio,
    fim,
    tipo: v.situacao,
  };
}

/** Só os campos definidos no perfil assinado atravessam o canal privado. */
export async function notificar(
  e: Ambiente,
  p: Politica,
  produto: string,
  req: Request,
) {
  const q = new URL(req.url).searchParams,
    pagamento = q.get("data.id");
  exige(
    q.size === 2 &&
      q.get("type") === "payment" &&
      pagamento &&
      /^[1-9]\d{0,17}$/.test(pagamento),
    403,
    "origem",
  );
  const assinatura = req.headers.get("x-signature"),
    requisicao = req.headers.get("x-request-id");
  exige(
    assinatura &&
      assinatura.length <= 128 &&
      requisicao &&
      requisicao.length <= 128,
    403,
    "assinatura",
  );
  const corpo = (await lerCorpo(req, 16384).catch(() => {
    throw new Falha(400, "entrada-invalida");
  })) as { type: string; live_mode: boolean; data?: { id: unknown } };
  exige(
    corpo?.type === "payment" &&
      corpo.live_mode === false &&
      String(corpo.data?.id) === pagamento,
    403,
    "escopo",
  );
  return normalizar(
    e,
    p,
    produto,
    await ler(e, p, produto, "notificacao", {
      pagamento,
      assinatura,
      requisicao,
    }),
  );
}

/** MP3/E3. Fila indexada por produto com limite de trabalho, recuo e revisão após seis falhas. */
export async function conciliarAvulsos(
  e: Ambiente,
  p: Politica,
  produto: string,
  guardar: (evento: Evento) => Promise<void>,
) {
  const agora = Date.now();
  const fila = await e.DB.prepare(
    `SELECT a.contrato,a.falhas,c.criado,c.fim,c.estado FROM avulsos a
    JOIN contratos c ON c.produto=a.produto AND c.id=a.contrato
    WHERE a.produto=? AND a.ambiente=? AND a.provedor=? AND a.conta=? AND a.proxima<=? AND a.falhas<6
    ORDER BY a.proxima LIMIT 3`,
  )
    .bind(produto, e.AMBIENTE, p.provedor, p.conta, iso(agora))
    .all<{
      contrato: string;
      falhas: number;
      criado: string;
      fim: string | null;
      estado: string;
    }>();
  for (const c of fila.results) {
    let falhas = 0,
      proxima = agora + (c.fim ? 86400000 : 900000);
    try {
      const leitura = await ler(e, p, produto, "consultar", {
        contratacao: c.contrato,
      });
      const evento = await normalizar(e, p, produto, leitura);
      if (evento) await guardar(evento);
      // Uma recusa isolada ainda admite outra tentativa no checkout em aberto.
      if (
        leitura.situacao === "sem-pagamento" &&
        c.estado === "pendente" &&
        agora - Date.parse(c.criado) > 3600000
      ) {
        await e.DB.prepare(
          "UPDATE contratos SET estado='recusado' WHERE produto=? AND id=? AND estado='pendente' AND EXISTS (SELECT 1 FROM avulsos WHERE contrato=? AND cobranca IS NULL)",
        )
          .bind(produto, c.contrato, c.contrato)
          .run();
        proxima = agora + 86400000;
      }
      if (
        c.estado === "recusado" ||
        leitura.situacao === "estornado" ||
        (c.fim && c.fim <= iso(agora))
      )
        proxima = Date.parse("9999-12-31T00:00:00Z");
    } catch {
      falhas = c.falhas + 1;
      proxima = agora + 900000 * 2 ** c.falhas;
    }
    await e.DB.prepare(
      "UPDATE avulsos SET proxima=?,falhas=? WHERE produto=? AND contrato=?",
    )
      .bind(iso(proxima), falhas, produto, c.contrato)
      .run();
  }
}
