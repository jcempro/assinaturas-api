/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import type { Politica } from "../ambiente";
import type { Oferta } from "../../sdk/tipos";
import { exige } from "../ambiente";

/** MP1. A origem é pública. O serviço privado confirma o recebedor em cada operação. */
export const origemMP = "https://www.mercadopago.com.br";

/** Um novo conector conserva sua política própria. Este perfil só aceita testes brasileiros. */
export function permiteMP(p: Politica, o: Oferta, meio: string) {
  return (
    p.ambiente === "teste" &&
    p.checkout === origemMP &&
    p.pais === "BR" &&
    p.canal === "web" &&
    /^[1-9]\d{0,17}$/.test(p.conta) &&
    o.renovacao === "manual" &&
    ["mensal", "anual"].includes(o.periodo) &&
    o.moeda === "BRL" &&
    o.casas === 2 &&
    ["cartao", "pix"].includes(meio)
  );
}

/** MP2. Reconstitui o destino na emissão e na retomada, sem aceitar URL do cliente. */
export function destinoMP(conta: string, preferencia: string) {
  exige(
    typeof preferencia === "string" &&
      preferencia.startsWith(conta + "-") &&
      /^[1-9]\d{0,17}-[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(
        preferencia,
      ),
    503,
    "preferencia",
  );
  return origemMP + "/checkout/v1/redirect?pref_id=" + preferencia;
}
