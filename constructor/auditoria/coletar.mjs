/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-005 · licença pendente */
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { validar } from "./publicar.mjs";
import { existsSync, readFileSync, appendFileSync } from "node:fs";
import { resolve, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { provedores } from "./externas.mjs";
import { pacotes } from "./pacotes.mjs";
import { chave, resumo } from "./comum.mjs";

const raiz = fileURLToPath(new URL("../../", import.meta.url));
const caminho = (p) => resolve(raiz, p);
const arquivo = (p) =>
  existsSync(caminho(p)) ? readFileSync(caminho(p), "utf8") : "";
const arquivos = execFileSync("git", ["ls-files", "-z"], {
  cwd: raiz,
  encoding: "utf8",
})
  .split("\0")
  .filter(Boolean);
const achados = new Map(),
  falhas = [],
  atualizacoes = [];
/** Evita expor respostas remotas e saídas possivelmente sensíveis nos logs. */
async function verificar(nome, fn) {
  try {
    await fn();
  } catch (e) {
    const motivo = /^HTTP \d{3}$|^limite da resposta$/.test(e.message)
      ? " " + e.message
      : "";
    falhas.push(nome + motivo);
  }
}
const registrar = (a) => achados.set(a.id, a);
const informar = (texto) => atualizacoes.push(texto);
const contexto = { arquivo, registrar, verificar, informar, hoje: Date.now() };

/** Executa npm audit sem instalação. Código 1 também representa vulnerabilidades válidas. */
function audit() {
  const args = [
    "audit",
    "--json",
    "--package-lock-only",
    "--ignore-scripts",
    "--fetch-retries=1",
    "--fetch-timeout=20000",
  ];
  const cli = process.env.npm_execpath;
  const r = spawnSync(
    cli ? process.execPath : "npm",
    cli ? [cli, ...args] : args,
    { cwd: raiz, encoding: "utf8", timeout: 60000, maxBuffer: 4000000 },
  );
  if (![0, 1].includes(r.status)) throw Error("npm indisponível");
  return r.stdout;
}

/** Registra o comando reproduzível. Falha de instalação não vira diagnóstico de bug. */
function verificacoes() {
  const etapas = [
    [
      "rcf",
      "RCF.md",
      "agent:rcf:trace -- validate",
      "Rastreabilidade do RCF ou referências inconsistentes.",
    ],
    [
      "check",
      "tsconfig.json",
      "check",
      "Falha na geração de contratos, no SDK ou na verificação de tipos.",
    ],
    [
      "test",
      "vitest.config.mts",
      "test",
      "Possível regressão de comportamento na suíte do produto.",
    ],
  ];
  if (process.env.INSTALACAO !== "success") falhas.push("instalação isolada");
  for (const [id, caminho, comando, impacto] of etapas) {
    const status = process.env["ETAPA_" + id.toUpperCase()];
    if (status === "failure")
      registrar({
        id,
        p: 2,
        titulo: "Investigar falha de npm run " + comando,
        caminho,
        evidencia:
          "Saída não zero de npm run " +
          comando +
          " no runner Linux com Node 24.",
        impacto,
        acao:
          "Reproduzir npm run " +
          comando +
          ", isolar causa, corrigir e repetir a verificação.",
      });
    else if (status !== "success") falhas.push(comando);
  }
}

/** Verifica referências internas, isolamento do domínio e hosts novos sem consultar destinos do código. */
function inspecionar() {
  const hosts = new Set([
    "www.googleapis.com",
    "securetoken.google.com",
    "olinda.bcb.gov.br",
    "api.mercadopago.com",
    "www.mercadopago.com.br",
    "api.mercadolibre.com",
    "interno",
  ]);
  for (const path of arquivos) {
    if (!/^[\w./-]+$/.test(path)) continue;
    if (/^(README\.md|docs\/.*\.md)$/.test(path)) {
      const links = arquivo(path).replace(/```[\s\S]*?```/g, "");
      for (const [, href] of links.matchAll(
        /\]\(([^)\s#?]+)(?:[?#][^\s)]*)?\)/g,
      )) {
        if (/^(?:\w+:|\/)/.test(href)) continue;
        const destino = resolve(raiz, dirname(path), decodeURIComponent(href));
        if (relative(raiz, destino).startsWith("..") || !existsSync(destino)) {
          registrar({
            id: "doc-" + chave(path),
            p: 3,
            caminho: path,
            titulo: "Reparar referências de " + path,
            evidencia:
              "Link local sem destino acessível na linha " +
              links.slice(0, links.indexOf(href)).split("\n").length +
              ".",
            impacto: "Guia de integração ou operação incompleto.",
            acao: "Conferir os links relativos, corrigir o destino e navegar a partir deste documento.",
          });
        }
      }
    }
    if (!/^src\/.*\.tsx?$/.test(path)) continue;
    const codigo = arquivo(path).replace(/\/\*[\s\S]*?\*\//g, "");
    if (
      path.startsWith("src/dominio/") &&
      /(?:from\s*["'][^"']*\/(?:worker|ui|site)\/|\bfetch\s*\()/.test(codigo)
    )
      registrar({
        id: "camada-" + chave(path),
        p: 2,
        titulo: "Revisar dependência externa no domínio",
        caminho: path,
        evidencia:
          "Importação de infraestrutura ou chamada fetch em src/dominio.",
        impacto:
          "Possível acoplamento da regra de negócio a rede ou interface.",
        acao: "Isolar o efeito no adaptador e testar a regra sem rede.",
      });
    for (const [, host] of codigo.matchAll(/https:\/\/([a-z0-9.-]+)/gi)) {
      if (!hosts.has(host) && !host.endsWith(".example"))
        registrar({
          id: "host-" + chave(host),
          p: 3,
          caminho: path,
          titulo: "Revisar cobertura de integração externa",
          evidencia:
            "URL HTTPS literal fora do inventário de provedores na linha " +
            arquivo(path)
              .split("https://" + host)[0]
              .split("\n").length +
            ".",
          impacto: "Mudanças nesse serviço podem passar despercebidas.",
          acao: "Confirmar uso efetivo e incluir a fonte oficial ou documentar a exceção.",
        });
    }
  }
  for (const path of arquivos.filter((p) =>
    /^wrangler(?:\.\w+)?\.jsonc$/.test(p),
  )) {
    const config = arquivo(path);
    const data = config.match(
      /"compatibility_date"\s*:\s*"(\d{4}-\d\d-\d\d)"/,
    )?.[1];
    if (
      !data ||
      !Number.isFinite(Date.parse(data)) ||
      Date.parse(data) > Date.now() ||
      /"(?:workers_dev|preview_urls)"\s*:\s*true/.test(config)
    )
      registrar({
        id: "worker-" + chave(path),
        p: 2,
        caminho: path,
        titulo: "Revalidar configuração de " + path,
        evidencia:
          "Data de compatibilidade inválida, ausente ou futura, ou publicação de prévia habilitada.",
        impacto:
          "Possível incompatibilidade ou exposição fora do ambiente previsto.",
        acao: "Confirmar exposição pretendida e testar a data antes do deploy.",
      });
  }
  for (const path of [
    "AGENTS.md",
    ".ia.rules/continue.ia",
    ".ia.rules/normative-index.json",
    ".ia.rules/workflows/index.json",
  ]) {
    if (!arquivo(path))
      registrar({
        id: "governanca-" + chave(path),
        p: 2,
        caminho: "RCF.md",
        titulo: "Restaurar governança do projeto",
        evidencia: "Ausente ou vazio: " + path,
        impacto: "Regras ou estado inacessíveis ao executor.",
        acao: "Verificar instalação oficial e validar os arquivos registrados.",
      });
  }
  const indice = ".ia.rules/normative-index.json";
  const nos = JSON.parse(arquivo(indice)).nodes;
  if (!Array.isArray(nos) || !nos.length) throw Error("índice inválido");
  const divergentes = nos.filter(
    (n) =>
      !arquivos.includes(n.path) ||
      createHash("sha256")
        .update(arquivo(n.path).replaceAll("\r\n", "\n"))
        .digest("hex") !== n.sha256,
  );
  if (divergentes.length)
    registrar({
      id: "integridade-norma",
      p: 2,
      caminho: indice,
      titulo: "Verificar integridade da governança",
      evidencia:
        divergentes.length +
        " arquivos ausentes ou com SHA-256 diferente do índice normativo.",
      impacto: "Aplicação inconsistente das regras operacionais.",
      acao: "Conferir o manifesto com npm run update:agents -- --check e validar a versão adotada.",
    });
}

verificacoes();
await verificar("inspeção estática", inspecionar);
await verificar("dependências", () => pacotes({ ...contexto, audit }));
await verificar("provedores", () => provedores(contexto));
const itens = [...achados.values()].sort(
  (a, b) => a.p - b.p || a.id.localeCompare(b.id),
);
resumo(
  "### Auditoria de " +
    execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: raiz,
      encoding: "utf8",
    }).trim(),
);
resumo(
  "Código, tipos, testes, contratos, governança, documentação, dependências e provedores. " +
    itens.length +
    " grupo(s).",
);
for (const item of itens)
  resumo(
    "- P" +
      item.p +
      " · " +
      item.titulo.replaceAll("@", "") +
      " · " +
      item.caminho,
  );
if (atualizacoes.length)
  resumo(
    "Dependências para acompanhamento sem intervenção automática\n\n    " +
      atualizacoes.join("\n    "),
  );
if (falhas.length) resumo("Cobertura incompleta em " + falhas.join(", "));
const dados = Buffer.from(JSON.stringify({ v: 1, itens })).toString("base64");
if (dados.length > 95000)
  throw Error("Relatório acima do limite de publicação");
validar(dados);
if (process.env.GITHUB_OUTPUT)
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    "dados=" + dados + "\nparcial=" + Boolean(falhas.length) + "\n",
  );
else if (falhas.length) process.exitCode = 1;
