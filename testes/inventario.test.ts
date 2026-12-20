/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { readFileSync } from "node:fs";
import { it, expect } from "vitest";

/** Qualquer dependência direta nova exige descrição no guia antes do aceite. */
it("documenta bibliotecas, bindings e configurações sem copiar credenciais", () => {
  const manifesto = JSON.parse(readFileSync("package.json", "utf8"));
  const guia = readFileSync("docs/integracao/terceiros.md", "utf8");
  const seguranca = readFileSync("docs/operacao/seguranca.md", "utf8");
  for (const nome of Object.keys({
    ...manifesto.dependencies,
    ...manifesto.devDependencies,
  })) {
    expect(guia).toContain("`" + nome + "`");
  }
  const contrato = readFileSync("src/worker/ambiente.ts", "utf8")
    .split("interface Ambiente {")[1]
    .split(/^}/m)[0];
  const nomes = [...contrato.matchAll(/^  ([A-Z_]+)\??:/gm)].map((m) => m[1]);
  expect(nomes).toContain("DB");
  for (const nome of nomes) expect(seguranca).toContain("`" + nome + "`");
  expect(guia + seguranca).not.toMatch(
    /https:\/\/[^/\s]+\.workers\.dev|Bearer\s+[a-zA-Z0-9_.-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  );
});
