/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { it, expect } from "vitest";
import { lerArquivo } from "../src/worker/arquivos";
import { digest } from "../src/worker/ambiente";
const dados = {
  tipo: "catalogo",
  ambiente: "teste",
  produto: "alfa",
  formato: "1.0",
  requer: [],
  revisao: 1,
  geradoEm: "2026-12-01T12:00:00Z",
  dados: { ofertas: [] },
};
async function conferir(
  arquivo: unknown,
  leitor: "1.0" | "1.1" = "1.1",
  origem = true,
  alterado = false,
) {
  const texto = JSON.stringify(arquivo),
    bytes = new TextEncoder().encode(texto);
  return lerArquivo(
    bytes,
    {
      versao: (arquivo as typeof dados).formato,
      revisao: 1,
      caminho: "alfa.json",
      produto: "alfa",
      destino: "teste",
      midia: "application/json",
      sha256: alterado ? "invalido" : await digest(texto),
      bytes: bytes.length,
    },
    async () => origem,
    leitor,
  );
}
it("AR4 importa versão anterior e não grava extensão desconhecida", async () => {
  const novo = await conferir(dados);
  expect(novo.valor.formato).toBe("1.1");
  expect(novo.original).toBe(JSON.stringify(dados));
  const legado = await conferir(
    { ...novo.valor, dados: { ofertas: [], extensoes: { nota: "local" } } },
    "1.0",
  );
  expect(legado.somenteLeitura).toBe(true);
  expect(legado.original).toContain("local");
});
it("AR5 rejeita antes de aplicar", async () => {
  await expect(conferir({ ...dados, formato: "2.0" })).rejects.toThrow(
    "formato-incompativel",
  );
  await expect(conferir({ ...dados, requer: ["futuro"] })).rejects.toThrow(
    "formato-incompativel",
  );
  await expect(conferir(dados, "1.1", false)).rejects.toThrow("origem");
  await expect(conferir(dados, "1.1", true, true)).rejects.toThrow(
    "quarentena",
  );
});
