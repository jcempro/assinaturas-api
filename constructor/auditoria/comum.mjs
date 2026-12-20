/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-005 · licença pendente */
import { appendFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { setTimeout as esperar } from "node:timers/promises";

if (Number(process.versions.node.split(".")[0]) < 24)
  throw Error("Node.js 24+ obrigatório");

/** Identifica uma causa sem depender da ordem, do SHA auditado ou do mês. */
export const chave = (texto) =>
  createHash("sha256").update(texto).digest("hex").slice(0, 24);

/** Acrescenta somente mensagens locais ao resumo. */
export function resumo(linha) {
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, linha + "\n");
  else console.log(linha);
}

/** Recusa redirecionamento e limita o corpo já descomprimido. Só leituras transitórias admitem repetição. */
export async function ler(
  url,
  { token, corpo, limite = 6000000, tentativas = 3 } = {},
) {
  const alvo = new URL(url);
  if (
    alvo.protocol !== "https:" ||
    ((token || corpo) && alvo.origin !== "https://api.github.com")
  )
    throw Error("destino");
  for (let i = 1; ; i++) {
    let status;
    try {
      const r = await fetch(alvo, {
        redirect: "error",
        signal: AbortSignal.timeout(18000),
        headers: {
          "User-Agent": "assinaturas-api-auditoria",
          ...(token ? { Authorization: "Bearer " + token } : {}),
          ...(corpo ? { "Content-Type": "application/json" } : {}),
        },
        ...(corpo ? { method: "POST", body: JSON.stringify(corpo) } : {}),
      });
      status = r.status;
      if (!r.ok) {
        await r.body?.cancel();
        throw Error("HTTP " + status);
      }
      const partes = [];
      let bytes = 0;
      for await (const parte of r.body) {
        bytes += parte.length;
        if (bytes > limite) throw Error("limite da resposta");
        partes.push(parte);
      }
      return Buffer.concat(partes).toString("utf8");
    } catch (e) {
      if (
        corpo ||
        i >= tentativas ||
        (status && status !== 429 && status !== 408 && status < 500)
      )
        throw e;
      await esperar(1000 * 2 ** (i - 1));
    }
  }
}

/** Endereços aceitos para evidências. O publicador não visita links do relatório. */
export const fontes = {
  cloudflare: "https://developers.cloudflare.com/changelog/rss/index.xml",
  firebase: "https://firebase.google.com/support/releases",
  tokens: "https://firebase.google.com/docs/auth/admin/verify-id-tokens?hl=en",
  ptax: "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/$metadata",
  mercado: "https://www.mercadopago.com.br/developers/pt/changelog?page=",
  conta:
    "https://developers.mercadolivre.com.br/pt_br/servico-consulta-de-usuarios",
  node: "https://raw.githubusercontent.com/nodejs/Release/main/schedule.json",
  npm: "https://registry.npmjs.org/",
  aviso: "https://github.com/advisories/",
};
