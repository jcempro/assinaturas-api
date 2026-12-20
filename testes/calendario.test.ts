/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { it, expect } from "vitest";
import { aniversario } from "../src/dominio/vigencia";
import casos from "./fixtures/calendario.json";
it.each(casos)(
  "C3 · $inicio + $meses em $fuso",
  ({ inicio, meses, fuso, esperado }) => {
    expect(aniversario(inicio, meses, fuso)).toBe(esperado);
  },
);
it("mantém a hora civil com mudança de horário de verão", () => {
  expect(aniversario("2024-02-10T17:00:00.000Z", 1, "America/New_York")).toBe(
    "2024-03-10T16:00:00.000Z",
  );
});
