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
/** Seleciona uma audiência independente, nunca um papel concedido pelo navegador. */
export type Perfil = "portal" | "admin" | "aplicativo";
/** Identidade vinculada pelo banco e prazo máximo de uso em milissegundos. */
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
  let sujeito: string, limiteToken: number;
  // Nenhum ambiente ou perfil dispensa a assinatura. Somente a suíte local
  // substitui o provedor de chaves por material efêmero de teste.
  exige(e.IDENTIDADE, 503, "adaptador-ausente");
  try {
    const { payload, protectedHeader } = await jwtVerify(token, chaves, {
      issuer: emissor,
      audience: projeto,
      algorithms: ["RS256"],
      requiredClaims: ["sub", "exp", "iat", "auth_time"],
    });
    exige(
      protectedHeader.kid &&
        payload.sub &&
        payload.sub.length <= 128 &&
        payload.aud === projeto &&
        Number.isSafeInteger(payload.exp) &&
        Number.isSafeInteger(payload.iat) &&
        typeof payload.auth_time === "number" &&
        Number.isSafeInteger(payload.auth_time) &&
        payload.auth_time > 0 &&
        payload.auth_time <= payload.iat! &&
        payload.iat! <= Date.now() / 1000,
      401,
      "credencial",
    );
    sujeito = payload.sub;
    limiteToken = payload.exp! * 1000;
  } catch {
    throw new Falha(401, "credencial");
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
      v.sub === sujeito &&
      limiteToken > agora &&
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
  const expira = Math.min(limiteToken, v.expira, v.verificado + 300000);
  exige(expira > Date.now(), 401, "credencial");
  return {
    ...vinculo,
    emissor,
    perfil,
    forte: v.forte === true,
    expira,
  };
}
