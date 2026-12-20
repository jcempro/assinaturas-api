/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-005 · licença pendente */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { classificar, notas, provedores } from "./externas.mjs";
import { vulnerabilidades, pacotes } from "./pacotes.mjs";
import { comparar, publicar, validar } from "./publicar.mjs";
import { fontes, ler } from "./comum.mjs";

// As Issues fictícias dos testes não integram o resumo da execução real.
delete process.env.GITHUB_STEP_SUMMARY;

const fluxo = readFileSync(
  new URL("../../.github/workflows/auditoria-mensal.yml", import.meta.url),
  "utf8",
);
test("agenda em São Paulo, Node 24, referências fixas e uma única permissão de escrita", () => {
  assert.match(fluxo, /cron: '0 3 \* \* 1'/);
  assert.equal(fluxo.match(/timezone: America\/Sao_Paulo/g).length, 2);
  assert.equal(fluxo.match(/node-version: '24'/g).length, 3);
  assert.equal(fluxo.match(/: write/g).length, 1);
  assert.equal(fluxo.match(/uses: actions\/[\w-]+@[0-9a-f]{40}/g).length, 6);
});

test("executa a condição Bash do YAML com relógio e GitHub simulados", () => {
  const trecho = fluxo
    .replaceAll("\r", "")
    .split("run: |")[1]
    .split("\n\n")[0]
    .replace(' >> "$GITHUB_OUTPUT"', "");
  const shell =
    process.platform === "win32"
      ? "C:/Program Files/Git/bin/bash.exe"
      : "/bin/bash";
  const executar = (data, vezes = 0, evento = "schedule") => {
    const r = spawnSync(
      shell,
      [
        "-eo",
        "pipefail",
        "-c",
        'date(){ echo "' +
          data +
          '"; }\ngh(){ echo ' +
          vezes +
          "; }\nGITHUB_EVENT_NAME=" +
          evento +
          "\n" +
          trecho,
      ],
      { encoding: "utf8" },
    );
    assert.equal(r.status, 0, r.error?.message ?? r.stderr);
    return r.stdout.trim();
  };
  for (const dia of [1, 2, 3, 4, 5, 6, 7])
    assert.equal(executar(dia + " 1 2027-01-04"), "executar=true");
  for (const data of ["8 1", "15 1", "1 2", "7 7"])
    assert.equal(executar(data), "");
  assert.equal(executar("4 1", 1), "");
  assert.equal(executar("15 4", 0, "workflow_dispatch"), "executar=true");
});

const a = {
  id: "npm-exemplo",
  p: 1,
  titulo: "Aviso de segurança em jose",
  caminho: "package-lock.json",
  evidencia: "jose 6.0.0 · GHSA-abcd-abcd-abcd · high",
  impacto: "Dependência direta.",
  acao: "Testar a atualização.",
};
const env = {
  GITHUB_REPOSITORY: "jcempro/assinaturas-api",
  GITHUB_SHA: "1".repeat(40),
  GITHUB_RUN_ID: "12",
  GH_TOKEN: "simulado",
  GITHUB_EVENT_NAME: "schedule",
};
const lote = (achado) =>
  Buffer.from(JSON.stringify({ v: 1, itens: [achado] })).toString("base64");
const issue = {
  title: "Manual",
  state: "open",
  body: "GHSA-abcd-abcd-abcd",
  number: 9,
};

test("rejeita injeções, caminhos e fontes antes de escrever", async () => {
  assert.deepEqual(validar(lote(a)), [a]);
  for (const parte of [
    { titulo: "[clique](https://x)" },
    { acao: "ok\n::warning::" },
    { caminho: "../x" },
    { url: "https://github.com.evil/" },
  ])
    assert.throws(() => validar(lote({ ...a, ...parte })));
  await assert.rejects(ler("https://example.org/", { token: "x" }), /destino/);
});

test("não duplica manual ou encerrada, ignora PR e separa novas vulnerabilidades", () => {
  assert.equal(comparar(a, [issue]).omitir, 9);
  assert.equal(comparar(a, [{ ...issue, state: "closed" }]).omitir, 9);
  assert.equal(comparar(a, [{ ...issue, pull_request: {} }]).omitir, undefined);
  const antiga = {
    ...issue,
    state: "closed",
    body: "<!-- auditoria-v1:npm-exemplo --> GHSA-outra",
  };
  assert.equal(comparar(a, [antiga]).anterior, 9);
});

test("pagina antes de criar e não escreve se a consulta falhar", async () => {
  const pagina = Array(100).fill({ ...issue, body: null });
  let n = 0;
  await publicar([a], env, async (url, op) => {
    assert.ok(!op.corpo);
    return JSON.stringify(++n === 1 ? pagina : [issue]);
  });
  assert.equal(n, 2);
  await assert.rejects(publicar([a], env, async () => "{"));
});

test("simulação sem POST e falha incerta sem repetição", async () => {
  let posts = 0;
  const api = async (url, op) => {
    if (!op.corpo) return "[]";
    posts++;
    assert.match(op.corpo.body, /auditoria-v1:npm-exemplo/);
    throw Error("resposta perdida");
  };
  await publicar([a], { ...env, GITHUB_EVENT_NAME: "workflow_dispatch" }, api);
  assert.equal(posts, 0);
  await assert.rejects(publicar([a], env, api), /perdida/);
  assert.equal(posts, 1);
});

test("agrega avisos transitivos por pacote com evidência no lock", () => {
  const achados = [];
  vulnerabilidades(
    {
      auditReportVersion: 2,
      vulnerabilities: {
        jose: {
          nodes: ["x"],
          severity: "high",
          via: [
            "y",
            { url: "https://github.com/advisories/GHSA-abcd-abcd-abcd" },
          ],
        },
      },
    },
    { packages: { x: { version: "1.0.0" } } },
    (x) => achados.push(x),
  );
  assert.equal(validar(lote(achados[0]))[0].p, 1);
  assert.match(achados[0].impacto, /transitiva/);
});

test("versão nova informa, depreciação pede ação", async () => {
  const avisos = [],
    info = [];
  for (const deprecated of [false, true])
    await pacotes({
      arquivo: (p) =>
        JSON.stringify(
          p === "package.json"
            ? { dependencies: { vite: "1.0.0" } }
            : { packages: { "node_modules/vite": { version: "1.0.0" } } },
        ),
      registrar: (x) => avisos.push(x),
      informar: (x) => info.push(x),
      verificar: (_, f) => f(),
      audit: () => '{"auditReportVersion":2,"vulnerabilities":{}}',
      obter: async (url) =>
        JSON.stringify({
          name: "vite",
          version: url.endsWith("latest") ? "2.0.0" : "1.0.0",
          deprecated,
        }),
    });
  assert.equal(info.length, 2);
  assert.equal(avisos.length, 1);
  validar(lote(avisos[0]));
});

test("comunicado com vínculo local, data, exclusão de outros SDKs e formato inválido", () => {
  const [n] = notas(
    "mercado",
    '<article class="changelog-entry"><time datetime="2026-12-01"></time>Checkout Pro obrigatório em 2027-01-02</article>',
  );
  assert.equal(classificar("mercado", n).prazo, "2027-01-02");
  assert.equal(
    classificar("firebase", {
      texto: "Firebase Authentication triggers in Python SDK breaking changes",
    }),
    undefined,
  );
  assert.equal(
    classificar("cloudflare", { texto: "Workers AI - model deprecated" }),
    undefined,
  );
  assert.ok(
    classificar("cloudflare", { texto: "D1 - D1 API breaking change" }),
  );
  assert.throws(() => notas("firebase", "<html>erro</html>"));
});

test("falha de uma fonte não apaga quebra no contrato PTAX", async () => {
  const falhas = [],
    achados = [];
  await provedores({
    arquivo: (p) =>
      p.endsWith("ptax.ts") ? "CotacaoMoedaPeriodo cotacaoVenda" : "",
    registrar: (a) => achados.push(a),
    hoje: Date.now(),
    verificar: async (n, fn) => {
      try {
        await fn();
      } catch {
        falhas.push(n);
      }
    },
    obter: async (u) =>
      u.includes("bcb.gov.br")
        ? "<EntityType>CotacaoMoedaPeriodo</EntityType>"
        : "erro",
  });
  assert.deepEqual(falhas, ["node"]);
  assert.equal(validar(lote(achados[0]))[0].id, "contrato-ptax");
});

test("criação simulada uma só vez por causa mesmo após repetição da competência", async () => {
  const criadas = [];
  const api = async (_, op) => {
    if (!op.corpo) return JSON.stringify(criadas);
    const nova = { ...op.corpo, state: "open", number: criadas.length + 1 };
    criadas.push(nova);
    return JSON.stringify(nova);
  };
  const outra = {
    ...a,
    id: "check",
    titulo: "Verificar tipos",
    evidencia: "Falha de tipos",
    caminho: "tsconfig.json",
  };
  for (let i = 0; i < 2; i++) await publicar([a, outra], env, api);
  assert.equal(criadas.length, 2);
  assert.match(criadas[0].body, /actions\/runs\/12/);
  assert.match(criadas[1].body, /tsconfig.json/);
});

test("simulação manual nunca publica e o teto de escrita sinaliza excedentes", async () => {
  const itens = Array.from({ length: 9 }, (_, i) => ({
    ...a,
    id: "grupo-" + i,
    titulo: "Grupo " + i,
  }));
  let n = 0;
  await assert.rejects(
    publicar(itens, env, async (_, op) =>
      op.corpo ? JSON.stringify({ number: ++n }) : "[]",
    ),
    /Limite/,
  );
  assert.equal(n, 8);
});

test("mudança de contrato no feed gera evidência válida sem transportar HTML", async () => {
  const itens = [];
  await provedores({
    arquivo: (p) =>
      p === "wrangler.jsonc"
        ? '{"compatibility_date":"2026-01-01","d1_databases":[]}'
        : "",
    registrar: (a) => itens.push(a),
    hoje: Date.parse("2026-12-10"),
    verificar: (_, fn) => fn(),
    obter: async (url) =>
      url.includes("cloudflare")
        ? "<item><title>D1 - breaking change to D1</title><pubDate>Tue, 08 Dec 2026 12:00:00 GMT</pubDate><script>@spam</script></item>"
        : JSON.stringify({
            ["v" + process.versions.node.split(".")[0]]: { end: "2030-01-01" },
          }),
  });
  assert.equal(itens.length, 1);
  assert.doesNotMatch(JSON.stringify(validar(lote(itens[0]))), /spam/);
});

test("inventário real seleciona os contratos e exige um vínculo para cada aviso", async () => {
  const respostas = new Map([
    [
      fontes.cloudflare,
      "<item><title>Workers - Rate Limiting API breaking change</title><pubDate>Tue, 08 Dec 2026 12:00:00 GMT</pubDate></item>",
    ],
    [
      fontes.firebase,
      '<h2 data-text="December 08, 2026">Firebase Auth</h2>Correções menores',
    ],
    [
      fontes.mercado + "1",
      '<article class="changelog-entry"><time datetime="2026-12-08"></time>Mudança obrigatória em https://api.mercadopago.com/v1/payment_methods?chave=descartar</article>',
    ],
    [
      fontes.ptax,
      "<EntityType>CotacaoMoedaPeriodo cotacaoVenda dataHoraCotacao tipoBoletim</EntityType>",
    ],
    [fontes.conta, "api.mercadolibre.com/users/me site_id tags"],
    [fontes.tokens, "Firebase Authentication securetoken.google.com RS256"],
    [
      fontes.node,
      JSON.stringify({
        ["v" + process.versions.node.split(".")[0]]: { end: "2030-01-01" },
      }),
    ],
  ]);
  for (const ativo of [true, false]) {
    const acessos = new Set();
    const grupos = [];
    await provedores({
      arquivo(caminho) {
        const real = readFileSync(
          new URL("../../" + caminho, import.meta.url),
          "utf8",
        );
        return ativo
          ? real
          : real
              .replaceAll("/v1/payment_methods", "")
              .replaceAll("ratelimits", "removido");
      },
      registrar: (a) => grupos.push(validar(lote(a))[0]),
      verificar: (_, fn) => fn(),
      hoje: Date.parse("2026-12-10"),
      obter: async (url) => {
        acessos.add(url);
        return respostas.get(url);
      },
    });
    assert.deepEqual(acessos, new Set(respostas.keys()));
    assert.equal(grupos.length, ativo ? 2 : 0);
    if (ativo) {
      assert.match(grupos[0].titulo, /Rate Limiting/);
      assert.match(grupos[1].evidencia, /\/v1\/payment_methods/);
      assert.doesNotMatch(JSON.stringify(grupos), /descartar/);
    }
  }
});

test("reconhece os caminhos da API sem acionar alertas por URLs de terceiros", () => {
  for (const [entrada, assunto] of [
    ["/v1/payment_methods", "Meios de pagamento"],
    ["https://api.mercadopago.com/v1/payments/search", "Payments"],
    ["https://api.mercadopago.com/checkout/preferences", "Checkout Pro"],
    ["https://outro.example/v1/payment_methods", undefined],
  ]) {
    const [nota] = notas(
      "mercado",
      '<article class="changelog-entry"><time datetime="2026-12-08"></time>' +
        entrada +
        " descontinuado</article>",
    );
    assert.equal(classificar("mercado", nota)?.assunto, assunto);
  }
});
