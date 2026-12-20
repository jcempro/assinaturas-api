/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const exec = (cwd, ...args) =>
  execFileSync(process.execPath, args, { cwd, encoding: "utf8" });
const npm = (cwd, ...args) =>
  exec(
    cwd,
    process.env.npm_execpath,
    ...args,
    "--ignore-scripts",
    "--offline",
    "--no-fund",
    "--no-audit",
  );
const base = fs.mkdtempSync("dist/ensaio-");
const [pacote] = JSON.parse(
  npm(".", "pack", "./dist/sdk", "--json", "--pack-destination", base),
);
const alvo = path.resolve(base, pacote.filename);
const expected = JSON.parse(
  fs.readFileSync("dist/sdk-integridade.json"),
).arquivos;
assert.deepEqual(
  pacote.files.map((x) => x.path).sort(),
  expected.map((x) => x.path),
);
for (const mode of ["NodeNext", "Bundler"]) {
  const cwd = path.join(base, mode);
  fs.mkdirSync(cwd);
  fs.writeFileSync(cwd + "/package.json", '{"private":true,"type":"module"}');
  npm(cwd, "install", alvo);
  const test = `import {criarCliente} from '@jcempro/assinaturas'
 import {validar} from '@jcempro/assinaturas/validacao'
 import '@jcempro/assinaturas/tipos'
 const c=criarCliente({produto:'teste',baseUrl:'https://gestor.example',obterToken:async()=>null})
 if(validar('Direitos',{}))throw Error()
 c.encerrar()
 if((await c.listarPlanos()).tipo!=='erro')throw Error()`;
  fs.writeFileSync(
    cwd + "/verificar.ts",
    test +
      `\nimport type {Oferta} from '@jcempro/assinaturas/tipos'
 const lista:Oferta[]=[];const r=await c.listarPlanos();if(r.tipo==='sucesso')lista.push(...r.dados.ofertas)`,
  );
  exec(
    cwd,
    path.resolve("node_modules/typescript/bin/tsc"),
    "--moduleResolution",
    mode,
    "--module",
    mode === "Bundler" ? "ESNext" : mode,
    "--target",
    "ES2023",
    "--strict",
    "--noEmit",
    "verificar.ts",
  );
  fs.writeFileSync(cwd + "/verificar.mjs", test);
  exec(cwd, "verificar.mjs");
  console.log(mode, pacote.integrity);
}
