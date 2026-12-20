/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { exige, iso, Falha } from "../ambiente";
import { identificador, lerCorpo, uuid } from "../../sdk/validacao";
import { destinoMP } from "./perfil";

/** MP2. Binding exclusivo do Worker privado, sem acesso ao D1 ou à identidade. */
interface Cofre {
  AMBIENTE: string;
  MP_ACCESS_TOKEN_TESTE: string;
  MP_WEBHOOK_SECRET_TESTE: string;
  MP_VENDEDOR_TESTE: string;
}

/** Operações do canal interno. O cliente nunca escolhe a URL do processador. */
interface Pedido {
  ambiente: string;
  conta: string;
  produto: string;
  contratacao: string;
  meio: string;
  oferta: {
    valorMenor: number;
    moeda: string;
    periodo: string;
    renovacao: string;
  };
  pagamento: string;
  assinatura: string;
  requisicao: string;
}

/** Restringe a API e compartilha o prazo entre leitura e consultas da mesma operação. */
async function api<T>(
  e: Cofre,
  signal: AbortSignal,
  caminho: string,
  corpo?: object,
): Promise<T> {
  // Identidade e processamento têm destinos fixos. Nunca encaminhar o token por redirecionamento.
  const destino =
    caminho === "/users/me"
      ? "https://api.mercadolibre.com/users/me"
      : "https://api.mercadopago.com" + caminho;
  const r = await fetch(destino, {
    method: corpo ? "POST" : "GET",
    redirect: "error",
    cache: "no-store",
    signal,
    headers: {
      Authorization: "Bearer " + e.MP_ACCESS_TOKEN_TESTE,
      "Content-Type": "application/json",
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  exige(r.status === (corpo ? 201 : 200), 503, "provedor");
  return (await lerCorpo(r, 65536)) as T;
}

/** MP2. APP_USR também identifica credenciais de teste no Checkout Pro.
 * Só o titular autenticado marcado como usuário de teste brasileiro autoriza a integração.
 * Descartar o restante do perfil sem log, persistência ou resposta ao chamador.
 */
async function conferirVendedor(e: Cofre, signal: AbortSignal) {
  const perfil = await api<{
    id: number;
    site_id: string;
    country_id: string;
    tags: unknown;
  }>(e, signal, "/users/me");
  exige(
    Number.isSafeInteger(perfil.id) &&
      String(perfil.id) === e.MP_VENDEDOR_TESTE &&
      perfil.site_id === "MLB" &&
      perfil.country_id === "BR" &&
      Array.isArray(perfil.tags) &&
      perfil.tags.includes("test_user"),
    403,
    "vendedor",
  );
}

/** MP2. Seleciona os meios pela lista da conta. Impede parcelas e exclui alternativas do mesmo tipo. */
async function preferencia(e: Cofre, d: Pedido, signal: AbortSignal) {
  const o = d.oferta,
    pix = d.meio === "pix";
  exige(
    uuid.test(d.contratacao) &&
      (pix || d.meio === "cartao") &&
      o.moeda === "BRL" &&
      o.renovacao === "manual" &&
      ["mensal", "anual"].includes(o.periodo) &&
      Number.isSafeInteger(o.valorMenor) &&
      o.valorMenor > 0 &&
      o.valorMenor <= 99999999999,
  );
  await conferirVendedor(e, signal);
  const meios = await api<
    { id: string; payment_type_id: string; status: string }[]
  >(e, signal, "/v1/payment_methods");
  const tipo = pix ? "bank_transfer" : "credit_card";
  exige(
    meios.some(
      (m) =>
        m.status === "active" &&
        m.payment_type_id === tipo &&
        (!pix || m.id === "pix"),
    ),
    503,
    "meio",
  );
  const tipos = new Set(meios.map((m) => m.payment_type_id));
  tipos.delete(tipo);
  const agora = Date.now(),
    expiraEm = iso(agora + 1800000);
  // A referência liga o pagamento à oferta imutável, sem nome, documento ou dados de sessão.
  const r = await api<{
    id: string;
    collector_id: number;
    init_point: string;
    external_reference: string;
  }>(e, signal, "/checkout/preferences", {
    items: [
      {
        id: d.produto,
        title: "Assinatura " + d.produto + " · " + o.periodo,
        quantity: 1,
        currency_id: "BRL",
        unit_price: o.valorMenor / 100,
      },
    ],
    external_reference: d.contratacao,
    expires: true,
    expiration_date_from: iso(agora),
    expiration_date_to: expiraEm,
    payment_methods: {
      installments: 1,
      excluded_payment_types: [...tipos].map((id) => ({ id })),
      excluded_payment_methods: pix
        ? meios
            .filter((m) => m.payment_type_id === tipo && m.id !== "pix")
            .map((m) => ({ id: m.id }))
        : [],
    },
  });
  exige(
    String(r.collector_id) === d.conta &&
      r.external_reference === d.contratacao &&
      r.init_point === destinoMP(d.conta, r.id),
    503,
    "preferencia",
  );
  return { checkout: r.init_point, preferencia: r.id, expiraEm };
}

/** MP3. O provedor assina os identificadores e o tempo. O corpo não prova o estado financeiro. */
async function autenticar(d: Pedido, segredo: string) {
  const partes = /^ts=(\d{10}|\d{13}),\s*v1=([\da-f]{64})$/i.exec(d.assinatura);
  exige(
    partes &&
      /^[\w-]{1,128}$/.test(d.requisicao) &&
      /^[1-9]\d{0,17}$/.test(d.pagamento),
    403,
  );
  const [, ts, hex] = partes;
  exige(
    Math.abs(Date.now() - Number(ts) * (ts.length === 10 ? 1000 : 1)) <= 300000,
    403,
  );
  const enc = new TextEncoder();
  const chave = await crypto.subtle.importKey(
    "raw",
    enc.encode(segredo),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const bytes = Uint8Array.from(hex.match(/../g)!, (v) => parseInt(v, 16));
  const manifesto =
    "id:" + d.pagamento + ";request-id:" + d.requisicao + ";ts:" + ts + ";";
  exige(
    await crypto.subtle.verify("HMAC", chave, bytes, enc.encode(manifesto)),
    403,
  );
}

/** Somente campos da leitura autoritativa necessários para a decisão. */
interface Pagamento {
  id: number;
  collector_id: number;
  live_mode: boolean;
  external_reference: string;
  currency_id: string;
  transaction_amount: number;
  transaction_amount_refunded: number;
  payment_method_id: string;
  payment_type_id: string;
  installments: number;
  date_approved: string;
  status: string;
}

/** Conversão decimal exata. Não arredonda frações inválidas do provedor. */
function centavos(n: number) {
  exige(typeof n === "number" && /^\d{1,9}(\.\d{1,2})?$/.test(String(n)), 409);
  const [inteiro, fracao = ""] = String(n).split(".");
  return Number(inteiro) * 100 + Number(fracao.padEnd(2, "0"));
}

/** Consulta por ID ou por intenção após perda de entrega. Nunca repete a criação da preferência. */
async function consultar(
  e: Cofre,
  d: Pedido,
  signal: AbortSignal,
  notificacao: boolean,
) {
  let pagamentos: Pagamento[];
  // Um pedido forjado não deve disparar nem a consulta de identidade.
  if (notificacao) await autenticar(d, e.MP_WEBHOOK_SECRET_TESTE);
  else exige(uuid.test(d.contratacao));
  await conferirVendedor(e, signal);
  if (notificacao) {
    const item = await api<Pagamento>(e, signal, "/v1/payments/" + d.pagamento);
    exige(String(item.id) === d.pagamento, 403);
    pagamentos = [item];
  } else {
    const busca = await api<{
      results: Pagamento[];
      paging: { total: number };
    }>(
      e,
      signal,
      "/v1/payments/search?limit=5&external_reference=" + d.contratacao,
    );
    exige(
      busca.paging.total === busca.results.length && busca.results.length <= 5,
      409,
    );
    pagamentos = busca.results;
  }
  // Até recusas e tentativas pendentes precisam pertencer à conta e ao ambiente.
  for (const v of pagamentos)
    exige(
      v.live_mode === false &&
        String(v.collector_id) === d.conta &&
        v.currency_id === "BRL" &&
        Number.isSafeInteger(v.id) &&
        v.id > 0 &&
        uuid.test(v.external_reference) &&
        (notificacao || v.external_reference === d.contratacao),
      403,
    );
  const candidatos = pagamentos.filter(
    (v) => !["rejected", "cancelled"].includes(v.status),
  );
  exige(candidatos.length <= 1, 409);
  if (!candidatos.length && !notificacao) return { situacao: "sem-pagamento" };
  if (!candidatos.length)
    return {
      situacao: "recusado",
      contrato: pagamentos[0].external_reference,
      cobranca: d.pagamento,
    };
  const v = candidatos[0];
  if (["pending", "in_process", "authorized"].includes(v.status))
    return {
      situacao: "aguardar",
      contrato: v.external_reference,
      cobranca: String(v.id),
    };
  const valorMenor = centavos(v.transaction_amount);
  const estorno =
    v.status === "charged_back" ||
    (v.status === "refunded" &&
      centavos(v.transaction_amount_refunded) === valorMenor);
  exige(
    estorno || (v.status === "approved" && v.transaction_amount_refunded === 0),
    409,
  );
  const meio =
    v.payment_method_id === "pix" && v.payment_type_id === "bank_transfer"
      ? "pix"
      : v.payment_type_id === "credit_card" && v.installments === 1
        ? "cartao"
        : null;
  exige(
    meio &&
      valorMenor > 0 &&
      typeof v.date_approved === "string" &&
      Number.isFinite(Date.parse(v.date_approved)),
    409,
  );
  return {
    situacao: estorno ? "estornado" : "confirmado",
    contrato: v.external_reference,
    cobranca: String(v.id),
    conta: d.conta,
    valorMenor,
    meio,
    inicio: iso(Date.parse(v.date_approved)),
  };
}

/** Entrada do binding PAGAMENTOS. Falha fechada, sem eco de dados, tokens ou mensagens externas. */
export default {
  async fetch(req: Request, e: Cofre): Promise<Response> {
    try {
      const url = new URL(req.url);
      exige(
        req.method === "POST" &&
          url.origin === "https://interno" &&
          !url.search &&
          ["/checkout", "/notificacao", "/consultar"].includes(url.pathname),
        403,
      );
      const d = (await lerCorpo(req, 16384)) as Pedido;
      exige(
        e.AMBIENTE === "teste" &&
          d.ambiente === "teste" &&
          d.conta === e.MP_VENDEDOR_TESTE &&
          /^[1-9]\d{0,17}$/.test(d.conta) &&
          identificador.test(d.produto) &&
          /^(?:TEST|APP_USR)-[\w-]{1,512}$/.test(e.MP_ACCESS_TOKEN_TESTE) &&
          e.MP_WEBHOOK_SECRET_TESTE?.length >= 16,
        503,
      );
      const signal = AbortSignal.timeout(4000);
      return Response.json(
        url.pathname === "/checkout"
          ? await preferencia(e, d, signal)
          : await consultar(e, d, signal, url.pathname === "/notificacao"),
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (err) {
      return new Response(null, {
        status: err instanceof Falha ? err.status : 503,
      });
    }
  },
};
