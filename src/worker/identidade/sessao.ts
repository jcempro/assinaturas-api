/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { createRemoteJWKSet, jwtVerify } from "jose";
import {
  chamar,
  digest,
  exige,
  Falha,
  type Ambiente,
  type Politica,
} from "../ambiente";
const chaves = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
  { timeoutDuration: 3000 },
);
export type Perfil = "portal" | "admin" | "aplicativo";
export type Sessao = {
  titular: string;
  papel: string;
  perfil: Perfil;
  forte: boolean;
  expira: number;
  emissor: string;
};
/** Valida Firebase no Worker e exige prova independente de revogação pelo serviço privado. */
export async function autenticar(
  e: Ambiente,
  p: Politica,
  produto: string,
  bearer: string,
  perfil: Perfil,
): Promise<Sessao> {
  exige(/^Bearer [^\s]+$/.test(bearer), 401, "credencial");
  const token = bearer.slice(7),
    projeto = perfil === "aplicativo" ? p.projeto : p[perfil];
  const emissor = "https://securetoken.google.com/" + projeto;
  let sujeito: string | undefined;
  if (perfil === "aplicativo" && e.AMBIENTE === "producao") {
    try {
      const { payload } = await jwtVerify(token, chaves, {
        issuer: emissor,
        audience: projeto,
        algorithms: ["RS256"],
        requiredClaims: ["sub", "exp", "iat", "auth_time"],
      });
      exige(
        payload.sub &&
          payload.sub.length <= 128 &&
          payload.aud === projeto &&
          typeof payload.auth_time === "number" &&
          payload.auth_time <= Date.now() / 1000 &&
          payload.iat! <= Date.now() / 1000,
        401,
        "credencial",
      );
      sujeito = payload.sub;
    } catch {
      throw new Falha(401, "credencial");
    }
  }
  const v = await chamar<{
    valido: boolean;
    ambiente: string;
    emissor: string;
    projeto: string;
    sub: string;
    expira: number;
    verificado: number;
    forte: boolean;
  }>(e.IDENTIDADE, "validar", {
    token,
    projeto,
    emissor,
    perfil,
    produto,
    ambiente: e.AMBIENTE,
  });
  const agora = Date.now();
  exige(
    v.valido === true &&
      v.ambiente === e.AMBIENTE &&
      v.emissor === emissor &&
      v.projeto === projeto &&
      typeof v.sub === "string" &&
      v.sub &&
      (!sujeito || v.sub === sujeito) &&
      Number.isSafeInteger(v.expira) &&
      v.expira > agora,
    401,
    "credencial",
  );
  exige(
    Number.isSafeInteger(v.verificado) &&
      v.verificado <= agora &&
      v.verificado + 300000 > agora,
    503,
    "revogacao",
  );
  const id = await digest(
    JSON.stringify([e.AMBIENTE, emissor, projeto, v.sub]),
  );
  const vinculo = await e.DB.prepare(
    "SELECT titular,papel FROM vinculos WHERE produto=? AND emissor=? AND sujeito=?",
  )
    .bind(produto, emissor, id)
    .first<{ titular: string; papel: string }>();
  exige(
    vinculo &&
      (perfil === "admin"
        ? ["suporte", "financeiro", "admin"].includes(vinculo.papel)
        : vinculo.papel === "titular"),
    403,
    "sem-vinculo",
  );
  return {
    ...vinculo,
    emissor,
    perfil,
    forte: v.forte === true,
    expira: Math.min(v.expira, v.verificado + 300000),
  };
}
