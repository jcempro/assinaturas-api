/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { type Privado, ofertaAtiva } from "./consultas";
import { comprovar, type Evidencia } from "../../dominio/beneficios/prova";
import { chamar, exige, iso, digest } from "../ambiente";
import { uuid, validar } from "../../sdk/validacao";
import { conversaoValida } from "../ptax";
import { destinoMP } from "../pagamentos/perfil";

/** Persiste intenção antes de qualquer chamada externa e conserva resposta sem credenciais. */
export async function alterar(
  ctx: Privado,
  rota: string,
  chave: string,
  entrada: unknown,
) {
  const { e, p, s, produto, agora } = ctx;
  const avulso = p.provedor === "mercadopago";
  if (rota === "contratacoes" || rota.startsWith("assinaturas/"))
    exige(s.perfil === "portal", 403, "portal");
  const db = e.DB,
    titular = s.titular,
    data = iso(agora);
  exige(uuid.test(chave) && entrada && typeof entrada === "object");
  const impressao = await digest(
    rota + JSON.stringify(entrada, Object.keys(entrada).sort()),
  );
  const id = crypto.randomUUID();
  const r = await db
    .prepare(
      "INSERT INTO intencoes VALUES(?,?,?,?,?,?,NULL,NULL) ON CONFLICT DO NOTHING",
    )
    .bind(produto, titular, chave, impressao, id, data)
    .run();
  if (!r.meta.changes) {
    const anterior = await db
      .prepare(
        "SELECT * FROM intencoes WHERE produto=? AND titular=? AND chave=?",
      )
      .bind(produto, titular, chave)
      .first<{
        id: string;
        impressao: string;
        resultado: string;
        status: number;
      }>();
    exige(anterior?.impressao === impressao, 409, "chave-em-conflito");
    if (!anterior.resultado)
      return {
        status: 202,
        dados: { operacao: anterior.id, situacao: "pendente" },
      };
    const dados = JSON.parse(anterior.resultado);
    exige(
      !dados.expiraEm || Date.parse(dados.expiraEm) > agora,
      409,
      "expirado",
    );
    // A sessão de pagamento é do provedor. Reconstruir apenas a referência
    // pública de uma contratação já autorizada e na mesma origem aprovada.
    if (rota === "contratacoes" && anterior.status === 201) {
      exige(
        dados.origem === p.checkout &&
          dados.contratacao === anterior.id &&
          (avulso
            ? dados.conta === p.conta &&
              dados.provedor === p.provedor &&
              p.ambiente === "teste"
            : !dados.preferencia),
        409,
        "reconciliar",
      );
      if (avulso)
        exige(
          await db
            .prepare(
              `SELECT 1 FROM contratos c JOIN avulsos a
        ON a.produto=c.produto AND a.contrato=c.id
        WHERE c.produto=? AND c.id=? AND c.titular=? AND c.estado='pendente' AND a.cobranca IS NULL`,
            )
            .bind(produto, anterior.id, titular)
            .first(),
          409,
          "checkout-encerrado",
        );
      return {
        status: 201,
        dados: {
          contratacao: anterior.id,
          expiraEm: dados.expiraEm,
          checkout: avulso
            ? destinoMP(p.conta, dados.preferencia)
            : p.checkout + "/checkout/" + anterior.id,
        },
      };
    }
    return { status: anterior.status, dados };
  }
  const salvar = (status: number, dados: object) =>
    db
      .prepare("UPDATE intencoes SET status=?,resultado=? WHERE id=?")
      .bind(status, JSON.stringify(dados), id);
  const pendente = {
    status: 202,
    dados: { operacao: id, situacao: "pendente" },
  };
  let externo = false;
  try {
    if (rota === "contratacoes" && validar("Contratar", entrada)) {
      const linha = await db
        .prepare(
          "SELECT dados FROM ofertas WHERE produto=? AND plano=? AND oferta=? AND versao=? AND inicio<=? AND (retirada IS NULL OR retirada>?)",
        )
        .bind(
          produto,
          entrada.plano,
          entrada.oferta,
          entrada.versaoOferta,
          data,
          data,
        )
        .first<string>("dados");
      exige(linha, 409, "oferta-indisponivel");
      const oferta = ofertaAtiva(JSON.parse(linha), p, agora);
      exige(conversaoValida(oferta, p, Date.now()), 409, "preco-expirado");
      const meio =
        entrada.meio ??
        (oferta.meios.length === 1 ? oferta.meios[0] : undefined);
      exige(
        oferta.elegivel &&
          meio &&
          oferta.meios.includes(meio) &&
          oferta.valorMenor > 0,
        409,
        "meio-indisponivel",
      );
      exige(e.PAGAMENTOS, 503, "provedor-inativo");
      if (avulso)
        exige(
          !(await db
            .prepare(
              `SELECT 1 FROM contratos c JOIN direitos d
        ON d.produto=c.produto AND d.titular=c.titular AND d.plano=c.plano
        WHERE c.produto=? AND c.titular=? AND c.plano=? AND c.estado='encerrado'
        AND d.tipo='assinatura' AND d.revogado IS NULL AND d.fim>? LIMIT 1`,
            )
            .bind(produto, titular, oferta.plano, data)
            .first()),
          409,
          "periodo-vigente",
        );
      const inserir = db
        .prepare(
          `INSERT OR IGNORE INTO contratos SELECT ?,?,?,?,?,?,?,?,'pendente',NULL,NULL,? WHERE EXISTS(SELECT 1 FROM ofertas WHERE produto=? AND plano=? AND oferta=? AND versao=? AND inicio<=? AND (retirada IS NULL OR retirada>?))`,
        )
        .bind(
          produto,
          titular,
          id,
          oferta.plano,
          oferta.oferta,
          oferta.versaoOferta,
          meio,
          data,
          oferta.renovacao,
          produto,
          oferta.plano,
          oferta.oferta,
          oferta.versaoOferta,
          data,
          data,
        );
      // Só uma nova intenção após o fim libera a chave única de compra.
      // A associação e o contrato são gravados juntos, mesmo se a rede cair.
      const insercao = avulso
        ? (
            await db.batch([
              db
                .prepare(
                  "UPDATE contratos SET estado='encerrado' WHERE produto=? AND titular=? AND plano=? AND renovacao='manual' AND estado='ativo' AND fim<=?",
                )
                .bind(produto, titular, oferta.plano, data),
              inserir,
              db
                .prepare(
                  "INSERT INTO avulsos(produto,contrato,ambiente,provedor,conta,fuso,proxima) SELECT produto,id,?,?,?,?,? FROM contratos WHERE produto=? AND id=?",
                )
                .bind(
                  e.AMBIENTE,
                  p.provedor,
                  p.conta,
                  p.fuso,
                  iso(agora + 300000),
                  produto,
                  id,
                ),
            ])
          )[1]
        : await inserir.run();
      exige(insercao.meta.changes, 409, "contrato-existente");
      externo = true;
      // O provedor recebe o total BRL aceito. A taxa e o calendário ficam no gestor.
      const { referenciaUSD: _referencia, ...ofertaCobrada } = oferta;
      const checkout = await chamar<{
        checkout: string;
        expiraEm: string;
        preferencia: string;
      }>(e.PAGAMENTOS, "checkout", {
        ambiente: e.AMBIENTE,
        conta: p.conta,
        produto,
        contratacao: id,
        oferta: ofertaCobrada,
        meio,
      });
      // Não guardar links arbitrários. Cada perfil admite uma única forma canônica.
      exige(
        checkout.checkout ===
          (avulso
            ? destinoMP(p.conta, checkout.preferencia)
            : p.checkout + "/checkout/" + id) &&
          typeof checkout.expiraEm === "string" &&
          Date.parse(checkout.expiraEm) > Date.now() &&
          iso(Date.parse(checkout.expiraEm)) === checkout.expiraEm,
        503,
        "checkout-invalido",
      );
      const dados = {
        contratacao: id,
        checkout: checkout.checkout,
        expiraEm: checkout.expiraEm,
      };
      await salvar(201, {
        contratacao: id,
        origem: p.checkout,
        ...(avulso
          ? {
              preferencia: checkout.preferencia,
              conta: p.conta,
              provedor: p.provedor,
            }
          : {}),
        expiraEm: dados.expiraEm,
      }).run();
      return { status: 201, dados };
    }
    if (rota.startsWith("assinaturas/") && validar("Cancelar", entrada)) {
      exige(s.perfil === "portal", 403, "portal");
      const contrato = rota.split("/")[1];
      const atual = await db
        .prepare(
          "SELECT fim FROM contratos WHERE produto=? AND titular=? AND id=? AND estado='ativo'",
        )
        .bind(produto, titular, contrato)
        .first<string>("fim");
      exige(atual, 404, "contrato");
      exige(e.PAGAMENTOS, 503, "provedor-inativo");
      externo = true;
      // No avulso não há débito futuro no provedor. Preservar o acesso até o fim.
      const confirmacao = avulso
        ? { cancelado: true }
        : await chamar<{ cancelado: boolean }>(e.PAGAMENTOS, "cancelar", {
            ambiente: e.AMBIENTE,
            conta: p.conta,
            produto,
            contrato,
            operacao: id,
          });
      if (confirmacao.cancelado !== true) return pendente;
      const dados = {
        situacao: atual > data ? "agendado" : "encerrado",
        efetivoEm: atual,
      };
      await db.batch([
        db
          .prepare(
            "UPDATE contratos SET estado='encerrado',renovacao='nenhuma' WHERE produto=? AND titular=? AND id=?",
          )
          .bind(produto, titular, contrato),
        salvar(200, dados),
      ]);
      return { status: 200, dados };
    }
    const b = p.bonus;
    exige(
      e.PROVAS && b && (produto !== "livrame" || b.bloqueioHoras === 240),
      403,
      "campanha-inativa",
    );
    if (rota === "desafios" && validar("CriarDesafio", entrada)) {
      exige(
        entrada.rede === b.rede && entrada.formato === b.formato,
        403,
        "canal",
      );
      const dados = {
        desafio: id,
        emitidoEm: data,
        expiraEm: iso(agora + 1800000),
      };
      await db.batch([
        db
          .prepare(
            "UPDATE desafios SET consumido=? WHERE produto=? AND titular=? AND consumido IS NULL",
          )
          .bind(data, produto, titular),
        db
          .prepare("INSERT INTO desafios VALUES(?,?,?,?,?,?,?,?,NULL,?)")
          .bind(
            produto,
            titular,
            id,
            b.rede,
            b.formato,
            await digest(entrada.codigo),
            data,
            dados.expiraEm,
            b.versao,
          ),
        salvar(201, dados),
      ]);
      return { status: 201, dados };
    }
    exige(rota === "provas" && validar("EnviarProva", entrada));
    const d = await db
      .prepare(
        "SELECT id,inicio,fim,hash_codigo FROM desafios WHERE id=? AND produto=? AND titular=? AND politica=? AND consumido IS NULL AND fim>?",
      )
      .bind(entrada.desafio, produto, titular, b.versao, data)
      .first<{
        id: string;
        inicio: string;
        fim: string;
        hash_codigo: string;
      }>();
    exige(d, 409, "desafio-invalido");
    const prova = await chamar<Evidencia>(e.PROVAS, "verificar", {
      produto,
      titular,
      politica: b,
      desafio: d,
      referencia: entrada.referencia,
    });
    const instante = Date.now();
    exige(
      comprovar(prova, { ...d, autor: titular, destino: b.destino }, instante),
      409,
      "prova-invalida",
    );
    const inicio = iso(instante),
      fim = iso(instante + b.duracaoHoras * 3600000);
    const dados = { resultado: "concedido", recibo: id, inicio, fim };
    const lote = await db.batch([
      db
        .prepare(
          `INSERT OR IGNORE INTO resgates SELECT ?,?,?,?,?,?,?
 WHERE EXISTS(SELECT 1 FROM desafios WHERE produto=? AND titular=? AND id=? AND consumido IS NULL AND fim>?)
 AND NOT EXISTS(SELECT 1 FROM resgates WHERE produto=? AND titular=? AND inicio>?)
 AND NOT EXISTS(SELECT 1 FROM direitos WHERE produto=? AND titular=? AND recurso=? AND inicio<=? AND (fim IS NULL OR fim>?) AND revogado IS NULL)`,
        )
        .bind(
          await digest(prova.objeto),
          produto,
          titular,
          d.id,
          id,
          inicio,
          fim,
          produto,
          titular,
          d.id,
          inicio,
          produto,
          titular,
          iso(instante - b.bloqueioHoras * 3600000),
          produto,
          titular,
          b.recurso,
          inicio,
          inicio,
        ),
      db
        .prepare(
          "UPDATE desafios SET consumido=? WHERE produto=? AND id=? AND EXISTS(SELECT 1 FROM resgates WHERE recibo=?)",
        )
        .bind(inicio, produto, d.id, id),
      db
        .prepare(
          "INSERT INTO direitos SELECT produto,titular,?,recibo,'bonus',?,inicio,fim,NULL,? FROM resgates WHERE recibo=?",
        )
        .bind(b.recurso, b.plano, b.versao, id),
      db
        .prepare(
          "UPDATE intencoes SET status=200,resultado=CASE WHEN EXISTS(SELECT 1 FROM resgates WHERE recibo=?) THEN ? ELSE ? END WHERE id=?",
        )
        .bind(
          id,
          JSON.stringify(dados),
          JSON.stringify({ resultado: "recusado" }),
          id,
        ),
    ]);
    return {
      status: 200,
      dados: lote[0].meta.changes ? dados : { resultado: "recusado" },
    };
  } catch (err) {
    if (externo) return pendente;
    await db
      .prepare("DELETE FROM intencoes WHERE id=? AND resultado IS NULL")
      .bind(id)
      .run();
    throw err;
  }
}
