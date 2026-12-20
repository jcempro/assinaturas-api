/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import type { Oferta } from "../../sdk/tipos";
import { chaves, type Evento } from "../../aplicacao/eventos/efeitos";
import {
  type Ambiente,
  type Politica,
  digest,
  exige,
  iso,
  chamar,
  politica,
} from "../ambiente";
import { validar } from "../../sdk/validacao";
import { notificar, conciliarAvulsos } from "./avulsos";

/** Somente o adaptador privado autentica e normaliza a mensagem original. */
export async function receber(
  e: Ambiente,
  produto: string,
  p: Politica,
  req: Request,
) {
  exige(e.PAGAMENTOS, 503, "provedor-inativo");
  // A entrega assinada tem canal próprio. Preservar o corpo original e
  // excluir credenciais de sessão e metadados alheios ao perfil contratado.
  exige(
    !req.headers.has("Authorization") &&
      !req.headers.has("Cookie") &&
      (p.provedor === "mercadopago" || !new URL(req.url).search),
    403,
    "origem",
  );
  if (p.provedor === "mercadopago") {
    const evento = await notificar(e, p, produto, req);
    if (evento) await registrar(e, p, produto, evento);
    return;
  }
  const headers = new Headers();
  for (const nome of [
    "Content-Type",
    "Webhook-Id",
    "Webhook-Timestamp",
    "Webhook-Signature",
  ]) {
    const valor = req.headers.get(nome);
    exige(valor, 403, "assinatura");
    headers.set(nome, valor);
  }
  const resposta = await e.PAGAMENTOS.fetch(
    new Request("https://interno/webhook/" + produto, {
      method: "POST",
      headers,
      body: req.body,
      redirect: "error",
      signal: AbortSignal.timeout(4500),
      duplex: "half",
    } as RequestInit),
  );
  exige(resposta.status === 200, 403, "origem");
  return registrar(e, p, produto, (await resposta.json()) as Evento);
}
/** Confirma a entrega somente depois do registro durável, inclusive em reentrega. */
export async function registrar(
  e: Ambiente,
  p: Politica,
  produto: string,
  v: Evento,
) {
  exige(
    v.ambiente === e.AMBIENTE &&
      v.produto === produto &&
      v.provedor === p.provedor &&
      v.conta === p.conta,
    403,
    "escopo",
  );
  exige(
    ["confirmado", "liquidado", "estornado", "recusado", "cancelado"].includes(
      v.tipo,
    ) &&
      [v.evento, v.contrato, v.cobranca].every(
        (x) => typeof x === "string" && x.length && x.length <= 128,
      ) &&
      Number.isSafeInteger(v.valorMenor) &&
      v.valorMenor > 0 &&
      v.moeda === p.moeda,
  );
  exige(
    iso(Date.parse(v.inicio)) === v.inicio &&
      iso(Date.parse(v.fim)) === v.fim &&
      v.fim > v.inicio,
  );
  const {
    ambiente,
    provedor,
    conta,
    evento,
    contrato,
    cobranca,
    moeda,
    valorMenor,
    inicio,
    fim,
    tipo,
  } = v;
  const dados = JSON.stringify({
    ambiente,
    produto,
    provedor,
    conta,
    evento,
    contrato,
    cobranca,
    moeda,
    valorMenor,
    inicio,
    fim,
    tipo,
  });
  const instante = iso(Date.now());
  await e.DB.prepare(
    "INSERT INTO eventos VALUES(?,?,?,?,?,?,'pendente',?,0) ON CONFLICT DO NOTHING",
  )
    .bind(ambiente, provedor, conta, evento, dados, instante, instante)
    .run();
  const row = await e.DB.prepare(
    "SELECT dados FROM eventos WHERE ambiente=? AND provedor=? AND conta=? AND evento=?",
  )
    .bind(ambiente, provedor, conta, evento)
    .first();
  exige(row?.dados === dados, 409, "evento-divergente");
}
/** Os gatilhos da migração atualizam a revisão apenas quando há mudança do direito. */
export async function aplicar(e: Ambiente, v: Evento) {
  const db = e.DB;
  const c = await db
    .prepare(
      "SELECT c.titular,c.estado,c.plano,c.fim,o.dados FROM contratos c JOIN ofertas o USING(produto,plano,oferta,versao) WHERE c.produto=? AND c.id=?",
    )
    .bind(v.produto, v.contrato)
    .first<{
      titular: string;
      estado: string;
      plano: string;
      fim: string | null;
      dados: string;
    }>();
  exige(c, 409, "pendente");
  const oferta: Oferta = JSON.parse(c.dados);
  exige(
    validar("Oferta", oferta) &&
      oferta.valorMenor === v.valorMenor &&
      oferta.moeda === v.moeda,
    409,
    "divergencia",
  );
  const lista = [];
  const pagou = v.tipo === "confirmado" || v.tipo === "liquidado";
  const agora = iso(Date.now());
  for (const recurso of oferta.recursos) {
    const k = chaves(v, c.titular, recurso);
    const [credito, id, estorno] = await Promise.all(
      [k.credito, k.efeito, k.estorno].map(digest),
    );
    lista.push(
      db
        .prepare("INSERT OR IGNORE INTO efeitos VALUES(?,?,?,?,?)")
        .bind(v.produto, id, v.contrato, v.evento, v.tipo),
    );
    if (pagou) {
      lista.push(
        db
          .prepare(
            `INSERT INTO direitos SELECT ?,?,?,?,'assinatura',?,?,?,NULL,?
 WHERE EXISTS(SELECT 1 FROM efeitos WHERE produto=? AND id=? AND evento=?)
 AND NOT EXISTS(SELECT 1 FROM efeitos WHERE produto=? AND id=?)
 AND EXISTS(SELECT 1 FROM contratos WHERE produto=? AND id=? AND estado IN ('ativo','pendente'))
 ON CONFLICT DO NOTHING`,
          )
          .bind(
            v.produto,
            c.titular,
            recurso,
            credito,
            c.plano,
            v.inicio,
            v.fim,
            String(oferta.versaoOferta),
            v.produto,
            id,
            v.evento,
            v.produto,
            estorno,
            v.produto,
            v.contrato,
          ),
      );
      lista.push(
        db
          .prepare(
            `UPDATE contratos SET estado='ativo',inicio=COALESCE(inicio,?),fim=MAX(COALESCE(fim,''),?) WHERE produto=? AND id=? AND estado IN ('ativo','pendente') AND EXISTS(SELECT 1 FROM direitos WHERE produto=? AND titular=? AND recurso=? AND referencia=? AND revogado IS NULL)`,
          )
          .bind(
            v.inicio,
            v.fim,
            v.produto,
            v.contrato,
            v.produto,
            c.titular,
            recurso,
            credito,
          ),
      );
    } else if (v.tipo === "estornado") {
      lista.push(
        db
          .prepare(
            "UPDATE direitos SET revogado=? WHERE produto=? AND titular=? AND recurso=? AND referencia=? AND revogado IS NULL",
          )
          .bind(agora, v.produto, c.titular, recurso, credito),
      );
    }
  }
  if (
    v.tipo === "cancelado" ||
    (v.provedor === "mercadopago" && v.tipo === "estornado")
  )
    lista.push(
      db
        .prepare(
          "UPDATE contratos SET estado='encerrado',renovacao='nenhuma' WHERE produto=? AND id=?",
        )
        .bind(v.produto, v.contrato),
    );
  if (v.tipo === "recusado")
    lista.push(
      db
        .prepare(
          "UPDATE contratos SET estado='recusado' WHERE produto=? AND id=? AND estado='pendente'",
        )
        .bind(v.produto, v.contrato),
    );
  lista.push(
    db
      .prepare(
        "UPDATE eventos SET estado='aplicado' WHERE ambiente=? AND provedor=? AND conta=? AND evento=?",
      )
      .bind(v.ambiente, v.provedor, v.conta, v.evento),
  );
  await db.batch(lista);
}
/** Processa uma janela limitada e mantém casos inconsistentes visíveis para a operação. */
export async function processar(e: Ambiente) {
  const agora = Date.now();
  const fila = await e.DB.prepare(
    "SELECT ambiente,provedor,conta,evento,dados,tentativas FROM eventos WHERE estado='pendente' AND proxima_tentativa<=? ORDER BY proxima_tentativa,evento LIMIT 10",
  )
    .bind(iso(agora))
    .all<
      Pick<Evento, "ambiente" | "provedor" | "conta" | "evento"> & {
        dados: string;
        tentativas: number;
      }
    >();
  for (const r of fila.results) {
    // Uma entrada incompleta não pode interromper a fila nem alterar outra entrega.
    let integro = false;
    try {
      const v: Evento = JSON.parse(r.dados);
      exige(
        v.ambiente === e.AMBIENTE &&
          v.ambiente === r.ambiente &&
          v.provedor === r.provedor &&
          v.conta === r.conta &&
          v.evento === r.evento &&
          v.contrato &&
          v.produto &&
          v.cobranca,
        409,
      );
      integro = true;
      await aplicar(e, v);
    } catch {
      await e.DB.prepare(
        "UPDATE eventos SET estado=?,tentativas=tentativas+1,proxima_tentativa=? WHERE ambiente=? AND provedor=? AND conta=? AND evento=? AND estado='pendente'",
      )
        .bind(
          !integro || r.tentativas >= 5 ? "revisao" : "pendente",
          iso(agora + 60000 * 2 ** r.tentativas),
          r.ambiente,
          r.provedor,
          r.conta,
          r.evento,
        )
        .run();
    }
  }
}
/** Janela sobreposta inclui a entrega inicial perdida. Cursor só avança após persistência. */
export async function reconciliar(e: Ambiente) {
  await processar(e);
  if (!e.PAGAMENTOS) return;
  const linhas = await e.DB.prepare(
    `SELECT p.produto,p.configuracao,c.cursor,c.instante FROM produtos p LEFT JOIN conciliacao c USING(produto) WHERE ativo=1 ORDER BY c.instante,p.produto LIMIT 3`,
  ).all<{
    produto: string;
    configuracao: string;
    cursor: string | null;
    instante: string | null;
  }>();
  for (const l of linhas.results) {
    const p = politica(JSON.parse(l.configuracao), e.AMBIENTE);
    const instante = iso(Date.now());
    if (p.provedor === "mercadopago") {
      await conciliarAvulsos(e, p, l.produto, (v) =>
        registrar(e, p, l.produto, v),
      );
      await e.DB.prepare("INSERT OR REPLACE INTO conciliacao VALUES(?,?,?)")
        .bind(l.produto, null, instante)
        .run();
      continue;
    }
    const pagina = await chamar<{ eventos: Evento[]; proximo: string | null }>(
      e.PAGAMENTOS,
      "conciliar",
      {
        produto: l.produto,
        ambiente: e.AMBIENTE,
        conta: p.conta,
        desde: l.instante ? iso(Date.parse(l.instante) - 300000) : null,
        cursor: l.cursor,
        limite: 10,
      },
    );
    exige(Array.isArray(pagina.eventos) && pagina.eventos.length <= 10);
    for (const v of pagina.eventos) await registrar(e, p, l.produto, v);
    await e.DB.prepare("INSERT OR REPLACE INTO conciliacao VALUES(?,?,?)")
      .bind(l.produto, pagina.proximo, pagina.proximo ? l.instante : instante)
      .run();
  }
}
