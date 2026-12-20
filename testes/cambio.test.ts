/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { it, expect, vi, afterEach } from "vitest";
import { centavosBRL } from "../src/dominio/cambio";
import { cotar, conversaoValida } from "../src/worker/ptax";
import { validar } from "../src/sdk/validacao";
import type { Politica } from "../src/worker/ambiente";
import type { Oferta } from "../src/sdk/tipos";
const agora = Date.parse("2025-05-06T12:00:00.000Z");
const p = {
  moeda: "BRL",
  ptax: { calendario: "exemplo", dia: "2025-05-06", competencia: "2025-05-05" },
} as Politica;
const fechamento =
  '{"cotacaoVenda":5.65200,"dataHoraCotacao":"2025-05-05 13:09:28.604","tipoBoletim":"Fechamento"}';
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it("USD 2 e USD 12 são duas bases. Só o último centavo arredonda ao par", () => {
  expect(centavosBRL(200, "5.65200")).toBe(1130);
  expect(centavosBRL(1200, "5.65200")).toBe(6782);
  expect(centavosBRL(200, "5.6525")).toBe(1130);
  expect(centavosBRL(200, "5.6575")).toBe(1132);
  for (const taxa of ["0", "-1", "5,90", "1e3", "Infinity", "2.33333333333"])
    expect(() => centavosBRL(200, taxa)).toThrow();
  expect(() => centavosBRL(Number.MAX_SAFE_INTEGER, "5")).toThrow();
  expect(
    validar("Contratar", {
      plano: "pro",
      oferta: "mensal",
      versaoOferta: 1,
      baseUSD: 200,
    }),
  ).toBe(false);
});
it("a PTAX preserva precisão, não recebe o pedido e perde validade à meia-noite de São Paulo", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(agora);
  const rede = vi.fn(async (url: string, op: RequestInit) => {
    const q = new URL(url);
    expect(q.origin).toBe("https://olinda.bcb.gov.br");
    expect(q.searchParams.get("@dataInicial")).toBe("'05-05-2025'");
    expect(q.searchParams.get("@dataFinalCotacao")).toBe("'05-05-2025'");
    expect(q.searchParams.get("@moeda")).toBe("'USD'");
    expect(op.credentials).toBe("omit");
    expect(op.headers).toBeUndefined();
    expect(op.body).toBeUndefined();
    return new Response(
      '{"value":[' +
        fechamento.replace("Fechamento", "Abertura") +
        "," +
        fechamento +
        "]}",
      { headers: { "Content-Type": "application/json" } },
    );
  });
  vi.stubGlobal("fetch", rede);
  const r = await cotar(p, 200, agora);
  expect(r.venda).toBe("5.65200");
  const o = {
    referenciaUSD: r,
    moeda: "BRL",
    valorMenor: 1130,
    casas: 2,
    renovacao: "manual",
  } as Oferta;
  expect(conversaoValida(o, p, Date.parse("2025-05-07T02:59:59.999Z"))).toBe(
    true,
  );
  expect(conversaoValida(o, p, Date.parse("2025-05-07T03:00:00.000Z"))).toBe(
    false,
  );
  expect(conversaoValida({ ...o, valorMenor: 1 }, p, agora)).toBe(false);
  expect(conversaoValida({ ...o, renovacao: "automatica" }, p, agora)).toBe(
    false,
  );
  expect(
    conversaoValida(
      { ...o, referenciaUSD: undefined },
      { ...p, ptax: undefined },
      agora,
    ),
  ).toBe(true);
  await expect(cotar({ ...p, ptax: undefined }, 200, agora)).rejects.toThrow();
  expect(rede).toHaveBeenCalledOnce();
});
it("recusa fechamento ausente, duplicado, parcial ou de outro dia", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(agora);
  for (const s of [
    "",
    fechamento + "," + fechamento,
    fechamento.replace("05-05", "05-06"),
    fechamento.replace("5.65200", "0"),
    fechamento.replace("5.65200", '5.65200,"cotacaoVenda":4'),
  ]) {
    vi.stubGlobal(
      "fetch",
      async () =>
        new Response('{"value":[' + s + "]}", {
          headers: { "Content-Type": "application/json" },
        }),
    );
    await expect(cotar(p, 200, agora)).rejects.toThrow();
  }
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response(
        '{"value":[' + fechamento + '],"@odata.nextLink":"pagina"}',
        { headers: { "Content-Type": "application/json" } },
      ),
  );
  await expect(cotar(p, 200, agora)).rejects.toThrow();
});
