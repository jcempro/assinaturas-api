/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
/** Converte centavos USD em centavos BRL com a taxa decimal integral e um único arredondamento ao par. */
export function centavosBRL(base: number, venda: string): number {
  if (
    !Number.isSafeInteger(base) ||
    base <= 0 ||
    typeof venda !== "string" ||
    !/^(0|[1-9][0-9]{0,5})([.][0-9]{1,10})?$/.test(venda)
  )
    throw Error("cotacao-invalida");
  const [inteiro, fracao = ""] = venda.split(".");
  const unidade = 10n ** BigInt(fracao.length);
  const produto = BigInt(base) * BigInt(inteiro + fracao);
  const piso = produto / unidade;
  const dobro = 2n * (produto % unidade);
  const total =
    piso +
    (dobro > unidade || (dobro === unidade && piso % 2n === 1n) ? 1n : 0n);
  if (total <= 0n || total > BigInt(Number.MAX_SAFE_INTEGER))
    throw Error("valor-invalido");
  return Number(total);
}
