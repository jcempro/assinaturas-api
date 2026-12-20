/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { render } from "preact";
import { Area } from "../../ui/componentes";
import { Portal } from "../../portal/portal";
render(
  <Area tipo="portal">{(s) => <Portal sessao={s} />}</Area>,
  document.querySelector("#app")!,
);
