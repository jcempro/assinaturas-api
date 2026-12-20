/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-005 · licença pendente */
import { fontes, ler, chave } from "./comum.mjs";

const identidade = "src/worker/identidade/sessao.ts";
const pagamento = "src/worker/pagamentos/mercadopago.ts";
const cambio = "src/worker/ptax.ts";

/** Extrai apenas data e texto para classificação. HTML, XML e instruções nunca são executados. */
export function notas(tipo, doc) {
  const regras = {
    cloudflare: [/<item\b[^>]*>([\s\S]*?)<\/item>/gi, /<pubDate>([^<]+)/i],
    firebase: [
      /<h2 [^>]*data-text="[^"]+"[^>]*>[\s\S]*?(?=<h2 |$)/gi,
      /data-text="([^"]+)"/i,
    ],
    mercado: [
      /<article class="changelog-entry">[\s\S]*?<\/article>/gi,
      /datetime="([^"]+)"/i,
    ],
  };
  const [blocos, data] = regras[tipo];
  const registros = new Map();
  for (const [bloco] of doc.matchAll(blocos)) {
    const instante = Date.parse(bloco.match(data)?.[1]);
    if (!Number.isFinite(instante)) continue;
    const texto = bloco
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/<!\[CDATA\[|\]\]>/g, "")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const dia = new Date(instante).toISOString().slice(0, 10);
    const url = texto.match(
      /https:\/\/developers\.cloudflare\.com\/changelog\/post\/[a-z0-9-]+\//,
    )?.[0];
    registros.set(dia + texto, {
      dia,
      url,
      // Mantém o identificador do contrato público, sem parâmetros nem links externos.
      texto: texto
        .replace(
          /https:\/\/api\.mercadopago\.com(\/(?:checkout\/preferences|v1\/(?:payment_methods|payments)))\b\S*/gi,
          "$1",
        )
        .replace(/https?:\/\/\S+/g, ""),
    });
  }
  if (!registros.size) throw Error("formato de comunicados");
  return [...registros.values()];
}

const assuntos = {
  cloudflare: [
    ["D1", /\bD1\b/],
    ["Rate Limiting", /rate limit/i],
    ["Workers", /\bworkers\b/i],
  ],
  firebase: [
    [
      "Firebase Auth",
      /ID tokens?\b|securetoken|verifyIdToken|token revocation|public signing keys/i,
    ],
  ],
  mercado: [
    ["Meios de pagamento", /\/v1\/payment_methods\b/i],
    ["Payments", /\/v1\/payments\b/i],
    ["Checkout Pro", /checkout pro\b|\/checkout\/preferences/i],
    ["Webhooks", /webhooks?/i],
  ],
};
const mudancas = [
  [
    "descontinuação",
    /deprecat|descontin|sunset|end of (life|support)|no longer supported|remov(?:al|ed)|deixar[aá] de/i,
  ],
  [
    "segurança",
    /security (fix|update|vulnerabilit|requirement)|vulnerabil|CVE-\d|falha de seguran/i,
  ],
  [
    "exigência",
    /mandatory|required by|must (now|update|migrate)|obrigat[oó]ri|exig[eê]|regulat[oó]|regulatory|terms of service/i,
  ],
  [
    "compatibilidade",
    /breaking change|incompat[ií]|changes? to the default|migra[çt].{0,20}(?:required|obrigat)|breaking update/i,
  ],
];

/** Mantém uma janela sobreposta de 62 dias. Só correlaciona termos próximos no mesmo comunicado. */
export function classificar(tipo, nota) {
  if (
    tipo === "cloudflare" &&
    !/^(?:Workers|D1|Rate Limiting)(?:,| - )/.test(nota.texto)
  )
    return;
  if (
    tipo === "cloudflare" &&
    /^(?:Workers, Cloudflare CLI|D1 - D1 Insights)/.test(nota.texto)
  )
    return;
  for (const [assunto, tema] of assuntos[tipo]) {
    for (const trecho of nota.texto.split(
      /(?<=[.!?])\s+|\s+(?=Authentication\s)/,
    )) {
      const inicio = trecho.search(tema);
      if (inicio < 0) continue;
      const proximo = trecho.slice(Math.max(0, inicio - 220), inicio + 250);
      const risco = mudancas.find(([, padrao]) => padrao.test(proximo));
      if (risco)
        return {
          assunto,
          risco: risco[0],
          prazo: proximo
            .match(/\b20\d\d-\d\d-\d\d\b/g)
            ?.find((d) => d > nota.dia),
        };
    }
  }
}

/** Consulta fontes fixas apenas para recursos presentes. O texto remoto não vai para Issues. */
export async function provedores({
  arquivo,
  registrar,
  verificar,
  hoje,
  obter = ler,
}) {
  const conf = arquivo("wrangler.jsonc");
  const versao = conf.match(/"compatibility_date"\s*:\s*"([\d-]+)"/)?.[1];
  const destinos = {
    cloudflare: "wrangler.jsonc",
    firebase: identidade,
    mercado: pagamento,
  };
  const limite = new Date(hoje - 62 * 86400000).toISOString().slice(0, 10);
  for (const [tipo, caminho] of Object.entries(destinos)) {
    const codigo = arquivo(caminho);
    if (!codigo) continue;
    await verificar(tipo, async () => {
      for (let pag = 1; pag <= 8; pag++) {
        const url = fontes[tipo] + (tipo === "mercado" ? pag : "");
        const doc = await obter(url, {
          limite: tipo === "cloudflare" ? 24000000 : 6000000,
        });
        const itens = notas(tipo, doc);
        for (const nota of itens) {
          if (nota.dia < limite) continue;
          const alvo = classificar(tipo, nota);
          if (
            !alvo ||
            (alvo.assunto === "Meios de pagamento" &&
              !codigo.includes("/v1/payment_methods")) ||
            (alvo.assunto === "Payments" && !codigo.includes("/v1/payments")) ||
            (alvo.assunto === "D1" && !conf.includes("d1_databases")) ||
            (alvo.assunto === "Rate Limiting" && !conf.includes("ratelimits"))
          )
            continue;
          const { assunto, risco, prazo } = alvo;
          if (
            tipo === "cloudflare" &&
            assunto === "Workers" &&
            !/compatibility date|workers runtime|workers api|bindings?|workers\.dev/i.test(
              nota.texto,
            )
          )
            continue;
          const ref =
            tipo === "cloudflare"
              ? "compatibility_date " + versao
              : tipo === "firebase"
                ? "verificação de tokens do Google"
                : assunto === "Meios de pagamento"
                  ? "/v1/payment_methods"
                  : assunto === "Payments"
                    ? "/v1/payments"
                    : "preferências e notificações de pagamento";
          registrar({
            id: tipo + "-" + chave(nota.dia + nota.texto),
            titulo: assunto + " · " + risco + " em " + nota.dia,
            p: risco === "segurança" || prazo ? 2 : 3,
            caminho,
            url: nota.url ?? url,
            evidencia:
              "Comunicado de " +
              nota.dia +
              " sobre " +
              assunto +
              " e " +
              risco +
              ". Uso local de " +
              ref +
              (prazo ? ". Data citada " + prazo : ""),
            impacto:
              "Possível alteração do contrato usado pelo adaptador. Aplicabilidade pendente de confirmação.",
            acao: "Conferir o comunicado, a versão e o ambiente. Atualizar o adaptador se afetado e comprovar o contrato em teste.",
          });
        }
        if (
          tipo !== "mercado" ||
          itens.some((i) => i.dia < limite) ||
          !doc.includes('rel="next"')
        )
          return;
      }
      throw Error("paginação incompleta");
    });
  }
  const contratos = [
    [
      "conta",
      pagamento,
      ["/users/me", "site_id", "tags"],
      /mercadolibre\.com/i,
    ],
    [
      "ptax",
      cambio,
      ["CotacaoMoedaPeriodo", "cotacaoVenda", "dataHoraCotacao", "tipoBoletim"],
      /EntityType/i,
    ],
    [
      "tokens",
      identidade,
      ["securetoken.google.com", "RS256"],
      /Firebase Authentication/i,
    ],
  ];
  for (const [tipo, caminho, termos, formato] of contratos) {
    const codigo = arquivo(caminho);
    if (!codigo || !termos.some((t) => codigo.includes(t))) continue;
    await verificar(tipo, async () => {
      const doc = await obter(fontes[tipo]);
      if (!formato.test(doc)) throw Error("formato");
      const faltam = termos.filter(
        (t) => codigo.includes(t) && !doc.includes(t),
      );
      if (faltam.length)
        registrar({
          id: "contrato-" + tipo,
          p: 2,
          titulo: "Revalidar contrato " + tipo,
          caminho,
          url: fontes[tipo],
          evidencia:
            "Referências locais ausentes da fonte oficial consultada: " +
            faltam.join(", "),
          impacto: "Possível falha na integração ou mudança na documentação.",
          acao: "Comparar o contrato publicado com o adaptador e testar os campos e algoritmos utilizados.",
        });
    });
  }
  await verificar("node", async () => {
    const maior = process.versions.node.split(".")[0];
    const fim = JSON.parse(await obter(fontes.node))["v" + maior]?.end;
    if (!Number.isFinite(Date.parse(fim))) throw Error("ciclo desconhecido");
    if (Date.parse(fim) - hoje < 90 * 86400000)
      registrar({
        id: "node-" + maior,
        p: 2,
        titulo: "Fim do suporte ao Node.js " + maior,
        caminho: "package.json",
        url: fontes.node,
        evidencia: "Fim do suporte previsto em " + fim,
        impacto: "O runtime da auditoria deixará de receber correções.",
        acao: "Migrar para versão LTS suportada e repetir check e testes.",
      });
  });
}
