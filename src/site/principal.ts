/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import "../ui/base.scss";
const tema = document.querySelector<HTMLButtonElement>("#tema")!;
function exibir() {
  const escuro = document.documentElement.dataset.tema === "escuro";
  tema.setAttribute("aria-pressed", String(escuro));
  tema.hidden = false;
}
exibir();
tema.onclick = () => {
  const doc = document.documentElement;
  doc.dataset.tema = doc.dataset.tema === "escuro" ? "claro" : "escuro";
  try {
    localStorage.setItem("compasso.tema", doc.dataset.tema);
  } catch {
    /* A preferência permanece nesta página. */
  }
  exibir();
};
