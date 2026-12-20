/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { visit } from "jsonc-parser";
import * as validadores from "./gerado/validar.js";
import type { Modelos, Direitos } from "./tipos.js";

/** Valida a forma de um modelo v1 antes das regras contextuais. */
export function validar<K extends keyof Modelos>(
  nome: K,
  valor: unknown,
): valor is Modelos[K] {
  return Object.hasOwn(validadores, nome) && validadores[nome](valor);
}
export const identificador = /^[a-z][a-z0-9-]{0,63}$/;
export const uuid =
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
/** JSON estrito, inclusive propriedades equivalentes escritas com escapes. */
export function lerJson(texto: string): unknown {
  const pilha: Set<string>[] = [];
  visit(
    texto,
    {
      onObjectBegin() {
        pilha.push(new Set());
      },
      onObjectProperty(k) {
        const atual = pilha.at(-1)!;
        if (atual.has(k)) throw Error("chave_repetida");
        atual.add(k);
      },
      onObjectEnd() {
        pilha.pop();
      },
    },
    { disallowComments: true },
  );
  return JSON.parse(texto);
}
/** Limita bytes descomprimidos, mesmo quando o servidor omite Content-Length. */
export async function lerCorpo(msg: Request | Response, maximo: number) {
  return lerJson(await lerTextoJson(msg, maximo));
}
/** Preserva os caracteres decimais recebidos quando uma integração precisa do valor exato. */
export async function lerTextoJson(msg: Request | Response, maximo: number) {
  if (
    !/^application\/json(?:\s*;|$)/i.test(msg.headers.get("content-type") ?? "")
  )
    throw Error("midia");
  const reader = msg.body?.getReader();
  if (!reader) throw Error("vazio");
  const bytes = new Uint8Array(maximo);
  let tamanho = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value.length > maximo - tamanho) {
      void reader.cancel().catch(() => {});
      throw Error("excesso");
    }
    bytes.set(value, tamanho);
    tamanho += value.length;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(
    bytes.subarray(0, tamanho),
  );
}
/** Validade exclusiva. A sessão deve fornecer um relógio confiável. */
export function conferirDireitos(
  d: Direitos,
  agora: number,
  anterior?: Pick<Direitos, "revisao" | "verificadoEm">,
) {
  const tempo = Date.parse(d.verificadoEm);
  if (!(tempo <= agora && agora < Date.parse(d.validoAte))) return false;
  if (
    anterior &&
    (d.revisao < anterior.revisao ||
      (d.revisao === anterior.revisao &&
        tempo < Date.parse(anterior.verificadoEm)))
  )
    return false;
  const vistos = new Set<string>();
  for (const r of d.recursos ?? []) {
    if (
      vistos.has(r.recurso) ||
      (r.estado === "ativo") !== r.origens.length > 0
    )
      return false;
    vistos.add(r.recurso);
    for (const o of r.origens)
      if (
        Date.parse(o.inicio) > tempo ||
        (o.fim !== null && Date.parse(o.fim) <= agora)
      )
        return false;
  }
  if (d.produto === "livrame") {
    const calculos = d.recursos?.find((r) => r.recurso === "calculos");
    for (const tipo of ["assinatura", "bonus"] as const) {
      const e = d[tipo];
      if (!e) return false;
      const ativo = e.estado === "ativo";
      if (
        ativo &&
        !(Date.parse(e.inicio!) <= tempo && agora < Date.parse(e.fim!))
      )
        return false;
      if (d.recursos) {
        const origens = calculos?.origens.filter((o) => o.tipo === tipo) ?? [];
        if (
          ativo !== !!origens.length ||
          (ativo &&
            !origens.some((o) => o.inicio === e.inicio && o.fim === e.fim))
        )
          return false;
      }
    }
    if (
      calculos?.origens.some((o) => !["assinatura", "bonus"].includes(o.tipo))
    )
      return false;
  }
  return true;
}
/** Lê a forma antiga apenas no perfil que a contratou. Reavaliar no instante do uso. */
export function permite(d: Direitos, recurso: string, agora: number) {
  if (!validar("Direitos", d) || !conferirDireitos(d, agora)) return false;
  return d.recursos
    ? d.recursos.some((r) => r.recurso === recurso && r.estado === "ativo")
    : d.produto === "livrame" &&
        recurso === "calculos" &&
        (d.assinatura?.estado === "ativo" || d.bonus?.estado === "ativo");
}
