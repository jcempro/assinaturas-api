/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
export type Evento = {
  ambiente: string;
  produto: string;
  provedor: string;
  conta: string;
  evento: string;
  contrato: string;
  cobranca: string;
  moeda: string;
  valorMenor: number;
  inicio: string;
  fim: string;
  tipo: "confirmado" | "liquidado" | "estornado" | "recusado" | "cancelado";
};
/** Confirmação e liquidação têm a mesma identidade econômica. */
export function chaves(e: Evento, titular: string, recurso: string) {
  const base = [
    e.ambiente,
    e.provedor,
    e.conta,
    e.cobranca,
    e.produto,
    titular,
    recurso,
    e.inicio,
    e.fim,
  ];
  const chave = (tipo: string) => JSON.stringify([...base, tipo]);
  return {
    credito: chave("credito"),
    efeito: chave(
      e.tipo === "liquidado" || e.tipo === "confirmado" ? "credito" : e.tipo,
    ),
    estorno: chave("estornado"),
  };
}
