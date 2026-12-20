/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import type { components, operations } from "./gerado/api.js";
export type { components, operations, paths } from "./gerado/api.js";
export type Modelos = components["schemas"];
export type Operacao = keyof operations;
export type Direitos = Modelos["Direitos"];
export type Oferta = Modelos["Oferta"];
export type Resultado<T> =
  | { tipo: "sucesso"; dados: T }
  | ({ tipo: "pendente" } & Modelos["Pendencia"])
  | ({ tipo: "erro"; status?: number } & Modelos["Erro"]);
export interface Configuracao {
  baseUrl: string;
  perfil?: "portal" | "aplicativo";
  produto: string;
  obterToken: () => Promise<string | null>;
  prazoMs?: number;
  origensCheckout?: readonly string[];
}
export type Opcoes = { sinal?: AbortSignal };
export type Mutacao = Opcoes & { chave: string };
export type Pagina = Opcoes & { limite?: number; cursor?: string };
