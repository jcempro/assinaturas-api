/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import type { Ambiente } from "./ambiente";
import type { Oferta } from "../sdk/tipos";
const caminho = "/v1/produtos/amostra/planos";
/** Fronteira exclusiva de homologação. Não exporta cron e não encaminha credenciais, parâmetros nem outros caminhos. */
export async function amostra(req: Request, env: Ambiente): Promise<Response> {
  const url = new URL(req.url);
  const headers = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Referrer-Policy": "no-referrer",
  };
  const rejeitar = (status: number) => new Response(null, { status, headers });
  if (
    env.AMBIENTE !== "teste" ||
    !env.DB ||
    !env.LIMITE ||
    env.IDENTIDADE ||
    env.PAGAMENTOS ||
    env.PROVAS
  )
    return rejeitar(503);
  if (
    url.protocol !== "https:" ||
    url.pathname !== caminho ||
    url.search ||
    req.method !== "GET" ||
    req.body ||
    req.headers.has("Authorization") ||
    req.headers.has("Cookie")
  )
    return rejeitar(404);
  try {
    if (!(await env.LIMITE.limit({ key: "amostra-global" })).success)
      return rejeitar(429);
    const requisicao = req.headers.get("X-Request-Id") ?? crypto.randomUUID();
    if (
      !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(
        requisicao,
      )
    )
      return rejeitar(400);
    // A entrada pública não importa o roteador privado nem contém SQL de escrita.
    const dados = await env.DB.prepare(
      "SELECT dados FROM ofertas JOIN produtos USING(produto) WHERE ativo=1 AND produto='amostra' AND plano='livre' AND oferta='amostra' AND versao=1 AND inicio<=? AND retirada IS NULL",
    )
      .bind(new Date().toISOString())
      .first<string>("dados");
    // Somente o exemplo público imutável pode atravessar a fronteira.
    const esperado: Oferta = {
      plano: "livre",
      oferta: "amostra",
      versaoOferta: 1,
      moeda: "BRL",
      valorMenor: 0,
      casas: 2,
      periodo: "unico",
      renovacao: "nenhuma",
      recursos: ["leitura"],
      limites: [],
      meios: [],
      elegivel: true,
      condicoes: "Exemplo gratuito de homologação, sem adesão ou cobrança.",
    };
    if (dados !== JSON.stringify(esperado)) return rejeitar(503);
    return Response.json(
      {
        versao: 1,
        produto: "amostra",
        requisicao,
        ofertas: [esperado],
      },
      { headers },
    );
  } catch {
    return rejeitar(503);
  }
}
export default { fetch: amostra };
