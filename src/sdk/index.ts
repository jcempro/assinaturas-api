/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import type {
  Configuracao,
  Direitos,
  Modelos,
  Mutacao,
  Opcoes,
  Pagina,
  Resultado,
} from "./tipos.js";
import { rotas } from "./gerado/rotas.js";
import {
  conferirDireitos,
  identificador,
  lerCorpo,
  uuid,
  validar,
} from "./validacao.js";
export type * from "./tipos.js";
export { permite } from "./validacao.js";

/** Uma instância por ambiente, produto e sessão autenticada. */
export function criarCliente(config: Configuracao) {
  const { baseUrl, produto, obterToken, prazoMs = 10000 } = config;
  const destinos = new Set(config.origensCheckout ?? []);
  for (const s of [baseUrl, ...destinos]) {
    const u = new URL(s);
    if (u.protocol !== "https:" || u.origin !== s)
      throw Error("origem-invalida");
  }
  if (
    !identificador.test(produto) ||
    !Number.isInteger(prazoMs) ||
    prazoMs < 1 ||
    prazoMs > 10000 ||
    typeof obterToken !== "function"
  )
    throw Error("configuracao-invalida");
  const sessao = new AbortController();
  let anterior: Pick<Direitos, "revisao" | "verificadoEm"> | undefined;

  async function chamar<K extends keyof typeof rotas>(
    op: K,
    opcoes: Pagina & { chave?: string },
    corpo?: unknown,
    id?: string,
  ): Promise<Resultado<Modelos[(typeof rotas)[K]["saida"]]>> {
    const regra = rotas[op];
    const inicio = performance.now();
    const prazo = AbortSignal.timeout(prazoMs);
    const sinal = AbortSignal.any([
      sessao.signal,
      prazo,
      ...(opcoes.sinal ? [opcoes.sinal] : []),
    ]);
    let requisicao: string = crypto.randomUUID();
    const erro = (codigo: string, status?: number) => ({
      tipo: "erro" as const,
      codigo,
      requisicao,
      repetivel: false,
      status,
    });
    if (sinal.aborted) return erro("cancelado");
    const caminho = regra.rota.replace("{id}", encodeURIComponent(id ?? ""));
    if (
      regra.rota.includes("{id}") &&
      (!id || !/^[a-zA-Z0-9_-]{1,128}$/.test(id))
    )
      return erro("id-invalido");
    const url = new URL(baseUrl + "/v1/produtos/" + produto + "/" + caminho);
    const { limite, cursor, chave } = opcoes;
    if (limite !== undefined) {
      if (!Number.isInteger(limite) || limite < 1 || limite > 100)
        return erro("limite-invalido");
      url.searchParams.set("limite", String(limite));
    }
    if (cursor !== undefined) {
      if (!cursor || cursor.length > 512) return erro("cursor-invalido");
      url.searchParams.set("cursor", cursor);
    }
    let body: string | undefined;
    if ("entrada" in regra) {
      try {
        body = JSON.stringify(corpo);
        if (
          !chave ||
          !uuid.test(chave) ||
          new TextEncoder().encode(body).length > 16384 ||
          !validar(regra.entrada, JSON.parse(body))
        )
          return erro("entrada-invalida");
      } catch {
        return erro("entrada-invalida");
      }
    }
    const expirou = () => erro(prazo.aborted ? "prazo" : "cancelado");
    let cancelar!: () => void;
    const fim = new Promise<never>((_, reject) => {
      cancelar = () => reject(sinal.reason);
      sinal.addEventListener("abort", cancelar, { once: true });
    });
    try {
      for (let tentativa = 0; ; tentativa++) {
        if (sinal.aborted) return expirou();
        if (tentativa) requisicao = crypto.randomUUID();
        const headers = new Headers({
          "X-Request-Id": requisicao,
          "X-Contexto": config.perfil ?? "aplicativo",
          Accept: "application/json",
        });
        const token = await Promise.race([obterToken(), fim]);
        if (!token && op !== "listarPlanos") return erro("sessao-ausente");
        if (token) headers.set("Authorization", "Bearer " + token);
        if (body) {
          headers.set("Content-Type", "application/json");
          headers.set("Idempotency-Key", chave!);
        }
        let resp: Response | undefined;
        try {
          resp = await fetch(url, {
            method: regra.metodo,
            headers,
            body,
            signal: sinal,
            credentials: "omit",
            cache: "no-store",
            redirect: "error",
            referrerPolicy: "no-referrer",
          });
        } catch {
          if (sinal.aborted) return expirou();
        }
        if (
          (!resp || [429, 503].includes(resp.status)) &&
          !tentativa &&
          regra.metodo === "GET"
        ) {
          const retry = resp?.headers.get("Retry-After") ?? "1";
          const espera = /^\d+$/.test(retry)
            ? Math.max(1000, Number(retry) * 1000)
            : Infinity;
          if (performance.now() - inicio + espera < prazoMs) {
            void resp?.body?.cancel().catch(() => {});
            await Promise.race([
              new Promise((resolve) => setTimeout(resolve, espera)),
              fim,
            ]);
            continue;
          }
        }
        if (!resp) return erro("rede");
        if (
          resp.redirected ||
          !resp.headers
            .get("cache-control")
            ?.split(",")
            .some((x) => x.trim().toLowerCase() === "no-store")
        )
          return erro("incompativel");
        let x: unknown;
        try {
          x = await lerCorpo(resp, 65536);
        } catch {
          return sinal.aborted ? expirou() : erro("incompativel");
        }
        if (sinal.aborted || performance.now() - inicio >= prazoMs)
          return expirou();
        if (
          !x ||
          typeof x !== "object" ||
          !("requisicao" in x) ||
          x.requisicao !== requisicao
        )
          return erro("incompativel");
        if (!resp.ok)
          return validar("Erro", x)
            ? { ...erro(x.codigo, resp.status), repetivel: x.repetivel }
            : erro("incompativel");
        if (!("produto" in x) || x.produto !== produto)
          return erro("incompativel");
        if (
          resp.status === 202 &&
          regra.metodo === "POST" &&
          validar("Pendencia", x)
        )
          return { ...x, tipo: "pendente" };
        if (resp.status !== regra.status || !validar(regra.saida, x))
          return erro("incompativel");
        if (regra.saida === "Direitos" && validar("Direitos", x)) {
          if (!conferirDireitos(x, Date.now(), anterior))
            return erro("desatualizado");
          anterior = { revisao: x.revisao, verificadoEm: x.verificadoEm };
        }
        if (regra.saida === "Checkout" && validar("Checkout", x)) {
          const u = new URL(x.checkout);
          if (
            !destinos.has(u.origin) ||
            u.username ||
            u.password ||
            Date.parse(x.expiraEm) <= Date.now()
          )
            return erro("checkout-invalido");
        }
        if (
          regra.saida === "Desafio" &&
          validar("Desafio", x) &&
          !(
            Date.parse(x.emitidoEm) <= Date.now() &&
            Date.now() < Date.parse(x.expiraEm)
          )
        )
          return erro("desatualizado");
        if (
          regra.saida === "Prova" &&
          validar("Prova", x) &&
          x.resultado === "concedido" &&
          !(Date.parse(x.inicio!) < Date.parse(x.fim!))
        )
          return erro("incompativel");
        return {
          tipo: "sucesso",
          dados: x as Modelos[(typeof rotas)[K]["saida"]],
        };
      }
    } catch {
      return sinal.aborted ? expirou() : erro("sessao-invalida");
    } finally {
      sinal.removeEventListener("abort", cancelar);
    }
  }
  return {
    listarPlanos: (o: Pagina = {}) => chamar("listarPlanos", o),
    consultarDireitos: (o: Opcoes = {}) => chamar("consultarDireitos", o),
    listarAssinaturas: (o: Pagina = {}) => chamar("listarAssinaturas", o),
    criarDesafio: (dados: Modelos["CriarDesafio"], o: Mutacao) =>
      chamar("criarDesafio", o, dados),
    verificarProva: (dados: Modelos["EnviarProva"], o: Mutacao) =>
      chamar("verificarProva", o, dados),
    criarContratacao: (dados: Modelos["Contratar"], o: Mutacao) =>
      chamar("criarContratacao", o, dados),
    cancelarAssinatura: (id: string, dados: Modelos["Cancelar"], o: Mutacao) =>
      chamar("cancelarAssinatura", o, dados, id),
    encerrar() {
      sessao.abort();
      anterior = undefined;
    },
  };
}
export type Cliente = ReturnType<typeof criarCliente>;
