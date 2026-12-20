/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { type Ambiente, exige, Falha, politica, iso, digest } from "./ambiente";
import { autenticar } from "./identidade/sessao";
import { comando } from "./http/comandos";
import { receber, reconciliar } from "./pagamentos/eventos";
import { direitos, listar } from "./http/consultas";
import { alterar } from "./http/mutacoes";
import { operar, conta } from "./http/operacao";
import { rotas } from "../sdk/gerado/rotas";
import {
  identificador,
  lerCorpo,
  uuid,
  validar,
  conferirDireitos,
} from "../sdk/validacao";

/** API v1. Falhas desconhecidas são sanitizadas na fronteira do serviço. */
export async function atender(req: Request, e: Ambiente): Promise<Response> {
  const url = new URL(req.url),
    origem = req.headers.get("Origin");
  const enviado = req.headers.get("X-Request-Id") ?? "";
  const requisicao = uuid.test(enviado) ? enviado : crypto.randomUUID();
  const headers = new Headers({
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    Vary: "Origin",
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Expose-Headers": "Retry-After",
  });
  function resposta(status: number, dados: unknown) {
    const json = JSON.stringify(dados);
    exige(new TextEncoder().encode(json).length <= 65536, 503, "capacidade");
    return new Response(json, { status, headers });
  }
  try {
    exige(url.protocol === "https:", 400, "https");
    const [, api, base, produto, ...partes] = url.pathname.split("/");
    const rota = partes.join("/");
    exige(
      api === "v1" && base === "produtos" && identificador.test(produto || ""),
      404,
      "rota",
    );
    exige(e.LIMITE, 503, "limite-inativo");
    const chave = await digest(
      [
        produto,
        rota.split("/")[0],
        req.headers.get("CF-Connecting-IP") ?? "local",
      ].join(":"),
    );
    exige((await e.LIMITE.limit({ key: chave })).success, 429, "limite");
    const row = await e.DB.prepare(
      "SELECT configuracao,revisao FROM produtos WHERE produto=? AND ativo=1",
    )
      .bind(produto)
      .first<{ configuracao: string; revisao: number }>();
    exige(row, 404, "produto");
    const p = politica(JSON.parse(row.configuracao), e.AMBIENTE);
    if (origem) {
      exige(
        e.ORIGENS.split(",").includes(origem) && p.origens.includes(origem),
        403,
        "origem",
      );
      headers.set("Access-Control-Allow-Origin", origem);
    }
    if (req.method === "OPTIONS") {
      exige(origem, 403, "origem");
      headers.set(
        "Access-Control-Allow-Headers",
        "Authorization, Content-Type, X-Request-Id, Idempotency-Key, X-Contexto",
      );
      headers.set("Access-Control-Allow-Methods", "GET, POST");
      return new Response(null, { headers, status: 204 });
    }
    if (rota === "webhook/" + p.provedor && req.method === "POST") {
      await receber(e, produto, p, req);
      return resposta(200, { recebido: true });
    }
    exige(uuid.test(enviado));
    const token = req.headers.get("Authorization");
    const perfil = rota.startsWith("admin/")
      ? "admin"
      : req.headers.get("X-Contexto") === "portal"
        ? "portal"
        : "aplicativo";
    const s = token
      ? await autenticar(e, p, produto, token, perfil)
      : undefined;
    exige(s || (rota === "planos" && req.method === "GET"), 401, "credencial");
    if (s)
      exige(
        (
          await e.LIMITE.limit({
            key: await digest(JSON.stringify([produto, s.titular, partes[0]])),
          })
        ).success,
        429,
        "limite",
      );
    const ctx = {
      e,
      p,
      produto,
      agora: Date.now(),
      requisicao,
      revisao: row.revisao,
    };
    const post = req.method === "POST";
    let entrada: unknown;
    if (post) {
      exige(uuid.test(req.headers.get("Idempotency-Key") ?? ""));
      try {
        entrada = await lerCorpo(req, 16384);
      } catch {
        throw new Falha(400, "corpo-invalido");
      }
    }
    if (s && partes.length === 2 && ["admin", "conta"].includes(partes[0])) {
      const leitura = ["historico", "painel"].includes(partes[1]);
      exige(req.method === (leitura ? "GET" : "POST"), 404, "rota");
      const executar = () =>
        partes[0] === "admin"
          ? operar({ ...ctx, s }, partes[1], url, entrada)
          : conta({ ...ctx, s }, partes[1], entrada);
      const dados =
        leitura || rota === "admin/simular"
          ? await executar()
          : await comando(
              { ...ctx, s },
              rota,
              req.headers.get("Idempotency-Key")!,
              entrada,
              executar,
            );
      return resposta(200, dados);
    }
    const regra = Object.values(rotas).find(
      (r) =>
        r.metodo === req.method &&
        ((r.rota === rota && !rota.includes("{")) ||
          (r.rota.includes("{id}") &&
            /^assinaturas\/[\w-]{1,128}\/cancelamento$/.test(rota))),
    );
    exige(regra, 404, "rota");
    if (!["planos", "assinaturas"].includes(rota)) exige(!url.search);
    let status: number = regra.status,
      dados: unknown;
    if (post) {
      exige(s && "entrada" in regra && validar(regra.entrada, entrada));
      const resultado = await alterar(
        { ...ctx, s },
        rota,
        req.headers.get("Idempotency-Key")!,
        entrada,
      );
      status = resultado.status;
      dados = resultado.dados;
    } else if (rota === "direitos") {
      dados = await direitos({ ...ctx, s: s! });
      exige(
        validar("DireitosAtuais", dados) && conferirDireitos(dados, Date.now()),
        503,
        "direitos-inconsistentes",
      );
    } else {
      if (rota === "assinaturas") exige(s?.perfil === "portal", 403, "portal");
      dados = await listar(ctx, s, url, rota === "planos");
    }
    const payload = { ...(dados as object), versao: 1, produto, requisicao };
    exige(
      validar(status === 202 ? "Pendencia" : regra.saida, payload),
      503,
      "resposta-invalida",
    );
    return resposta(status, payload);
  } catch (err) {
    const status = err instanceof Falha ? err.status : 503;
    if (status === 429 || status === 503) headers.set("Retry-After", "2");
    return resposta(status, {
      codigo: err instanceof Falha ? err.message : "indisponivel",
      requisicao,
      repetivel: req.method === "GET" && [429, 503].includes(status),
    });
  }
}
export default {
  fetch: atender,
  async scheduled(_: unknown, e: Ambiente) {
    await reconciliar(e);
    await e.DB.prepare("DELETE FROM cursores WHERE expira<=?")
      .bind(iso(Date.now()))
      .run();
  },
};
