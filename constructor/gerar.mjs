/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import fs from "node:fs";
import { build } from "esbuild";
import openapiTS, { astToString } from "openapi-typescript";
import Ajv from "ajv/dist/2020.js";
import formats from "ajv-formats";
import standalone from "ajv/dist/standalone/index.js";
const out = "src/sdk/gerado/";
fs.mkdirSync(out, { recursive: true });
const api = JSON.parse(
  fs.readFileSync("contratos/http/v1/openapi.json", "utf8"),
);
const header = "/* Gerado do contrato HTTP v1 por constructor/gerar.mjs. */\n";
const types = astToString(await openapiTS(structuredClone(api)));
fs.writeFileSync(out + "api.ts", header + types);
const ajv = new Ajv({
  strict: true,
  strictRequired: false,
  strictTypes: false,
  code: { source: true, esm: true },
});
formats(ajv);
// Converter somente referências locais em URIs internas de compilação.
const schemas = JSON.parse(
  JSON.stringify(api.components.schemas).replaceAll(
    "#/components/schemas/",
    "urn:gestor:",
  ),
);
const refs = {};
for (const [name, s] of Object.entries(schemas))
  ajv.addSchema(s, (refs[name] = "urn:gestor:" + name));
const arquivos = {};
for (const tipo of ["catalogo", "configuracao"])
  for (const versao of ["1.0", "1.1"]) {
    const s = JSON.parse(
      fs.readFileSync(
        "contratos/arquivos/" + tipo + "-" + versao + ".json",
        "utf8",
      ),
    );
    ajv.addSchema(s);
    arquivos[tipo[0].toUpperCase() + tipo.slice(1) + versao.replace(".", "")] =
      s.$id;
  }
for (const [alvo, modelos] of [
  ["validar", refs],
  ["arquivos", arquivos],
]) {
  const code = standalone(ajv, modelos);
  await build({
    stdin: { contents: code, resolveDir: process.cwd() },
    platform: "browser",
    format: "esm",
    bundle: true,
    outfile: out + alvo + ".js",
    minify: true,
    banner: { js: header },
  });
  fs.writeFileSync(
    out + alvo + ".d.ts",
    header +
      Object.keys(modelos)
        .map((k) => `export declare function ${k}(v: unknown): boolean;`)
        .join("\n") +
      "\n",
  );
}
const rotas = {};
for (const [path, methods] of Object.entries(api.paths)) {
  for (const [method, op] of Object.entries(methods)) {
    const [status, response] = Object.entries(op.responses).find(
      ([k]) => k === "200" || k === "201",
    );
    const nome = (x) =>
      x?.content["application/json"].schema.$ref.split("/").at(-1);
    rotas[op.operationId] = {
      metodo: method.toUpperCase(),
      rota: path.split("{produto}/")[1],
      entrada: nome(op.requestBody),
      saida: nome(response),
      status: Number(status),
    };
  }
}
fs.writeFileSync(
  out + "rotas.ts",
  header +
    "export const rotas = " +
    JSON.stringify(rotas, null, 2) +
    " as const\n",
);
