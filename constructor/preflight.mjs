/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const pacote = JSON.parse(fs.readFileSync("package.json"));
const sdk = JSON.parse(fs.readFileSync("dist/sdk/package.json"));
if (
  !pacote.private ||
  pacote.name !== "assinaturas-api" ||
  sdk.private ||
  sdk.license === "UNLICENSED" ||
  pacote.license === "UNLICENSED" ||
  sdk.repository.url !== pacote.repository.url
)
  throw Error(
    "Release bloqueada. Confirmar titular, licença, pacote e destino.",
  );
if (execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim())
  throw Error("Árvore alterada");
