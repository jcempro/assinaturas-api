/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
/** Em builds integrados o gateway de mesma origem autentica por cookie seguro e retorna tokens curtos. */
export const integrado = import.meta.env.VITE_INTEGRADO === "sim";
export interface SessaoWeb {
  token: string;
  produtos: { id: string; nome: string; origensCheckout: string[] }[];
  ambiente: string;
  expira: number;
}
export async function sessao(area: "admin" | "portal"): Promise<SessaoWeb> {
  if (!integrado || location.protocol !== "https:")
    throw Error("Sessão indisponível");
  const r = await fetch("/sessao/" + area, {
    credentials: "same-origin",
    redirect: "error",
    cache: "no-store",
  });
  if (!r.ok) throw Error("Entre novamente para continuar.");
  const x: SessaoWeb = await r.json();
  if (!x.token || !x.produtos.length || !(Date.now() < x.expira))
    throw Error("Sessão encerrada");
  return x;
}
/** Chamadas privadas adicionais ficam fora do SDK de consumo. */
export async function privado<T>(
  s: SessaoWeb,
  produto: string,
  area: "admin" | "conta",
  recurso: string,
  dados?: unknown,
): Promise<T> {
  if (Date.now() >= s.expira || !s.produtos.some((x) => x.id === produto))
    throw Error("A sessão terminou. Entre novamente.");
  const r = await fetch(
    "/v1/produtos/" + encodeURIComponent(produto) + "/" + area + "/" + recurso,
    {
      method: dados ? "POST" : "GET",
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: "Bearer " + s.token,
        "X-Contexto": "portal",
        "X-Request-Id": crypto.randomUUID(),
        "Idempotency-Key": crypto.randomUUID(),
        "Content-Type": "application/json",
      },
      body: dados ? JSON.stringify(dados) : undefined,
    },
  );
  if (!r.ok)
    throw Error(
      r.status === 403
        ? "Esta ação exige outra permissão ou nova autenticação."
        : "Não foi possível confirmar. Atualize a consulta antes de tentar novamente.",
    );
  return r.json();
}
