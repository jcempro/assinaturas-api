/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
/** O destino local prepara apenas conteúdo, sem alterar versões ou entregar credenciais. */
module.exports = async ({ args }) => {
  if (args.filter((x) => x !== "--").join(" ") !== "--local")
    throw Error(
      "Destino remoto inativo. Para preparar a prévia, usar npm run publish -- --local.",
    );
  const { construir } = await import("../../constructor/web.mjs");
  await construir();
  console.log("Prévia local em dist/web. Sem publicação externa.");
};
