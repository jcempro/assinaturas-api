/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-005 · licença pendente */
import { fontes, ler, resumo } from "./comum.mjs";

/** Valida todo o lote antes de qualquer efeito. Recusa Markdown ativo, comandos e destinos arbitrários. */
export function validar(dados) {
  if (!dados || dados.length > 95000)
    throw Error("relatório ausente ou grande");
  const { v, itens } = JSON.parse(Buffer.from(dados, "base64"));
  if (v !== 1 || !Array.isArray(itens) || itens.length > 150)
    throw Error("formato");
  const ids = new Set();
  for (const a of itens) {
    if (
      !/^[a-z0-9-]{1,80}$/.test(a.id) ||
      typeof a.id !== "string" ||
      ids.has(a.id) ||
      ![1, 2, 3].includes(a.p)
    )
      throw Error("identidade");
    ids.add(a.id);
    for (const s of [a.titulo, a.evidencia, a.impacto, a.acao]) {
      if (
        typeof s !== "string" ||
        !s.length ||
        s.length > 2000 ||
        !/^[-\p{L}\p{N} @.,:;_()/'·+%]+$/u.test(s) ||
        s.includes("://")
      )
        throw Error("texto inválido");
    }
    if (
      typeof a.caminho !== "string" ||
      !/^([A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+$/.test(a.caminho) ||
      a.caminho.includes("..")
    )
      throw Error("caminho");
    if (
      a.url !== undefined &&
      !(
        Object.values(fontes).includes(a.url) ||
        /^https:\/\/developers\.cloudflare\.com\/changelog\/post\/[a-z0-9-]+\/$/.test(
          a.url,
        ) ||
        /^https:\/\/(?:github\.com\/advisories\/GHSA-[\w-]+|registry\.npmjs\.org\/(?:@[\w.-]+\/)?[\w.-]+(?:\/[\w.+-]+)?|www\.mercadopago\.com\.br\/developers\/pt\/changelog\?page=[1-8])$/.test(
          a.url,
        )
      )
    )
      throw Error("fonte");
  }
  return itens;
}

const limpar = (s) => s.replaceAll("@", "@\u200b");
const normal = (s) =>
  s
    .normalize("NFD")
    .replace(/\p{M}|\u200b/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9./-]+/g, " ")
    .trim();
const marcador = (a) => "<!-- auditoria-v1:" + a.id + " -->";

/** Compara causa e evidência. Ignora PRs. Uma nova lista de avisos após encerramento constitui nova evidência. */
export function comparar(a, issues) {
  const avisos = a.evidencia.match(/GHSA-[\w-]+/g) ?? [];
  const titulo = normal(a.titulo);
  const candidatos = issues.filter((i) => {
    if (i.pull_request) return false;
    const texto = normal(i.title + " " + (i.body ?? ""));
    if (i.body?.includes(marcador(a))) return true;
    if (i.body?.includes("<!-- auditoria-v1:")) return false;
    const pacote = normal(a.evidencia.split(" ")[0]);
    if (
      a.id.startsWith("versao-") &&
      texto.split(" ").includes(pacote) &&
      /deprecat|descontinu/.test(texto)
    )
      return true;
    if (
      a.id.startsWith("contrato-") &&
      texto.includes(normal(a.caminho)) &&
      /contrato|incompatibilidade/.test(texto)
    )
      return true;
    return (
      (texto.includes(titulo) &&
        ((!a.id.startsWith("doc-") && !a.id.startsWith("host-")) ||
          texto.includes(normal(a.caminho)))) ||
      (avisos.length > 0 &&
        avisos.some((id) => texto.includes(id.toLowerCase()))) ||
      (texto.includes(normal(a.caminho)) &&
        texto.includes(normal(a.evidencia))) ||
      (avisos.length > 0 &&
        normal(i.title)
          .split(" ")
          .includes(normal(a.evidencia.split(" ")[0])) &&
        /vulnerab|seguranca|security|advisory/.test(texto))
    );
  });
  const aberta = candidatos.find((i) => i.state === "open");
  if (aberta) return { omitir: aberta.number };
  const anterior = candidatos[0];
  if (!anterior) return {};
  if (
    avisos.length &&
    avisos.some(
      (id) =>
        !candidatos.some((i) => i.body?.includes(id) || i.title.includes(id)),
    ) &&
    candidatos.some((i) => i.body?.includes(marcador(a)))
  )
    return { anterior: anterior.number };
  return { omitir: anterior.number };
}

/** Consulta completa antes da primeira criação. Limita ruído e não repete POST após resposta ambígua. */
export async function publicar(itens, env, request = ler) {
  const repo = env.GITHUB_REPOSITORY;
  const sha = env.GITHUB_SHA;
  if (
    repo !== "jcempro/assinaturas-api" ||
    !/^([a-f0-9]{40})$/.test(sha) ||
    !/^\d+$/.test(env.GITHUB_RUN_ID)
  )
    throw Error("origem");
  const gravar = env.GITHUB_EVENT_NAME === "schedule";
  const token = env.GH_TOKEN;
  if (!token) throw Error("credencial ausente");
  const base = "https://api.github.com/repos/" + repo + "/issues";
  const web = "https://github.com/" + repo;
  const issues = [];
  if (!itens.length) return;
  for (let page = 1; ; page++) {
    if (page > 50) throw Error("paginação incompleta");
    const lote = JSON.parse(
      await request(base + "?state=all&per_page=100&page=" + page, { token }),
    );
    if (
      !Array.isArray(lote) ||
      lote.some(
        (i) =>
          !Number.isInteger(i.number) ||
          typeof i.title !== "string" ||
          !["open", "closed"].includes(i.state) ||
          (i.body !== null && typeof i.body !== "string"),
      )
    )
      throw Error("consulta incompleta");
    issues.push(...lote);
    if (lote.length < 100) break;
  }
  let criadas = 0,
    excesso = 0;
  for (const a of itens) {
    const { omitir, anterior } = comparar(a, issues);
    if (omitir) {
      resumo("- " + a.id + " já coberto por #" + omitir);
      continue;
    }
    if (criadas >= 8) {
      excesso++;
      continue;
    }
    const title = limpar("[P" + a.p + "] " + a.titulo);
    const body = [
      marcador(a),
      "**Evidência** — " + limpar(a.evidencia),
      "**Impacto e risco** — " + limpar(a.impacto),
      "**Correção e aceite** — " + limpar(a.acao),
      "[Arquivo em " +
        sha.slice(0, 8) +
        "](" +
        web +
        "/blob/" +
        sha +
        "/" +
        a.caminho +
        ") · [Execução](" +
        web +
        "/actions/runs/" +
        env.GITHUB_RUN_ID +
        ")" +
        (a.url ? " · [Fonte oficial](" + a.url + ")" : ""),
      anterior ? "Nova evidência após #" + anterior : "",
    ]
      .filter(Boolean)
      .join("\n\n");
    if (!gravar) {
      resumo("- Simulação · " + title);
      criadas++;
      continue;
    }
    const nova = JSON.parse(
      await request(base, { token, corpo: { title, body } }),
    );
    if (!Number.isInteger(nova.number)) throw Error("gravação incerta");
    issues.unshift({ title, body, number: nova.number, state: "open" });
    criadas++;
    resumo("- Criada #" + nova.number);
  }
  if (excesso)
    throw Error(
      "Limite de oito Issues atingido. Restam " + excesso + " grupos.",
    );
}

if (import.meta.main) {
  try {
    await publicar(validar(process.env.DADOS), process.env);
  } catch (e) {
    const motivo =
      /^(?:HTTP \d{3}|Limite de oito Issues atingido\. Restam \d+ grupos\.|paginação incompleta|consulta incompleta|gravação incerta|relatório ausente ou grande|texto inválido|formato|identidade|fonte|caminho)$/.test(
        e.message,
      )
        ? e.message
        : "falha de comunicação ou validação";
    resumo(
      "Publicação interrompida por " +
        motivo +
        ". Conferir relatório, acesso e Issues antes de repetir.",
    );
    process.exitCode = 1;
  }
}
