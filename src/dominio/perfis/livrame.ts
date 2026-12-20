/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import type { Concessao } from "../vigencia";
import type { Direitos } from "../../sdk/tipos";

/** L3. Mantém os estados separados durante a janela de compatibilidade. */
export function projetar(
  d: Direitos,
  linhas: (Concessao & { plano: string })[],
  agora: number,
) {
  const item = d.recursos?.find((r) => r.recurso === "calculos");
  for (const tipo of ["assinatura", "bonus"] as const) {
    const ativa = item?.origens
      .filter((r) => r.tipo === tipo)
      .sort((a, b) => Date.parse(b.fim!) - Date.parse(a.fim!))[0];
    if (!ativa) {
      const registros = linhas.filter(
        (r) => r.tipo === tipo && r.recurso === "calculos",
      );
      const livres = registros.filter(
        (r) => !r.revogado || Date.parse(r.revogado) > agora,
      );
      d[tipo] = {
        estado: livres.some((r) => Date.parse(r.inicio) > agora)
          ? "futuro"
          : livres.length
            ? "expirado"
            : registros.length
              ? "revogado"
              : "ausente",
      };
      continue;
    }
    const dados = {
      estado: "ativo" as const,
      inicio: ativa.inicio,
      fim: ativa.fim!,
    };
    if (tipo === "bonus") d.bonus = { ...dados, recibo: ativa.referencia };
    else {
      const plano = linhas.find(
        (l) => l.referencia === ativa.referencia,
      )?.plano;
      if (plano !== "mensal" && plano !== "anual")
        throw Error("plano-invalido");
      d.assinatura = { ...dados, plano };
    }
  }
  return d;
}
