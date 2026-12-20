/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { build } from "vite";
const require = createRequire(import.meta.url);
const {
  generatePortal,
} = require("../.ia.rules/scenarios/content-publication/scripts/documentation-portal.js");
/** Transforma apenas linhas de texto já escapadas em etapas acessíveis, sem carregar scripts externos. */
function fluxo(bloco, texto) {
  const linhas = texto
    .trim()
    .split("\n")
    .map((s) => s.split(" | "));
  if (
    /[<>]/.test(texto) ||
    linhas.some((l) => l.length !== 2 || l.some((x) => !x.trim()))
  )
    return bloco;
  const etapas = linhas
    .map(
      ([quem, acao]) => `<li><strong>${quem}</strong><span>${acao}</span></li>`,
    )
    .join("");
  return `<ol class="fluxo" aria-label="Etapas em ordem">${etapas}</ol>`;
}
/** Gera prévia do HEAD em dev ou converte o inventário confirmado em páginas estáticas. */
export async function construir(inventario) {
  await build();
  const rotulo = "Prévia de desenvolvimento";
  const portal = generatePortal(
    process.cwd(),
    inventario ?? [{ label: rotulo, ref: "HEAD" }],
    "main",
  );
  const destino = "dist/web/docs";
  const base = fs.readFileSync("dist/web/index.html", "utf8");
  const topo = base
    .match(/<header[\s\S]*?<\/header>/)[0]
    .replace('href="#como"', 'href="/#como"');
  const recursos = base
    .match(
      /<link [^>]*href="\/assets\/principal-[^>]+>|<script[^>]+src="\/assets\/principal-[^>]*><\/script>|<script>\s*try[\s\S]*?<\/script>/g,
    )
    .join("");
  const nomes = {
    "README.md": "Visão geral",
    "RCF.md": "Requisitos",
    "_RCF/arquitetura.md": "Arquitetura",
    "_RCF/consumo.md": "Contrato HTTP",
    "_RCF/distribuicao.md": "Distribuição",
    "_RCF/experiencia.md": "Design",
    "docs/README.md": "Guia por tarefa",
    "docs/integracao/consumo.md": "Integração",
    "docs/integracao/terceiros.md": "Serviços e limites",
    "docs/operacao/seguranca.md": "Credenciais e segurança",
    "docs/titular/assinaturas.md": "Assinaturas",
    "docs/operacao/conciliacao.md": "Conciliação",
    "docs/operacao/ambientes.md": "Preparar o serviço",
    "docs/operacao/cambio.md": "Preço e câmbio",
    "docs/operacao/mercadopago.md": "Mercado Pago",
  };
  fs.mkdirSync(destino, { recursive: true });
  fs.copyFileSync(portal.output + "/history.json", destino + "/history.json");
  for (const file of fs
    .readdirSync(portal.output, { recursive: true })
    .filter((p) => p.endsWith(".html"))) {
    const origem = fs.readFileSync(path.join(portal.output, file), "utf8");
    const nome = origem.match(/<title>(.*?) ·/)[1],
      titulo = nomes[nome] ?? nome;
    const controles = origem
      .match(/<header>(.*?)<\/header>/s)[1]
      .replaceAll("</a> · ", "</a>")
      .replace(/>([^>]+\.md)<\/a>/g, (_, k) => ">" + (nomes[k] ?? k) + "</a>");
    const conteudo = origem
      .split("<main>")[1]
      .split("</main>")[0]
      .replace(/<p>&lt;!--[\s\S]*?--&gt;<\/p>/g, "")
      .replace(
        /<li>[^<]*<a [^>]+(?:constructor\/prototipo|handoff\.md)[^>]*>.*?<\/li>/g,
        "",
      )
      .replace(/<li>.*?href="[^"]+handoff\.md".*?<\/li>/g, "")
      .replace(
        /<pre><code class="language-fluxo">([\s\S]*?)<\/code><\/pre>/g,
        fluxo,
      )
      .replace(
        /<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g,
        "<details><summary>Diagrama em Mermaid</summary><pre>$1</pre></details>",
      );
    const sumario = [...conteudo.matchAll(/<h2 id="([^"]+)">([^<]+)<\/h2>/g)]
      .map(([, id, t]) => '<a href="#' + id + '">' + t + "</a>")
      .join("");
    const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${titulo} · Compasso · Documentação</title><meta name="description" content="Guia do gestor de assinaturas — ${titulo}">${recursos}</head><body><a href="#conteudo" tabindex="0" class="pular">Ir ao conteúdo</a>${topo}<div class="largura documento"><aside>${controles}</aside><main id="conteudo"><p class="rotulo">Documentação / ${titulo}</p>${sumario ? '<nav aria-label="Nesta página">' + sumario + "</nav>" : ""}${conteudo}</main></div></body></html>`;
    const alvo = path.join(destino, file);
    fs.mkdirSync(path.dirname(alvo), { recursive: true });
    fs.writeFileSync(alvo, html);
  }
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) ===
    require("node:url").fileURLToPath(import.meta.url)
)
  await construir();
