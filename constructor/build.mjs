/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { build } from "esbuild";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const sdk = "dist/sdk";
// MP2. Serviço sem rota pública, distribuído separadamente do SDK e da amostra.
await build({
  entryPoints: ["src/worker/pagamentos/mercadopago.ts"],
  bundle: true, platform: "browser", format: "esm", minify: true,
  outfile: "dist/worker/mercadopago.mjs", target: "es2022",
  banner: { js: "/* assinaturas-api · RCF.md · FT-002 · licença pendente */" }
});
await build({entryPoints:['src/worker/teste.ts'],bundle:true,platform:'browser',format:'esm',minify:true,outfile:'dist/worker/teste.mjs',target:'es2022'})
await build({
  entryPoints: ["src/worker/index.ts"],
  bundle: true,
  platform: "browser",
  format: "esm",
  minify: true,
  outfile: "dist/worker/index.mjs",
  target: "es2022",
});
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
if (
  !pkg.private ||
  pkg.name !== "assinaturas-api" ||
  !pkg.repository.url.endsWith("/jcempro/assinaturas-api.git")
)
  throw Error("destino_invalido");
fs.mkdirSync(sdk, { recursive: true });
const entries = ["index", "tipos", "validacao"];
await build({
  entryPoints: entries.map((k) => "src/sdk/" + k + ".ts"),
  bundle: true,
  platform: "browser",
  format: "esm",
  minify: true,
  outdir: sdk,
  target: "es2022",
  legalComments: "inline",
});
execFileSync(
  process.execPath,
  ["node_modules/typescript/bin/tsc", "-p", "constructor/sdk.json"],
  { stdio: "inherit" },
);
fs.copyFileSync("src/sdk/README.md", sdk + "/README.md");
const manifest = {
  name: "@jcempro/assinaturas",
  version: "0.1.0-dev.0",
  type: "module",
  license: "UNLICENSED",
  private: true,
  repository: pkg.repository,
  exports: Object.fromEntries(
    entries.map((k) => [
      k === "index" ? "." : "./" + k,
      { types: "./" + k + ".d.ts", import: "./" + k + ".js" },
    ]),
  ),
};
fs.writeFileSync(
  sdk + "/package.json",
  JSON.stringify(manifest, null, 2) + "\n",
);
const arquivos = [
  "README.md",
  "package.json",
  "gerado/api.d.ts",
  "gerado/rotas.d.ts",
  ...entries.flatMap((k) => [k + ".js", k + ".d.ts"]),
].sort();
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const list = fs
  .readdirSync(sdk, { recursive: true })
  .filter((p) => !fs.statSync(sdk + "/" + p).isDirectory())
  .map((p) => p.replaceAll("\\", "/"))
  .sort();
if (JSON.stringify(list) !== JSON.stringify(arquivos))
  throw Error("Conteúdo SDK inesperado " + list);
const integrity = arquivos.map((path) => {
  const b = fs.readFileSync(sdk + "/" + path);
  return {
    path,
    bytes: b.length,
    sha256: hash(b),
    midia: path.endsWith(".js")
      ? "text/javascript"
      : path.endsWith(".json")
        ? "application/json"
        : "text/plain",
  };
});
fs.writeFileSync(
  "dist/sdk-integridade.json",
  JSON.stringify(
    {
      versao: manifest.version,
      destino: "sdk",
      revisao: execFileSync("git", ["rev-parse", "HEAD"], {
        encoding: "utf8",
      }).trim(),
      arquivos: integrity,
    },
    null,
    2,
  ),
);
