/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { it, expect, vi, afterEach } from "vitest";
import { createHmac } from "node:crypto";
import mp from "../src/worker/pagamentos/mercadopago";
import {
  destinoMP,
  permiteMP,
  origemMP,
} from "../src/worker/pagamentos/perfil";
import type { Politica } from "../src/worker/ambiente";
import type { Oferta } from "../src/sdk/tipos";

const credenciais = {
  AMBIENTE: "teste",
  MP_VENDEDOR_TESTE: "123",
  MP_ACCESS_TOKEN_TESTE: "TEST-ficticio",
  MP_WEBHOOK_SECRET_TESTE: "segredo-falso-de-teste",
};
const dados = {
  ambiente: "teste",
  conta: "123",
  produto: "produto",
  contratacao: crypto.randomUUID(),
  meio: "pix",
  oferta: {
    valorMenor: 1100,
    moeda: "BRL",
    periodo: "mensal",
    renovacao: "manual",
  },
};
/** Monta pedidos sintéticos sem serviço de rede. */
function pedido(rota: string, extras: object = {}) {
  return new Request("https://interno/" + rota, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...dados, ...extras }),
  });
}
afterEach(() => vi.unstubAllGlobals());

it.each([
  { AMBIENTE: "producao" },
  { MP_ACCESS_TOKEN_TESTE: "formato-invalido" },
  { MP_VENDEDOR_TESTE: "124" },
  { MP_WEBHOOK_SECRET_TESTE: "" },
])("bloqueia escopo inválido antes da rede %#", async (invalido) => {
  const rede = vi.fn();
  vi.stubGlobal("fetch", rede);
  const r = await mp.fetch(pedido("checkout"), { ...credenciais, ...invalido });
  expect(r.status).toBe(503);
  expect(await r.text()).toBe("");
  expect(rede).not.toHaveBeenCalled();
});
const vendedor = {
  id: 123,
  site_id: "MLB",
  country_id: "BR",
  tags: ["test_user"],
};
const atual = { ...credenciais, MP_ACCESS_TOKEN_TESTE: "APP_USR-ficticio" };
it.each([
  { tags: ["normal"] },
  { tags: undefined },
  { tags: "test_user" },
  { id: 124 },
  { site_id: "MLA" },
  { country_id: "AR" },
])(
  "bloqueia APP_USR sem prova de vendedor de teste brasileiro %#",
  async (perfil) => {
    const rede = vi.fn(async () => Response.json({ ...vendedor, ...perfil }));
    vi.stubGlobal("fetch", rede);
    const r = await mp.fetch(pedido("checkout"), atual);
    expect(r.status).toBe(403);
    expect(rede).toHaveBeenCalledExactlyOnceWith(
      "https://api.mercadolibre.com/users/me",
      expect.objectContaining({
        method: "GET",
        redirect: "error",
        cache: "no-store",
      }),
    );
    expect(await r.text()).toBe("");
  },
);
it("recusa assinatura legítima fora da janela e identificadores repetidos", async () => {
  const rede = vi.fn();
  vi.stubGlobal("fetch", rede);
  const ts = Date.now() - 301000;
  const v = createHmac("sha256", credenciais.MP_WEBHOOK_SECRET_TESTE)
    .update("id:1;request-id:abc;ts:" + ts + ";")
    .digest("hex");
  const assinatura = "ts=" + ts + ",v1=" + v;
  for (const s of [assinatura, assinatura + ",v1=" + v]) {
    const r = await mp.fetch(
      pedido("notificacao", {
        assinatura: s,
        pagamento: "1",
        requisicao: "abc",
      }),
      credenciais,
    );
    expect(r.status).toBe(403);
  }
  expect(rede).not.toHaveBeenCalled();
});
it("não usa checkout adulterado, outro vendedor, Pix Automático ou cobrança recorrente", () => {
  const id = "123-" + crypto.randomUUID();
  expect(() => destinoMP("321", id)).toThrow();
  expect(() =>
    destinoMP("123", id + "&redirect=https://invalido.example"),
  ).toThrow();
  const p = {
    ambiente: "teste",
    checkout: origemMP,
    pais: "BR",
    canal: "web",
    conta: "123",
  } as Politica;
  const o = { ...dados.oferta, casas: 2 } as Oferta;
  expect(permiteMP(p, o, "pix_automatico")).toBe(false);
  expect(permiteMP(p, { ...o, renovacao: "automatica" }, "cartao")).toBe(false);
  expect(permiteMP({ ...p, ambiente: "producao" }, o, "pix")).toBe(false);
});
it("mantém ambiguidade de duas cobranças em revisão sem selecionar a primeira", async () => {
  const item = {
    id: 1,
    collector_id: 123,
    live_mode: false,
    status: "approved",
    external_reference: dados.contratacao,
    currency_id: "BRL",
  };
  vi.stubGlobal("fetch", async (url: string) =>
    url.endsWith("/users/me")
      ? Response.json(vendedor)
      : Response.json({
          paging: { total: 2 },
          results: [item, { ...item, id: 2 }],
        }),
  );
  expect((await mp.fetch(pedido("consultar"), credenciais)).status).toBe(409);
});
it("recusa uma preferência com origem alterada sem devolver a resposta externa", async () => {
  const rede = vi
    .fn()
    .mockResolvedValueOnce(Response.json(vendedor))
    .mockResolvedValueOnce(
      Response.json([
        { id: "pix", status: "active", payment_type_id: "bank_transfer" },
      ]),
    )
    .mockResolvedValueOnce(
      Response.json(
        {
          collector_id: 123,
          external_reference: dados.contratacao,
          id: "123-" + crypto.randomUUID(),
          init_point: "https://externo.example/",
        },
        { status: 201 },
      ),
    );
  vi.stubGlobal("fetch", rede);
  const r = await mp.fetch(pedido("checkout"), atual);
  expect(r.status).toBe(503);
  expect(await r.text()).toBe("");
  expect(rede).toHaveBeenCalledTimes(3);
});
