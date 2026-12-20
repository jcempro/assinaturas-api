/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { render } from "preact";
import { Area } from "../../ui/componentes";
import { Admin } from "../../admin/admin";
render(
  <Area tipo="admin">{(s) => <Admin sessao={s} />}</Area>,
  document.querySelector("#app")!,
);
