/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { Miniflare } from "miniflare";
import { it, expect, beforeAll, afterAll, vi } from "vitest";
import { readFileSync } from "node:fs";
import { atender } from "../src/worker";
import type { Oferta } from "../src/sdk/tipos";
import { amostra } from "../src/worker/teste";
import { criarCliente } from "../src/sdk";
import { type Ambiente, type Politica, digest } from "../src/worker/ambiente";
import {
  registrar,
  receber,
  processar,
  reconciliar,
} from "../src/worker/pagamentos/eventos";
import type { Evento } from "../src/aplicacao/eventos/efeitos";
import { aniversario, custo } from "../src/dominio/vigencia";
import { comprovar } from "../src/dominio/beneficios/prova";

// Os ensaios de D1 não consultam Google. A validação real da biblioteca com
// chave de teste independente é exercitada em identidade.test.ts.
vi.mock("jose", () => ({
  createRemoteJWKSet: () => null,
  jwtVerify: async (
    _token: string,
    _chaves: unknown,
    op: { audience: string },
  ) => {
    const agora = Math.floor(Date.now() / 1000);
    return {
      protectedHeader: { kid: "local" },
      payload: {
        sub: "usuario",
        aud: op.audience,
        iat: agora,
        auth_time: agora,
        exp: agora + 600,
      },
    };
  },
}));

const inicio = "2026-01-01T00:00:00.000Z",
  fim = "2099-01-01T00:00:00.000Z";
const origem = "https://app.example";
const tarifa = {
  moeda: "BRL",
  fixo: 100,
  pontosBase: 250,
  minimo: 0,
  extras: 0,
  maximo: 400,
  fonte: "teste",
  inicio,
  fim,
  arredondamento: "proximo" as const,
};
const p: Politica = {
  ambiente: "teste",
  responsavel: "operacao",
  origens: [origem],
  fuso: "UTC",
  projeto: "aplicativo",
  portal: "portal",
  admin: "admin",
  provedor: "teste",
  conta: "t",
  checkout: "https://checkout.example",
  recursos: ["caderno"],
  moeda: "BRL",
  canal: "web",
  pais: "BR",
  tarifas: { pix: tarifa },
  homologado: true,
  validadeSegundos: 30,
  bonus: {
    rede: "teste",
    formato: "texto",
    plano: "pro",
    versao: "1",
    recurso: "caderno",
    duracaoHoras: 2,
    bloqueioHoras: 240,
    destino: origem,
  },
};
const oferta = {
  plano: "pro",
  oferta: "anual",
  versaoOferta: 1,
  moeda: "BRL",
  valorMenor: 5000,
  casas: 2,
  periodo: "anual",
  renovacao: "manual",
  recursos: ["caderno"],
  limites: [],
  meios: ["pix"],
  elegivel: true,
  condicoes: "acesso anual",
};
const compra = { plano: "pro", oferta: "anual", versaoOferta: 1, meio: "pix" };
const retorno = vi.fn(async (req: Request) =>
  Response.json(
    req.url.endsWith("cancelar")
      ? { cancelado: true }
      : {
          checkout:
            p.checkout +
            "/checkout/" +
            ((await req.json()) as { contratacao: string }).contratacao,
          expiraEm: fim,
        },
  ),
);
let mf: Miniflare, e: Ambiente;
beforeAll(async () => {
  mf = new Miniflare({
    workers: [
      {
        config: {
          name: "gestor",
          compatibilityDate: "2026-01-01",
          manifest: {
            mainModule: "index.mjs",
            modulesRoot: process.cwd(),
            modules: {
              "index.mjs": {
                type: "esm",
                contents: "export default {fetch(){return new Response()}}",
              },
            },
          },
          env: { DB: { type: "d1", id: "d1-teste" } },
        },
      },
    ],
  });
  const DB = (await mf.getD1Database("DB")) as unknown as Ambiente["DB"];
  e = {
    DB,
    AMBIENTE: "teste",
    ORIGENS: origem,
    LIMITE: { limit: async () => ({ success: true }) },
    IDENTIDADE: {
      async fetch(req) {
        const v = (await req.json()) as {
          token: string;
          projeto: string;
          emissor: string;
        };
        return Response.json({
          valido: v.token === "abc",
          ambiente: "teste",
          projeto: v.projeto,
          emissor: v.emissor,
          sub: "usuario",
          expira: Date.now() + 600000,
          verificado: Date.now(),
          forte: true,
        });
      },
    },
    PAGAMENTOS: { fetch: retorno },
    PROVAS: {
      async fetch(req) {
        const v = (await req.json()) as {
          desafio: { id: string; inicio: string };
        };
        return Response.json({
          objeto: "publicacao",
          autor: "titular",
          desafio: v.desafio.id,
          publico: true,
          midia: true,
          codigoIsolado: true,
          destino: origem,
          publicadoEm: v.desafio.inicio,
        });
      },
    },
  };
  const sql = ["0001-gestor", "0002-controle"]
    .map((nome) => readFileSync("migracoes/d1/" + nome + ".sql", "utf8"))
    .join("\n")
    .replace(/^--.*$/gm, "")
    .trim();
  for (const stmt of sql.split(/;\s*(?=CREATE )/)) await DB.prepare(stmt).run();
  for (const stmt of readFileSync("testes/fixtures/publico.sql", "utf8")
    .replace(/^--.*$/gm, "")
    .trim()
    .split(/;\s*(?=INSERT )/))
    await DB.prepare(stmt).run();
  for (const produto of ["alfa", "beta", "gama", "delta", "cambio"]) {
    await DB.prepare("INSERT INTO produtos VALUES(?,1,?,1)")
      .bind(produto, JSON.stringify(p))
      .run();
    await DB.prepare("INSERT INTO ofertas VALUES(?,'pro','anual',1,?,?,NULL)")
      .bind(
        produto,
        JSON.stringify({
          ...oferta,
          valorMenor: produto === "beta" ? 6000 : 5000,
        }),
        inicio,
      )
      .run();
    if (produto === "beta") continue;
    for (const projeto of ["portal", "aplicativo", "admin"]) {
      const emissor = "https://securetoken.google.com/" + projeto;
      await DB.prepare("INSERT INTO vinculos VALUES(?,?,?,'titular',?)")
        .bind(
          produto,
          emissor,
          await digest(JSON.stringify(["teste", emissor, projeto, "usuario"])),
          projeto === "admin" ? "admin" : "titular",
        )
        .run();
    }
  }
}, 30000);
afterAll(async () => {
  await mf?.dispose();
});
it("isola canal de notificações e só encaminha os cabeçalhos contratados", async () => {
  const enviar = vi.fn(async (r: Request) => {
    expect([...r.headers.keys()].sort()).toEqual([
      "content-type",
      "webhook-id",
      "webhook-signature",
      "webhook-timestamp",
    ]);
    expect(await r.text()).toBe("exemplo");
    return new Response(null, { status: 403 });
  });
  const ambiente = { ...e, PAGAMENTOS: { fetch: enviar } };
  const pedido = (extras: Record<string, string>) =>
    new Request("https://teste.example/entrega", {
      method: "POST",
      body: "exemplo",
      headers: {
        "Webhook-Id": "1",
        "Webhook-Timestamp": "1",
        "Webhook-Signature": "exemplo",
        "X-Ignorado": "x",
        ...extras,
      },
    });
  for (const cabecalho of ["Cookie", "Authorization"]) {
    await expect(
      receber(ambiente, "alfa", p, pedido({ [cabecalho]: "exemplo" })),
    ).rejects.toMatchObject({ status: 403 });
  }
  expect(enviar).not.toHaveBeenCalled();
  await expect(receber(ambiente, "alfa", p, pedido({}))).rejects.toMatchObject({
    status: 403,
  });
  expect(enviar).toHaveBeenCalledOnce();
});
it("fronteira de homologação expõe apenas um catálogo fixo sem credencial ou escrita", async () => {
  const isolado: Ambiente = {
    DB: e.DB,
    LIMITE: e.LIMITE,
    AMBIENTE: "teste",
    ORIGENS: origem,
  };
  const url = "https://teste.example/v1/produtos/amostra/planos";
  const r = await amostra(new Request(url), isolado);
  expect(r.status).toBe(200);
  expect(
    ((await r.json()) as { ofertas: Oferta[] }).ofertas[0].valorMenor,
  ).toBe(0);
  for (const req of [
    new Request(url, { method: "POST" }),
    new Request(url + "?cursor=x"),
    new Request(url.replace("planos", "direitos")),
    new Request(url.replace("amostra", "alfa")),
    new Request(url, { headers: { Authorization: "Bearer x" } }),
    new Request(url, { headers: { Cookie: "exemplo=x" } }),
  ]) {
    expect((await amostra(req, isolado)).status).toBe(404);
  }
  expect((await amostra(new Request(url), e)).status).toBe(503);
  expect(
    (await amostra(new Request(url), { ...isolado, AMBIENTE: "producao" }))
      .status,
  ).toBe(503);
});
it("o SDK lê o catálogo público de teste no Worker e bloqueia acesso privado", async () => {
  vi.stubGlobal("fetch", (u: URL, init: RequestInit) =>
    atender(new Request(u, init), e),
  );
  const c = criarCliente({
    produto: "amostra",
    baseUrl: "https://teste.example",
    obterToken: async () => null,
  });
  try {
    expect(await c.listarPlanos()).toMatchObject({
      tipo: "sucesso",
      dados: { produto: "amostra", ofertas: [{ valorMenor: 0, meios: [] }] },
    });
    expect(await c.consultarDireitos()).toMatchObject({
      tipo: "erro",
      codigo: "sessao-ausente",
    });
  } finally {
    c.encerrar();
    vi.unstubAllGlobals();
  }
});
it("I2 e I3 repetem pedido sem gerar duas solicitações", async () => {
  const chave = crypto.randomUUID();
  const a = await pedir("conta/copia", { confirmar: true }, chave);
  const b = await pedir("conta/copia", { confirmar: true }, chave);
  expect(a.status).toBe(200);
  expect(a.body.id).toBeTruthy();
  expect(a.body.id).toBe(b.body.id);
  expect((await pedir("conta/historico")).body.pedidos).toEqual([
    expect.objectContaining({
      id: a.body.id,
      estado: "pendente",
      assunto: "copia",
    }),
  ]);
  expect(
    (await pedir("conta/exclusao", { confirmar: true }, chave)).status,
  ).toBe(409);
});
it("uma URL com credencial não sai do adaptador nem entra no resultado persistido", async () => {
  const chave = crypto.randomUUID();
  const simulador = {
    ...e,
    PAGAMENTOS: {
      fetch: async () =>
        Response.json({
          checkout: p.checkout + "/checkout/x?token=exemplo",
          expiraEm: fim,
        }),
    },
  };
  const resposta = await atender(
    new Request(origem + "/v1/produtos/delta/contratacoes", {
      method: "POST",
      headers: {
        "X-Contexto": "portal",
        "Content-Type": "application/json",
        "Idempotency-Key": chave,
        "X-Request-Id": crypto.randomUUID(),
        Authorization: "Bearer abc",
      },
      body: JSON.stringify(compra),
    }),
    simulador,
  );
  expect(resposta.status).toBe(202);
  expect(await resposta.text()).not.toContain("token=");
  expect(
    await e.DB.prepare("SELECT resultado FROM intencoes WHERE chave=?")
      .bind(chave)
      .first(),
  ).toEqual({ resultado: null });
});
async function pedir(
  rota: string,
  dados?: unknown,
  chave: string = crypto.randomUUID(),
  produto = "alfa",
  token = "abc",
  extra: Record<string, string> = {},
) {
  const r = await atender(
    new Request("https://gestor.example/v1/produtos/" + produto + "/" + rota, {
      method: dados ? "POST" : "GET",
      headers: {
        Origin: origem,
        "X-Contexto": "portal",
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
        "X-Request-Id": crypto.randomUUID(),
        "Idempotency-Key": chave,
        ...extra,
      },
      body: dados ? JSON.stringify(dados) : undefined,
    }),
    e,
  );
  return { status: r.status, body: (await r.json()) as Record<string, any> };
}
it("a administração fixa USD em BRL, rejeita taxa forjada e preserva o total no aceite", async () => {
  const dia = "2026-12-18";
  const { moeda: _moeda, ...config } = p;
  const ptax = { dia, competencia: "2026-12-17", calendario: "ensaio-2026" };
  await e.DB.prepare(
    "UPDATE produtos SET configuracao=? WHERE produto='cambio'",
  )
    .bind(JSON.stringify({ ...config, ptax }))
    .run();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(dia + "T13:00:00Z"));
  const consulta = vi.fn(async () =>
    Response.json({
      value: [
        {
          tipoBoletim: "Fechamento",
          dataHoraCotacao: "2026-12-17 13:00:00.000",
          cotacaoVenda: 5.652,
        },
      ],
    }),
  );
  vi.stubGlobal("fetch", consulta);
  try {
    const post = (rota: string, dados: unknown) =>
      pedir(rota, dados, undefined, "cambio");
    const inicio = { oferta: { ...oferta, versaoOferta: 2 }, baseUSD: 200 };
    const previa = await post("admin/simular", inicio);
    expect(previa.body.valorMenor).toBe(1130);
    const corpo = {
      oferta: previa.body,
      ambiente: "teste",
      confirmar: true,
      motivo: "Conferir câmbio",
    };
    const adulterada = {
      ...previa.body,
      valorMenor: 1000,
      referenciaUSD: { ...previa.body.referenciaUSD, venda: "5" },
    };
    expect(
      (await post("admin/rascunho", { ...corpo, oferta: adulterada })).status,
    ).toBe(409);
    expect((await post("admin/rascunho", corpo)).status).toBe(200);
    expect((await post("admin/publicar", corpo)).status).toBe(200);
    const total = consulta.mock.calls.length;
    const checar = vi.fn(async (req: Request) => {
      const v = (await req.json()) as { oferta: Oferta; contratacao: string };
      expect(v.oferta.valorMenor).toBe(1130);
      expect(v.oferta.moeda).toBe("BRL");
      expect(v.oferta.referenciaUSD).toBeUndefined();
      return Response.json({
        checkout: p.checkout + "/checkout/" + v.contratacao,
        expiraEm: fim,
      });
    });
    retorno.mockImplementationOnce(checar);
    expect(
      (await post("contratacoes", { ...compra, versaoOferta: 2 })).status,
    ).toBe(201);
    expect(checar).toHaveBeenCalledOnce();
    vi.setSystemTime(new Date("2026-12-19T03:00:00Z"));
    expect(
      (await post("contratacoes", { ...compra, versaoOferta: 2 })).status,
    ).toBe(409);
    expect(consulta).toHaveBeenCalledTimes(total);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    retorno.mockClear();
  }
});
it("C3 e P2 calculam calendário e custo sem misturar moedas", () => {
  expect(aniversario("2024-01-31T12:00:00Z", 2, "UTC")).toBe(
    "2024-03-31T12:00:00.000Z",
  );
  expect(custo(5000, "BRL", tarifa, Date.now())?.cobrado).toBe(225);
  expect(custo(5000, "USD", tarifa, Date.now())).toBeNull();
});
it("rejeita prova na fronteira exata", () => {
  expect(
    comprovar(
      {
        objeto: "1",
        autor: "a",
        desafio: "d",
        publicadoEm: inicio,
        publico: true,
        midia: true,
        codigoIsolado: true,
        destino: "x",
      },
      { id: "d", autor: "a", destino: "x", inicio, fim },
      Date.parse(fim),
    ),
  ).toBe(false);
});
it("recusa acesso cruzado, credencial indevida e origem errada", async () => {
  expect((await pedir("direitos", undefined, undefined, "beta")).status).toBe(
    403,
  );
  expect(
    (await pedir("direitos", undefined, undefined, "alfa", "xyz")).status,
  ).toBe(401);
  expect(
    (
      await pedir("planos", undefined, undefined, "alfa", "abc", {
        Origin: "https://outra.example",
      })
    ).status,
  ).toBe(403);
  expect((await pedir("planos")).body.ofertas[0].valorMenor).toBe(5000);
  expect(
    (
      await pedir("assinaturas", undefined, undefined, "alfa", "abc", {
        "X-Contexto": "aplicativo",
      })
    ).status,
  ).toBe(403);
});
it("separa intenção, entrega e crédito. Cancelar preserva acesso. Estorno não ressuscita", async () => {
  const chave = crypto.randomUUID();
  const a = await pedir("contratacoes", compra, chave);
  expect(a.status, JSON.stringify(a)).toBe(201);
  const contrato = a.body.contratacao;
  const b = await pedir("contratacoes", compra, chave);
  expect(b.body.contratacao).toBe(contrato);
  expect(b.body.checkout).toBe(p.checkout + "/checkout/" + contrato);
  const gravado = await e.DB.prepare(
    "SELECT resultado FROM intencoes WHERE id=?",
  )
    .bind(contrato)
    .first<string>("resultado");
  expect(JSON.parse(gravado!)).not.toHaveProperty("checkout");
  expect(b.body.requisicao).not.toBe(a.body.requisicao);
  expect(retorno).toHaveBeenCalledTimes(1);
  expect(
    (await pedir("contratacoes", { ...compra, versaoOferta: 2 }, chave)).status,
  ).toBe(409);
  expect((await pedir("direitos")).body.recursos[0].estado).toBe("ausente");
  const v: Evento = {
    contrato,
    produto: "alfa",
    ambiente: "teste",
    conta: "t",
    provedor: "teste",
    evento: "evt",
    cobranca: "c1",
    tipo: "confirmado",
    moeda: "BRL",
    valorMenor: 5000,
    inicio,
    fim,
  };
  await expect(
    registrar(e, p, "alfa", { ...v, conta: "outra" }),
  ).rejects.toThrow();
  await registrar(e, p, "alfa", v);
  await Promise.all(
    Array.from({ length: 50 }, () => registrar(e, p, "alfa", v)),
  );
  await registrar(e, p, "alfa", { ...v, tipo: "liquidado", evento: "segundo" });
  await Promise.all([processar(e), processar(e)]);
  const d = await pedir("direitos");
  expect(d.body.revisao, JSON.stringify(d)).toBe(1);
  expect(d.body.recursos[0].origens).toHaveLength(1);
  expect(
    (
      await pedir("assinaturas/" + contrato + "/cancelamento", {
        confirmar: true,
      })
    ).body.situacao,
  ).toBe("agendado");
  expect((await pedir("direitos")).body.recursos[0].estado).toBe("ativo");
  await registrar(e, p, "alfa", { ...v, tipo: "estornado", evento: "estorno" });
  await registrar(e, p, "alfa", { ...v, evento: "tardio" });
  await processar(e);
  expect((await pedir("direitos")).body.recursos[0].estado).toBe("revogado");
  expect((await pedir("direitos")).body.revisao).toBe(2);
}, 30000);
it("concilia sem segunda compra e guarda cursor apenas depois do registro", async () => {
  const servico = {
    fetch: async () => Response.json({ eventos: [], proximo: "pagina2" }),
  };
  await reconciliar({ ...e, PAGAMENTOS: servico });
  expect(
    await e.DB.prepare(
      "SELECT cursor FROM conciliacao WHERE produto='alfa'",
    ).first("cursor"),
  ).toBe("pagina2");
});
it("B3 duas tentativas simultâneas, um recibo e resposta estável", async () => {
  const d = await pedir(
    "desafios",
    {
      rede: "teste",
      formato: "texto",
      codigo: "exemplo-ficticio-com-mais-de-22",
    },
    undefined,
    "gama",
  );
  expect(d.status).toBe(201);
  const enviar = (k: string) =>
    pedir(
      "provas",
      { desafio: d.body.desafio, referencia: "objeto" },
      k,
      "gama",
    );
  const ids = [crypto.randomUUID(), crypto.randomUUID()];
  const resultados = await Promise.all(ids.map(enviar));
  const i = resultados.findIndex((x) => x.body.resultado === "concedido");
  expect(
    resultados.filter((x) => x.body.resultado === "concedido"),
  ).toHaveLength(1);
  expect((await enviar(ids[i])).body.recibo).toBe(resultados[i].body.recibo);
  expect(
    (await pedir("direitos", undefined, undefined, "gama")).body.revisao,
  ).toBe(1);
});
it("publica rascunho sob audiência administrativa e preserva versões", async () => {
  const corpo = {
    oferta: { ...oferta, versaoOferta: 2 },
    confirmar: true,
    ambiente: "teste",
    motivo: "Novo ciclo",
  };
  expect((await pedir("admin/rascunho", corpo)).status).toBe(200);
  expect((await pedir("admin/publicar", corpo)).status).toBe(200);
  expect(
    (await pedir("planos")).body.ofertas.map(
      (o: { versaoOferta: number }) => o.versaoOferta,
    ),
  ).toEqual([2]);
  expect((await pedir("admin/painel")).body.auditoria).toHaveLength(2);
});
it("reagendamento respeita produto, limite, chave e ambiente sem conceder direitos", async () => {
  const motivo = {
    ambiente: "teste",
    confirmar: true,
    motivo: "Conferir registros",
  };
  // Os registros ficam em revisão, sem simular confirmação do provedor.
  for (const produto of ["delta", "gama"]) {
    await e.DB.batch(
      Array.from({ length: 11 }, (_, i) =>
        e.DB.prepare(
          "INSERT INTO eventos VALUES('teste','teste','t',?,?,?,'revisao',?,3)",
        ).bind(produto + i, JSON.stringify({ produto }), inicio, inicio),
      ),
    );
  }
  const rota = "admin/reconciliar";
  expect(
    (await pedir(rota, { ...motivo, ambiente: "producao" }, undefined, "delta"))
      .status,
  ).toBe(400);
  const chave = crypto.randomUUID();
  for (let i = 0; i < 2; i++)
    expect((await pedir(rota, motivo, chave, "delta")).body.reagendados).toBe(
      10,
    );
  const contagem = async (produto: string) =>
    e.DB.prepare(
      "SELECT COUNT(*) AS n FROM eventos WHERE json_extract(dados,'$.produto')=? AND estado='revisao'",
    )
      .bind(produto)
      .first("n");
  expect(await contagem("delta")).toBe(1);
  expect(await contagem("gama")).toBe(11);
  expect(
    await e.DB.prepare(
      "SELECT COUNT(*) AS n FROM direitos WHERE produto='delta'",
    ).first("n"),
  ).toBe(0);
  expect(
    (await pedir("admin/painel", undefined, undefined, "delta")).body.auditoria,
  ).toHaveLength(1);
});
