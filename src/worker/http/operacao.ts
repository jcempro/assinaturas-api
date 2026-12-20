/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { type Privado, ofertaAtiva } from "./consultas";
import { chamar, exige, iso, digest } from "../ambiente";
import { validar } from "../../sdk/validacao";
import { centavosBRL } from "../../dominio/cambio";
import { cotar, conversaoValida } from "../ptax";
/** Administração em audiência própria, por produto, sem acesso implícito a outros ambientes. */
export async function operar(c: Privado, acao: string, url: URL, v: unknown) {
  const { e, s, produto, p, agora } = c,
    db = e.DB;
  exige(s.perfil === "admin", 403, "escopo");
  if (acao === "painel") {
    const antes = Number(
      url.searchParams.get("antes") ?? Number.MAX_SAFE_INTEGER,
    );
    exige(Number.isSafeInteger(antes) && antes > 0);
    const [ofertas, auditoria, divergencias] = await db.batch<
      Record<string, unknown>
    >([
      db
        .prepare(
          "SELECT dados,inicio,retirada FROM ofertas WHERE produto=? ORDER BY plano,oferta,versao DESC LIMIT 100",
        )
        .bind(produto),
      db
        .prepare(
          "SELECT id,acao,motivo,instante FROM auditoria WHERE produto=? AND id<? ORDER BY id DESC LIMIT 21",
        )
        .bind(produto, antes),
      db
        .prepare(
          "SELECT estado,count(*) AS quantidade FROM eventos WHERE ambiente=? AND provedor=? AND conta=? AND json_extract(dados,'$.produto')=? AND estado!='aplicado' GROUP BY estado",
        )
        .bind(e.AMBIENTE, p.provedor, p.conta, produto),
    ]);
    return {
      produto,
      ambiente: e.AMBIENTE,
      papel: s.papel,
      ofertas: ofertas.results,
      auditoria: auditoria.results.slice(0, 20),
      antes: auditoria.results.length > 20 ? auditoria.results[19].id : null,
      divergencias: divergencias.results,
      leituras: [ofertas, auditoria, divergencias].reduce(
        (n, r) => n + r.meta.rows_read,
        0,
      ),
    };
  }
  if (acao === "reconciliar") {
    exige(s.forte && s.papel === "admin", 403, "permissao");
    exige(
      v &&
        typeof v === "object" &&
        "confirmar" in v &&
        v.confirmar === true &&
        "ambiente" in v &&
        v.ambiente === e.AMBIENTE &&
        "motivo" in v &&
        typeof v.motivo === "string" &&
        v.motivo.trim().length >= 5 &&
        v.motivo.length <= 120,
    );
    const instante = iso(agora);
    // A revisão só recoloca registros já autenticados na fila. A concessão segue a rotina comum.
    const [r] = await db.batch([
      db
        .prepare(
          "UPDATE eventos SET estado='pendente',tentativas=0,proxima_tentativa=? WHERE ambiente=? AND provedor=? AND conta=? AND evento IN (SELECT evento FROM eventos WHERE ambiente=? AND provedor=? AND conta=? AND json_extract(dados,'$.produto')=? AND estado='revisao' ORDER BY recebido LIMIT 10) AND estado='revisao'",
        )
        .bind(
          instante,
          e.AMBIENTE,
          p.provedor,
          p.conta,
          e.AMBIENTE,
          p.provedor,
          p.conta,
          produto,
        ),
      db
        .prepare(
          "INSERT INTO auditoria(produto,ator,acao,motivo,instante) VALUES(?,?,?,?,?)",
        )
        .bind(produto, s.titular, acao, v.motivo, instante),
    ]);
    return { reagendados: r.meta.changes };
  }
  exige(
    v && typeof v === "object" && "oferta" in v && validar("Oferta", v.oferta),
  );
  let o = v.oferta;
  // A escolha da base é administrativa. Só a API consulta a taxa e fixa o preço.
  if (acao === "simular" && "baseUSD" in v) {
    exige(
      s.papel === "admin" &&
        typeof v.baseUSD === "number" &&
        o.renovacao !== "automatica",
    );
    const referenciaUSD = await cotar(p, v.baseUSD, agora);
    o = {
      ...o,
      moeda: "BRL",
      casas: 2,
      valorMenor: centavosBRL(referenciaUSD.centavos, referenciaUSD.venda),
      referenciaUSD,
    };
  }
  exige(
    o.recursos.length > 0 &&
      new Set(o.recursos).size === o.recursos.length &&
      new Set(o.meios).size === o.meios.length,
  );
  const previa = ofertaAtiva(o, p, Date.now());
  if (acao === "simular") return previa;
  exige(s.papel === "admin" && s.forte, 403, "permissao");
  exige(
    "motivo" in v &&
      typeof v.motivo === "string" &&
      v.motivo.trim().length >= 5 &&
      v.motivo.length <= 120 &&
      "confirmar" in v &&
      v.confirmar === true &&
      "ambiente" in v &&
      v.ambiente === e.AMBIENTE,
  );
  const momento = iso(agora),
    id = [produto, o.plano, o.oferta, o.versaoOferta];
  const atual = await db
    .prepare(
      "SELECT dados,inicio,retirada FROM ofertas WHERE produto=? AND plano=? AND oferta=? AND versao=?",
    )
    .bind(...id)
    .first();
  const auditoria = db
    .prepare(
      "INSERT INTO auditoria(produto,ator,acao,motivo,instante) VALUES(?,?,?,?,?)",
    )
    .bind(produto, s.titular, acao, v.motivo, momento);
  const revisao = db
    .prepare("UPDATE produtos SET revisao=revisao+1 WHERE produto=?")
    .bind(produto);
  if (acao === "rascunho") {
    exige(!atual, 409, "versao-existente");
    if (o.referenciaUSD) {
      exige(conversaoValida(o, p, agora), 409, "preco-expirado");
      const oficial = await cotar(p, o.referenciaUSD.centavos, agora);
      exige(oficial.venda === o.referenciaUSD.venda, 409, "cotacao-divergente");
      // Registrar o instante observado pelo servidor, sem aceitar o do navegador.
      o = { ...o, referenciaUSD: oficial };
    }
    await db.batch([
      db
        .prepare("INSERT INTO ofertas VALUES(?,?,?,?,?,NULL,NULL)")
        .bind(...id, JSON.stringify(o)),
      auditoria,
    ]);
  } else {
    exige(
      atual && atual.dados === JSON.stringify(o) && !atual.retirada,
      409,
      "versao-divergente",
    );
    if (acao === "publicar") {
      exige(
        !atual.inicio &&
          previa.meios.length === o.meios.length &&
          previa.elegivel,
        409,
        "nao-homologado",
      );
      const inicio =
        "inicio" in v && typeof v.inicio === "string"
          ? iso(Date.parse(v.inicio))
          : momento;
      exige(inicio >= momento);
      exige(conversaoValida(o, p, Date.parse(inicio)), 409, "preco-expirado");
      await db.batch([
        db
          .prepare(
            "UPDATE ofertas SET retirada=? WHERE produto=? AND plano=? AND oferta=? AND inicio IS NOT NULL AND retirada IS NULL AND versao<>?",
          )
          .bind(inicio, produto, o.plano, o.oferta, o.versaoOferta),
        db
          .prepare(
            "UPDATE ofertas SET inicio=? WHERE produto=? AND plano=? AND oferta=? AND versao=? AND inicio IS NULL",
          )
          .bind(inicio, ...id),
        auditoria,
        revisao,
      ]);
    } else {
      exige(acao === "retirar" && atual.inicio);
      await db.batch([
        db
          .prepare(
            "UPDATE ofertas SET retirada=? WHERE produto=? AND plano=? AND oferta=? AND versao=?",
          )
          .bind(momento, ...id),
        auditoria,
        revisao,
      ]);
    }
  }
  return { situacao: "registrado" };
}
/** Pedidos do titular não cancelam contratos nem apagam evidências financeiras. */
export async function conta(c: Privado, acao: string, v: unknown) {
  const { e, s, produto, agora, p } = c;
  exige(s.perfil === "portal", 403, "portal");
  if (acao === "historico") {
    const [direitos, pedidos] = await e.DB.batch([
      e.DB.prepare(
        "SELECT recurso,tipo,inicio,fim,revogado,referencia FROM direitos WHERE produto=? AND titular=? ORDER BY inicio DESC LIMIT 100",
      ).bind(produto, s.titular),
      e.DB.prepare(
        "SELECT id,assunto,estado,criado FROM solicitacoes WHERE produto=? AND titular=? ORDER BY criado DESC LIMIT 30",
      ).bind(produto, s.titular),
    ]);
    return { direitos: direitos.results, pedidos: pedidos.results };
  }
  exige(s.forte, 403, "reautenticar");
  const id = crypto.randomUUID();
  if (acao === "vincular") {
    await e.DB.prepare("INSERT INTO vincular VALUES(?,?,?,?,?,NULL)")
      .bind(id, produto, s.titular, p.projeto, iso(agora + 180000))
      .run();
    return { desafio: id };
  }
  if (acao === "confirmar") {
    exige(
      v &&
        typeof v === "object" &&
        "desafio" in v &&
        typeof v.desafio === "string" &&
        "prova" in v &&
        typeof v.prova === "string",
    );
    const prova = await chamar<{
      sub: string;
      valido: boolean;
      desafio: string;
      projeto: string;
      ambiente: string;
      forte: boolean;
    }>(e.IDENTIDADE, "posse", {
      produto,
      projeto: p.projeto,
      ambiente: e.AMBIENTE,
      desafio: v.desafio,
      prova: v.prova,
    });
    exige(
      prova.forte === true &&
        prova.valido === true &&
        prova.projeto === p.projeto &&
        prova.desafio === v.desafio &&
        prova.ambiente === e.AMBIENTE &&
        prova.sub,
      403,
      "posse",
    );
    const emissor = "https://securetoken.google.com/" + p.projeto;
    const [r] = await e.DB.batch([
      e.DB.prepare(
        "INSERT OR IGNORE INTO vinculos SELECT produto,?,?,titular,'titular' FROM vincular WHERE id=? AND produto=? AND titular=? AND destino=? AND usado IS NULL AND expira>?",
      ).bind(
        emissor,
        await digest(
          JSON.stringify([e.AMBIENTE, emissor, p.projeto, prova.sub]),
        ),
        v.desafio,
        produto,
        s.titular,
        p.projeto,
        iso(Date.now()),
      ),
      e.DB.prepare(
        "UPDATE vincular SET usado=? WHERE id=? AND titular=? AND produto=? AND usado IS NULL",
      ).bind(iso(agora), v.desafio, s.titular, produto),
    ]);
    exige(r.meta.changes, 409, "vinculo-indisponivel");
    return { situacao: "vinculado" };
  }
  exige(
    ["copia", "exclusao", "desvinculacao", "recuperacao"].includes(acao) &&
      v &&
      typeof v === "object" &&
      "confirmar" in v &&
      v.confirmar === true,
  );
  await e.DB.prepare("INSERT INTO solicitacoes VALUES(?,?,?,?,'pendente',?)")
    .bind(id, produto, s.titular, acao, iso(agora))
    .run();
  return { id, situacao: "pendente" };
}
