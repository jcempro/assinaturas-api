/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { afterEach, it, expect, vi } from "vitest";
import { criarCliente, permite } from "../src/sdk";
import { validar, lerJson, lerCorpo } from "../src/sdk/validacao";
import { readFileSync } from "node:fs";
const config = {
  produto: "livrame",
  baseUrl: "https://gestor.example",
  obterToken: async () => "teste",
};
const base = JSON.parse(
  readFileSync("RCF.md", "utf8").split("```json")[1].split("```")[0],
);
const agora = Date.parse(base.verificadoEm);
const d = (extra = {}) => ({ ...structuredClone(base), ...extra });
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it("HTTP6 lê o perfil antigo sem permitir emissão", () => {
  const antigo = d();
  delete antigo.recursos;
  expect(validar("Direitos", antigo)).toBe(true);
  expect(validar("DireitosAtuais", antigo)).toBe(false);
  expect(permite(antigo, "calculos", agora)).toBe(true);
  expect(permite(antigo, "outro", agora)).toBe(false);
  expect(validar("Direitos", { ...antigo, produto: "outro" })).toBe(false);
});
it("L4 bloqueia divergência e fim exclusivo", () => {
  expect(permite(d(), "calculos", agora)).toBe(true);
  for (const valor of [
    d({ recursos: [] }),
    d({ bonus: undefined }),
    d({ versao: 2 }),
    d({ recursos: [...base.recursos, ...base.recursos] }),
  ])
    expect(permite(valor, "calculos", agora)).toBe(false);
  expect(permite(base, "calculos", Date.parse(base.validoAte))).toBe(false);
});
it("bloqueia chave repetida e excesso de bytes", async () => {
  expect(() => lerJson('{"x":2,"\\u0078":4}')).toThrow();
  await expect(lerCorpo(Response.json({ x: "ç" }), 8)).rejects.toThrow();
});
it("isola origem, produto e correlação antes do sucesso", async () => {
  expect(() =>
    criarCliente({ ...config, baseUrl: "http://gestor.example" }),
  ).toThrow();
  const c = criarCliente(config);
  vi.stubGlobal("fetch", async () =>
    Response.json(d(), { headers: { "cache-control": "no-store" } }),
  );
  expect(await c.consultarDireitos()).toMatchObject({ codigo: "incompativel" });
});
it("descarta revisão antiga", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(agora);
  const c = criarCliente(config);
  let revisao = 3;
  vi.stubGlobal("fetch", async (_: URL, o: RequestInit) =>
    Response.json(
      d({
        requisicao: new Headers(o.headers).get("X-Request-Id"),
        revisao: revisao--,
      }),
      { headers: { "cache-control": "no-store" } },
    ),
  );
  expect((await c.consultarDireitos()).tipo).toBe("sucesso");
  expect(await c.consultarDireitos()).toMatchObject({
    codigo: "desatualizado",
  });
});
it("encerra enquanto aguarda identidade", async () => {
  const c = criarCliente({
    ...config,
    obterToken: () => new Promise(() => {}),
  });
  const p = c.listarAssinaturas();
  c.encerrar();
  expect(await p).toMatchObject({ codigo: "cancelado" });
});
it("não repete POST e impede redirecionamento de checkout", async () => {
  const c = criarCliente(config);
  const rede = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockImplementation(async (_: URL, o: RequestInit) =>
      Response.json(
        {
          versao: 1,
          produto: "livrame",
          requisicao: new Headers(o.headers).get("X-Request-Id"),
          contratacao: "c",
          checkout: "https://nao-aprovado.example/",
          expiraEm: "2099-12-31T00:00:00Z",
        },
        { headers: { "cache-control": "no-store" }, status: 201 },
      ),
    );
  vi.stubGlobal("fetch", rede);
  const enviar = () =>
    c.criarContratacao(
      { plano: "a", oferta: "b", versaoOferta: 1 },
      { chave: crypto.randomUUID() },
    );
  expect(await enviar()).toMatchObject({ codigo: "rede" });
  expect(rede).toHaveBeenCalledTimes(1);
  expect(await enviar()).toMatchObject({ codigo: "checkout-invalido" });
});
