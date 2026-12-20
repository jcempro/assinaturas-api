/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
export interface Evidencia {
  objeto: string;
  autor: string;
  publicadoEm: string;
  desafio: string;
  publico: boolean;
  midia: boolean;
  codigoIsolado: boolean;
  destino: string;
}
/** A autoridade do canal devolve fatos verificados, nunca o conteúdo da publicação. */
export function comprovar(
  e: Evidencia,
  d: {
    id: string;
    inicio: string;
    fim: string;
    destino: string;
    autor: string;
  },
  agora: number,
) {
  const quando = Date.parse(e.publicadoEm);
  return (
    !!e.objeto &&
    !!d.autor &&
    e.autor === d.autor &&
    e.desafio === d.id &&
    e.publico === true &&
    e.midia === true &&
    e.codigoIsolado === true &&
    e.destino === d.destino &&
    Date.parse(d.inicio) <= quando &&
    quando <= agora &&
    agora < Date.parse(d.fim)
  );
}
