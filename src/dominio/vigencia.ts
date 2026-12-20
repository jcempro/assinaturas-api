/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { Temporal } from "@js-temporal/polyfill";
import type { Modelos } from "../sdk/tipos";

/** C3. Aplicar o deslocamento à âncora original para recuperar o dia 31. */
export function aniversario(inicio: string, meses: number, fuso: string) {
  if (!Number.isSafeInteger(meses) || meses < 1) throw Error("meses-invalidos");
  return Temporal.Instant.from(inicio)
    .toZonedDateTimeISO(fuso)
    .add({ months: meses }, { overflow: "constrain" })
    .toInstant()
    .toString({ smallestUnit: "millisecond" });
}
export interface Concessao {
  produto: string;
  titular: string;
  recurso: string;
  tipo: string;
  referencia: string;
  inicio: string;
  fim: string | null;
  revogado: string | null;
  permanente?: boolean;
}
/** C4. O fim e a revogação excluem o próprio instante. Só origens vigentes são expostas. */
export function decidir(
  registros: Concessao[],
  produto: string,
  titular: string,
  agora: number,
  recursos: string[],
): Modelos["Direito"][] {
  return [...new Set(recursos)].sort().map((recurso) => {
    const linhas = registros.filter(
      (r) =>
        r.titular === titular && r.produto === produto && r.recurso === recurso,
    );
    const estados = linhas.map((r) => {
      const inicio = Date.parse(r.inicio),
        fim =
          r.fim === null && r.permanente ? Infinity : Date.parse(r.fim ?? "");
      if (
        !(inicio < fim) ||
        (r.revogado !== null && !Number.isFinite(Date.parse(r.revogado)))
      )
        return "nao_confirmado";
      if (r.revogado && Date.parse(r.revogado) <= agora) return "revogado";
      return agora < inicio ? "futuro" : agora >= fim ? "expirado" : "ativo";
    });
    const ordem = [
      "ativo",
      "nao_confirmado",
      "futuro",
      "expirado",
      "revogado",
    ] as const;
    const estado = ordem.find((v) => estados.some((e) => e === v)) ?? "ausente";
    return {
      recurso,
      estado,
      origens: linhas
        .filter((_, i) => estados[i] === "ativo")
        .map(({ tipo, referencia, inicio, fim }) => ({
          tipo,
          referencia,
          inicio,
          fim,
        }))
        .sort((a, b) => a.referencia.localeCompare(b.referencia)),
    };
  });
}
export interface Tarifa {
  moeda: string;
  fixo: number;
  pontosBase: number;
  minimo: number;
  extras: number;
  maximo: number;
  fonte: string;
  inicio: string;
  fim: string;
  arredondamento: "cima" | "proximo";
}
/** P2. Percentual em centésimos de ponto percentual e valores em unidades menores. */
export function custo(
  bruto: number,
  moeda: string,
  t: Tarifa | undefined,
  agora: number,
) {
  if (
    !t ||
    !t.fonte ||
    t.moeda !== moeda ||
    !(Date.parse(t.inicio) <= agora && agora < Date.parse(t.fim)) ||
    bruto <= 0 ||
    !["cima", "proximo"].includes(t.arredondamento) ||
    ![bruto, t.fixo, t.minimo, t.extras, t.pontosBase, t.maximo].every(
      (x) => Number.isSafeInteger(x) && x >= 0,
    )
  )
    return null;
  const percentual =
    (BigInt(bruto) * BigInt(t.pontosBase) +
      (t.arredondamento === "cima" ? 9999n : 5000n)) /
    10000n;
  const cobrado = Math.max(t.minimo, Number(percentual) + t.fixo) + t.extras;
  if (!Number.isSafeInteger(cobrado)) return null;
  return {
    cobrado,
    liquido: bruto - cobrado,
    taxaEfetiva: cobrado / bruto,
    permitido: cobrado <= t.maximo && cobrado < bruto,
  };
}
