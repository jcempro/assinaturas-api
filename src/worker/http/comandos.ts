/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { digest, exige, iso } from "../ambiente";
import type { Privado } from "./consultas";

/** Forma canônica independente de ordenação, incluindo campos aninhados de oferta. */
function normalizar(valor: unknown): string {
  if (Array.isArray(valor)) return "[" + valor.map(normalizar).join(",") + "]";
  if (valor !== null && typeof valor === "object")
    return (
      "{" +
      Object.entries(valor)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => JSON.stringify(k) + ":" + normalizar(v))
        .join(",") +
      "}"
    );
  return JSON.stringify(valor);
}
/** Uma mesma intenção administrativa não executa duas vezes se a confirmação se perder. */
export async function comando(
  ctx: Privado,
  rota: string,
  chave: string,
  corpo: unknown,
  executar: () => Promise<unknown>,
) {
  const { s, e, produto } = ctx;
  exige(s.forte, 403, "reautenticar");
  if (rota.startsWith("admin/")) exige(s.papel === "admin", 403, "permissao");
  const id = crypto.randomUUID();
  const h = await digest(normalizar([e.AMBIENTE, s.perfil, rota, corpo]));
  const insercao = await e.DB.prepare(
    "INSERT OR IGNORE INTO comandos VALUES(?,?,?,?,?,?,NULL)",
  )
    .bind(produto, s.titular, chave, h, id, iso(Date.now()))
    .run();
  if (!insercao.meta.changes) {
    const anterior = await e.DB.prepare(
      "SELECT impressao,resultado,criado FROM comandos WHERE produto=? AND titular=? AND chave=?",
    )
      .bind(produto, s.titular, chave)
      .first<{ impressao: string; resultado: string; criado: string }>();
    exige(anterior?.impressao === h, 409, "chave-em-conflito");
    exige(anterior.resultado, 409, "comando-em-analise");
    if (rota === "conta/vincular")
      exige(Date.now() - Date.parse(anterior.criado) < 180000, 409, "expirado");
    return JSON.parse(anterior.resultado);
  }
  // Sem prova de falha anterior ao efeito, uma nova tentativa deve consultar a operação.
  const resultado = await executar();
  await e.DB.prepare("UPDATE comandos SET resultado=? WHERE id=?")
    .bind(JSON.stringify(resultado), id)
    .run();
  return resultado;
}
