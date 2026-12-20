/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { generateKeyPair, SignJWT } from "jose";
import { expect, it, vi } from "vitest";
import { autenticar, type Perfil } from "../src/worker/identidade/sessao";
import type { Ambiente, Politica } from "../src/worker/ambiente";

// Isolar somente a origem das chaves. Nunca escrever tokens ou chaves em disco.
vi.mock("jose", async (importar) => ({
  ...(await importar<typeof import("jose")>()),
  createRemoteJWKSet: () => async () => par.publicKey,
}));
const par = await generateKeyPair("RS256");
const politica = {
  projeto: "app-teste",
  portal: "portal-teste",
  admin: "admin-teste",
} as Politica;
const perfis: Perfil[] = ["aplicativo", "portal", "admin"];
it.each(perfis)(
  "valida emissão, audiência, expiração e revogação do perfil %s",
  async (perfil) => {
    const projeto =
      perfil === "aplicativo" ? politica.projeto : politica[perfil];
    const emissor = "https://securetoken.google.com/" + projeto;
    const agora = Math.floor(Date.now() / 1000);
    const emitir = (aud: string, exp = agora + 60) =>
      new SignJWT({ auth_time: agora })
        .setProtectedHeader({ alg: "RS256", kid: "teste" })
        .setIssuer(emissor)
        .setAudience(aud)
        .setSubject("usuario")
        .setIssuedAt(agora)
        .setExpirationTime(exp)
        .sign(par.privateKey);
    const dados = {
      valido: true,
      ambiente: "teste",
      projeto,
      emissor,
      sub: "usuario",
      forte: true,
      expira: (agora + 900) * 1000,
      verificado: Date.now(),
    };
    const verificar = vi.fn(async () => Response.json(dados));
    const registro = {
      titular: "interno",
      papel: perfil === "admin" ? "admin" : "titular",
    };
    const ambiente = {
      AMBIENTE: "teste",
      IDENTIDADE: { fetch: verificar },
      DB: {
        prepare: () => ({ bind: () => ({ first: async () => registro }) }),
      },
    } as unknown as Ambiente;
    const usar = (token: string) =>
      autenticar(ambiente, politica, "alfa", "Bearer " + token, perfil);
    await expect(usar(await emitir("outro"))).rejects.toMatchObject({
      status: 401,
    });
    await expect(usar(await emitir(projeto, agora - 1))).rejects.toMatchObject({
      status: 401,
    });
    expect(verificar).not.toHaveBeenCalled();
    const credencial = await emitir(projeto);
    expect((await usar(credencial)).expira).toBe((agora + 60) * 1000);
    dados.verificado = Date.now() - 300000;
    await expect(usar(credencial)).rejects.toMatchObject({ status: 503 });
    dados.verificado = Date.now();
    dados.valido = false;
    await expect(usar(credencial)).rejects.toMatchObject({ status: 401 });
  },
);
