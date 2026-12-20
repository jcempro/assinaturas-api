/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import type { D1Database } from "@cloudflare/workers-types";
import type { Tarifa } from "../dominio/vigencia";
import type { Oferta } from "../sdk/tipos";
import { identificador } from "../sdk/validacao";
export type Servico = { fetch: (pedido: Request) => Promise<Response> };
export interface Ambiente {
  DB: D1Database;
  AMBIENTE: "teste" | "producao";
  ORIGENS: string;
  IDENTIDADE?: Servico;
  PAGAMENTOS?: Servico;
  PROVAS?: Servico;
  LIMITE?: { limit: (op: { key: string }) => Promise<{ success: boolean }> };
}
/** Configuração aprovada por produto. A competência PTAX é informada pela operação, nunca pelo comprador. */
export type Politica = {
  ambiente: string;
  origens: string[];
  projeto: string;
  portal: string;
  admin: string;
  fuso: string;
  responsavel: string;
  recursos: string[];
  provedor: string;
  conta: string;
  checkout: string;
  moeda: string;
  ptax?: { dia: string; competencia: string; calendario: string };
  pais: string;
  canal: string;
  tarifas: Partial<Record<Oferta["meios"][number], Tarifa>>;
  homologado: boolean;
  validadeSegundos: number;
  bonus?: {
    rede: string;
    formato: string;
    recurso: string;
    duracaoHoras: number;
    destino: string;
    bloqueioHoras: number;
    versao: string;
    plano: string;
  };
};
export class Falha extends Error {
  constructor(
    public status: number,
    codigo: string,
  ) {
    super(codigo);
  }
}
export function exige(
  ok: unknown,
  status = 400,
  codigo = "entrada-invalida",
): asserts ok {
  if (!ok) throw new Falha(status, codigo);
}
/** Normaliza a moeda padrão sem substituir uma moeda informada. Recusa política incompleta ou de outro ambiente. */
export function politica(p: Politica, ambiente: string) {
  if (p && p.moeda === undefined) p = { ...p, moeda: "BRL" };
  const campos =
    "ambiente origens projeto portal admin fuso responsavel recursos provedor conta checkout moeda pais canal tarifas homologado validadeSegundos bonus ptax".split(
      " ",
    );
  exige(
    p &&
      Object.keys(p).every((k) => campos.includes(k)) &&
      p.ambiente === ambiente &&
      ["teste", "producao"].includes(ambiente) &&
      p.homologado === true &&
      p.responsavel &&
      p.projeto &&
      p.portal &&
      p.admin &&
      new Set([p.portal, p.admin, p.projeto]).size === 3 &&
      p.provedor &&
      p.conta &&
      typeof p.moeda === "string" &&
      /^[A-Z]{3}$/.test(p.moeda) &&
      p.pais &&
      p.canal &&
      p.fuso &&
      p.tarifas,
    503,
    "configuracao",
  );
  exige(
    Number.isInteger(p.validadeSegundos) &&
      p.validadeSegundos > 0 &&
      p.validadeSegundos <= 300 &&
      p.origens.length &&
      p.recursos.length &&
      p.recursos.every((x) => identificador.test(x)) &&
      new Set(p.recursos).size === p.recursos.length,
    503,
    "configuracao",
  );
  new Intl.DateTimeFormat("pt-BR", { timeZone: p.fuso });
  for (const origem of [...p.origens, p.checkout])
    exige(
      new URL(origem).origin === origem && origem.startsWith("https://"),
      503,
      "configuracao",
    );
  if (p.bonus) {
    const b = p.bonus;
    exige(
      b.duracaoHoras > 0 &&
        b.bloqueioHoras > 0 &&
        Number.isSafeInteger(b.duracaoHoras) &&
        Number.isSafeInteger(b.bloqueioHoras) &&
        b.versao &&
        b.plano &&
        b.destino.startsWith("https://") &&
        p.recursos.includes(b.recurso) &&
        b.rede &&
        b.formato,
      503,
      "politica",
    );
  }
  return p;
}
export const iso = (n: number) => new Date(n).toISOString();
export async function digest(texto: string) {
  const h = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(texto),
  );
  return Array.from(new Uint8Array(h), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
/** Bindings privados de serviço. Uma falha nunca se transforma em aprovação. */
export async function chamar<T>(
  servico: Servico | undefined,
  acao: string,
  dados: unknown,
): Promise<T> {
  exige(servico, 503, "adaptador-ausente");
  const resposta = await servico.fetch(
    new Request("https://interno/" + acao, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(4500),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    }),
  );
  exige(resposta.status === 200, 503, "adaptador-indisponivel");
  return (await resposta.json()) as T;
}
