/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-005 · licença pendente */
import { fontes, ler, chave } from "./comum.mjs";

const nomeValido = /^(?:@[a-z0-9._-]+\/)?[a-z0-9][a-z0-9._-]*$/i;
const versaoValida = /^\d+\.\d+\.\d+(?:[-+][a-z0-9.-]+)?$/i;
const caminho = "package-lock.json";

/** Agrega apenas avisos diretos do mesmo pacote. Cadeias via outros pacotes repetem a causa raiz. */
export function vulnerabilidades(audit, lock, registrar) {
  if (audit.auditReportVersion !== 2 || !audit.vulnerabilities || audit.error)
    throw Error("npm audit");
  for (const [nome, v] of Object.entries(audit.vulnerabilities)) {
    if (!nomeValido.test(nome)) throw Error("nome");
    const avisos = v.via
      .filter((x) => typeof x === "object")
      .map(
        (x) =>
          x.url?.match(
            /^https:\/\/github\.com\/advisories\/(GHSA-[a-z0-9-]+)$/i,
          )?.[1],
      );
    if (!avisos.length) continue;
    if (avisos.some((x) => !x)) throw Error("referência de aviso");
    const versoes = [...new Set(v.nodes.map((n) => lock.packages[n]?.version))];
    if (!versoes.length || !versoes.every((x) => versaoValida.test(x)))
      throw Error("lock");
    const ids = [...new Set(avisos)].sort();
    const grave = ["critical", "high"].includes(v.severity);
    registrar({
      id: "npm-" + chave(nome),
      titulo: "Aviso de segurança em " + nome,
      p: grave ? 1 : 2,
      caminho,
      url: fontes.aviso + ids[0],
      evidencia:
        nome +
        " " +
        versoes.join(", ") +
        " · " +
        ids.join(", ") +
        " · " +
        v.severity,
      impacto:
        "Dependência " +
        (v.isDirect ? "direta" : "transitiva") +
        " atingida segundo npm audit. Verificar alcance no build e no runtime.",
      acao:
        "Executar npm explain " +
        nome +
        ", aplicar correção compatível ou mitigar. Repetir npm audit e a suíte de testes.",
    });
  }
}

/** Compara o lock com o manifesto e o registro público, sem executar scripts dos pacotes. */
export async function pacotes({
  arquivo,
  registrar,
  verificar,
  informar,
  obter = ler,
  audit,
}) {
  const pkg = JSON.parse(arquivo("package.json"));
  const lock = JSON.parse(arquivo(caminho));
  await verificar("npm audit", () =>
    vulnerabilidades(JSON.parse(audit()), lock, registrar),
  );
  const lista = Object.entries({
    ...pkg.dependencies,
    ...pkg.devDependencies,
    ...pkg.optionalDependencies,
  });
  if (lista.length > 100) throw Error("inventário");
  // O lock já registra depreciações transitivas, sem uma requisição por nó.
  for (const [local, pacote] of Object.entries(lock.packages)) {
    if (!pacote.deprecated) continue;
    const nome = local.split("node_modules/").at(-1);
    if (!nomeValido.test(nome) || !versaoValida.test(pacote.version))
      throw Error("lock");
    if (lista.some(([direta]) => direta === nome)) continue;
    const evidencia =
      nome + " " + pacote.version + " · descontinuação transitiva no lock";
    if (pacote.dev) informar(evidencia + " · ferramentas de desenvolvimento");
    else
      registrar({
        id: "versao-" + chave(nome),
        p: 3,
        titulo: "Revisar dependência transitiva " + nome,
        evidencia,
        caminho,
        url: fontes.npm + nome + "/" + pacote.version,
        impacto: "Possível perda de suporte na cadeia de execução.",
        acao:
          "Localizar o pacote responsável com npm explain " +
          nome +
          " e validar a atualização do consumidor direto.",
      });
  }
  for (const [nome, declarada] of lista) {
    if (!nomeValido.test(nome)) throw Error("nome");
    const versao = lock.packages["node_modules/" + nome]?.version;
    const url = fontes.npm + nome;
    const base = { id: "versao-" + chave(nome), caminho, url, p: 2 };
    if (
      !versaoValida.test(versao) ||
      (versaoValida.test(declarada) && declarada !== versao)
    ) {
      registrar({
        ...base,
        titulo: "Conciliar lock de " + nome,
        evidencia: "Versão fixada ausente ou divergente no lock.",
        impacto: "A instalação reproduzível está comprometida.",
        acao: "Revisar o manifesto, regenerar o lock e validar npm ci.",
      });
      continue;
    }
    await verificar("npm " + nome, async () => {
      const atual = JSON.parse(await obter(url + "/" + versao));
      const recente = JSON.parse(await obter(url + "/latest"));
      if (
        atual.name !== nome ||
        atual.version !== versao ||
        recente.name !== nome ||
        !versaoValida.test(recente.version)
      )
        throw Error("metadados");
      if (recente.version !== versao)
        informar(nome + " " + versao + " · latest " + recente.version);
      if (atual.deprecated)
        registrar({
          ...base,
          titulo: "Substituir versão descontinuada de " + nome,
          evidencia:
            nome +
            " " +
            versao +
            " marcada como deprecated pelo npm. Versão latest " +
            recente.version +
            ".",
          url: url + "/" + versao,
          impacto: "Manutenção e compatibilidade futuras em risco.",
          acao: "Revisar migração suportada e validar tipos, build e testes antes da atualização.",
        });
    });
  }
}
