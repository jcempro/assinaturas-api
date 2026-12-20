/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { custo, decidir, type Concessao } from "../../dominio/vigencia";
import { projetar } from "../../dominio/perfis/livrame";
import { conversaoValida } from "../ptax";
import { permiteMP } from "../pagamentos/perfil";
import { validar } from "../../sdk/validacao";
import type { Direitos, Oferta } from "../../sdk/tipos";
import { type Ambiente, type Politica, digest, exige, iso } from "../ambiente";
import type { Sessao } from "../identidade/sessao";
export interface Contexto {
  e: Ambiente;
  p: Politica;
  produto: string;
  agora: number;
  requisicao: string;
  revisao: number;
}
export type Privado = Contexto & { s: Sessao };
/** Verifica condições financeiras na leitura, na publicação e antes de contratar. */
export function ofertaAtiva(o: Oferta, p: Politica, t: number) {
  exige(
    validar("Oferta", o) &&
      o.recursos.every((x) => p.recursos.includes(x)) &&
      o.moeda === p.moeda,
    503,
    "oferta-invalida",
  );
  if (!conversaoValida(o, p, t)) return { ...o, meios: [], elegivel: false };
  const meios = o.meios.filter(
    (m) =>
      (p.provedor !== "mercadopago" || permiteMP(p, o, m)) &&
      custo(o.valorMenor, o.moeda, p.tarifas[m], t)?.permitido,
  );
  return {
    ...o,
    meios,
    elegivel: o.elegivel && (o.valorMenor === 0 || meios.length > 0),
  };
}
/** Snapshot consistente da revisão e das origens. */
export async function direitos({
  e,
  p,
  produto,
  s,
  agora,
  requisicao,
}: Privado) {
  const [rev, origens] = await e.DB.batch<Record<string, unknown>>([
    e.DB.prepare(
      "SELECT valor FROM revisoes WHERE produto=? AND titular=?",
    ).bind(produto, s.titular),
    e.DB.prepare(
      "SELECT produto,titular,recurso,referencia,tipo,plano,inicio,fim,revogado FROM direitos WHERE produto=? AND titular=? ORDER BY recurso,referencia LIMIT 501",
    ).bind(produto, s.titular),
  ]);
  exige(origens.results.length <= 500, 503, "limite");
  const linhas = origens.results as unknown as (Concessao & {
    plano: string;
  })[];
  const recursos = decidir(linhas, produto, s.titular, agora, p.recursos);
  const limites = linhas
    .flatMap((x) => [x.inicio, x.fim, x.revogado])
    .map((v) => Date.parse(v ?? ""))
    .filter((n) => n > agora);
  const d: Direitos = {
    versao: 1,
    produto,
    requisicao,
    revisao: Number(rev.results[0]?.valor ?? 0),
    verificadoEm: iso(agora),
    validoAte: iso(
      Math.min(s.expira, agora + p.validadeSegundos * 1000, ...limites),
    ),
    recursos,
  };
  return produto === "livrame" ? projetar(d, linhas, agora) : d;
}
/** Cursor opaco e curto vinculado à consulta. Nenhuma linha de outro titular compõe a página. */
export async function listar(
  ctx: Contexto,
  s: Sessao | undefined,
  url: URL,
  planos: boolean,
) {
  const { e, p, agora, produto } = ctx;
  const q = url.searchParams;
  exige(
    [...q.keys()].every(
      (k) => ["limite", "cursor"].includes(k) && q.getAll(k).length === 1,
    ),
  );
  const limite = Number(q.get("limite") ?? 20);
  exige(Number.isInteger(limite) && limite >= 1 && limite <= 100);
  const data = iso(agora);
  const rev = planos
    ? ctx.revisao
    : await e.DB.prepare(
        "SELECT valor FROM revisoes_contratos WHERE produto=? AND titular=?",
      )
        .bind(produto, s!.titular)
        .first("valor");
  const contexto = await digest(
    JSON.stringify([produto, s?.titular ?? null, planos, rev, limite]),
  );
  let ultima = "";
  if (q.has("cursor")) {
    const r = await e.DB.prepare(
      "SELECT ultima FROM cursores WHERE id=? AND contexto=? AND expira>?",
    )
      .bind(q.get("cursor"), contexto, data)
      .first<string>("ultima");
    exige(r, 409, "cursor-invalido");
    ultima = r;
  }
  const linhas = planos
    ? (
        await e.DB.prepare(
          `SELECT plano||'/'||oferta||'/'||versao AS id,dados FROM ofertas WHERE produto=? AND inicio<=? AND (retirada IS NULL OR retirada>?) AND plano||'/'||oferta||'/'||versao>? ORDER BY id LIMIT ?`,
        )
          .bind(produto, data, data, ultima, limite + 1)
          .all<{ id: string; dados: string }>()
      ).results
    : (
        await e.DB.prepare(
          "SELECT id,plano,oferta,versao AS versaoOferta,inicio,fim,estado AS situacao,renovacao,criado FROM contratos WHERE produto=? AND titular=? AND id>? ORDER BY id LIMIT ?",
        )
          .bind(produto, s!.titular, ultima, limite + 1)
          .all<{
            id: string;
            inicio: string;
            criado: string;
            situacao: string;
          }>()
      ).results;
  let proximoCursor;
  if (linhas.length > limite) {
    linhas.pop();
    proximoCursor = crypto.randomUUID();
    await e.DB.prepare("INSERT INTO cursores VALUES (?,?,?,?)")
      .bind(proximoCursor, contexto, linhas.at(-1)!.id, iso(agora + 300000))
      .run();
  }
  const registros = linhas.map((r) => {
    if ("dados" in r) return ofertaAtiva(JSON.parse(r.dados), p, agora);
    const { criado, ...item } = r;
    return {
      ...item,
      inicio: r.inicio ?? criado,
      acoes: r.situacao === "ativo" ? ["cancelar"] : [],
    };
  });
  return planos
    ? { ofertas: registros, proximoCursor }
    : { itens: registros, proximoCursor };
}
