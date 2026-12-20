/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { parseTree, findNodeAtLocation } from "jsonc-parser";
import { Temporal } from "@js-temporal/polyfill";
import { lerTextoJson, lerJson, validar } from "../sdk/validacao";
import { exige, iso, type Politica } from "./ambiente";
import { centavosBRL } from "../dominio/cambio";
import type { Oferta, Modelos } from "../sdk/tipos";

/** Devolve a data civil da praça de referência, independente do fuso do assinante. */
function diaSP(ms: number) {
  return Temporal.Instant.fromEpochMilliseconds(ms)
    .toZonedDateTimeISO("America/Sao_Paulo")
    .toPlainDate()
    .toString();
}

/** A operação fornece o par de datas do calendário homologado. Nunca inferir feriados da ausência de dados. */
function vigente(p: Politica, agora: number) {
  const a = p.ptax;
  if (
    !a ||
    Object.keys(a).length !== 3 ||
    typeof a.calendario !== "string" ||
    p.moeda !== "BRL" ||
    a.dia !== diaSP(agora) ||
    !/^[a-zA-Z0-9._-]{1,64}$/.test(a.calendario) ||
    typeof a.competencia !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(a.competencia) ||
    a.competencia >= a.dia
  )
    return false;
  const data = Temporal.PlainDate.from(a.competencia);
  return data.dayOfWeek <= 5 && data.toString() === a.competencia;
}

/** Cota sob demanda do operador. A consulta externa contém apenas USD, data pública e seleção de campos. */
export async function cotar(
  p: Politica,
  centavos: number,
  agora: number,
): Promise<Modelos["ReferenciaUSD"]> {
  exige(vigente(p, agora) && p.ptax, 503, "calendario-indisponivel");
  exige(Number.isSafeInteger(centavos) && centavos > 0);
  const { dia, competencia, calendario } = p.ptax;
  const [ano, mes, d] = competencia.split("-");
  const data = mes + "-" + d + "-" + ano;
  const url =
    "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoMoedaPeriodo(moeda=@moeda,dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)?@moeda=%27USD%27&@dataInicial=%27" +
    data +
    "%27&@dataFinalCotacao=%27" +
    data +
    "%27&$format=json&$select=cotacaoVenda,dataHoraCotacao,tipoBoletim";
  const resposta = await fetch(url, {
    redirect: "error",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(4500),
  });
  exige(resposta.status === 200, 503, "ptax-indisponivel");
  const texto = await lerTextoJson(resposta, 65536);
  const lote = lerJson(texto) as {
    value: { tipoBoletim: string; dataHoraCotacao: string }[];
  };
  exige(
    lote &&
      Array.isArray(lote.value) &&
      !("@odata.nextLink" in lote) &&
      !("odata.nextLink" in lote),
    503,
    "ptax-incompleta",
  );
  const finais = lote.value.filter((x) => x.tipoBoletim === "Fechamento");
  exige(
    finais.length === 1 &&
      lote.value.every((x) => x.dataHoraCotacao.startsWith(competencia + " ")),
    503,
    "ptax-ambigua",
  );
  // Extrair o literal numérico da posição exata. Converter primeiro para ponto flutuante perde dígitos.
  const arvore = parseTree(texto);
  const no =
    arvore &&
    findNodeAtLocation(arvore, [
      "value",
      lote.value.indexOf(finais[0]),
      "cotacaoVenda",
    ]);
  exige(no?.type === "number", 503, "ptax-formato");
  const venda = texto.slice(no.offset, no.offset + no.length);
  const instante = Date.now();
  const ref = {
    centavos,
    dia,
    competencia,
    calendario,
    venda,
    consultadaEm: iso(instante),
  };
  exige(
    diaSP(instante) === dia &&
      validar("ReferenciaUSD", ref) &&
      centavosBRL(centavos, venda) > 0,
    503,
    "ptax-invalida",
  );
  return ref;
}

/** Ofertas fixas não dependem da PTAX. Uma oferta indexada expirada perde elegibilidade para novos aceites. */
export function conversaoValida(
  o: Oferta,
  p: Politica,
  agora: number,
): boolean {
  const r = o.referenciaUSD;
  if (r === undefined) return true;
  try {
    return (
      vigente(p, agora) &&
      r.dia === p.ptax?.dia &&
      r.calendario === p.ptax.calendario &&
      r.competencia === p.ptax.competencia &&
      diaSP(Date.parse(r.consultadaEm)) === r.dia &&
      Date.parse(r.consultadaEm) <= agora &&
      o.moeda === "BRL" &&
      o.casas === 2 &&
      o.renovacao !== "automatica" &&
      centavosBRL(r.centavos, r.venda) === o.valorMenor
    );
  } catch {
    return false;
  }
}
