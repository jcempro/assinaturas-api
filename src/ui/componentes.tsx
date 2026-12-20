/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { useEffect, useState, useRef } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { integrado, sessao, type SessaoWeb } from "./sessao";
import css from "./app.module.scss";
import type { Oferta } from "../sdk/tipos";
export { css };
export const dinheiro = (valor: number, casas: number, moeda: string) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: moeda }).format(
    valor / 10 ** casas,
  );
/** Mantém o total BRL em destaque no componente pai e contextualiza a referência da oferta. */
export function Referencia({ oferta }: { oferta: Oferta }) {
  const r = oferta.referenciaUSD;
  if (!r) return null;
  return (
    <p>
      Base de {dinheiro(r.centavos, 2, "USD")} · PTAX de venda do Banco Central
      de {r.competencia.split("-").reverse().join("/")} a R${" "}
      {r.venda.replace(".", ",")} por dólar. Consulta em{" "}
      {new Date(r.consultadaEm).toLocaleString("pt-BR", {
        timeZone: "America/Sao_Paulo",
      })}{" "}
      (São Paulo). Aceite até o fim de {r.dia.split("-").reverse().join("/")} em
      São Paulo.
    </p>
  );
}
export const data = (v: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(v));
export function Area({
  tipo,
  children,
}: {
  tipo: "admin" | "portal";
  children: (s?: SessaoWeb) => ComponentChildren;
}) {
  const [s, set] = useState<SessaoWeb>();
  const [erro, falha] = useState(false);
  useEffect(() => {
    if (!integrado) return;
    let vigente = true,
      timer: number;
    function sair() {
      vigente = false;
      set(undefined);
      falha(true);
      clearTimeout(timer);
    }
    sessao(tipo)
      .then((x) => {
        if (vigente) {
          set(x);
          timer = window.setTimeout(sair, Math.max(0, x.expira - Date.now()));
        }
      })
      .catch(sair);
    addEventListener("pagehide", sair);
    return () => {
      sair();
      removeEventListener("pagehide", sair);
    };
  }, []);
  if (integrado && !s)
    return (
      <section>
        <h1>{erro ? "É preciso entrar" : "Conferindo a sessão…"}</h1>
        {erro && (
          <a class="botao" href={"/entrar/" + tipo}>
            Entrar
          </a>
        )}
      </section>
    );
  return (
    <section class={css.pagina}>
      {!s && (
        <div class={css.nota}>
          Demonstração · Dados fictícios. Nenhuma ação afeta cobranças ou
          acessos reais.
        </div>
      )}
      {children(s)}
      {s && (
        <form method="post" action={"/sair/" + tipo}>
          <button>Sair</button>
        </form>
      )}
    </section>
  );
}
export function Mensagem({
  erro,
  ocupado,
}: {
  erro: string;
  ocupado: boolean;
}) {
  return (
    <>
      {ocupado && <p role="status">Conferindo os dados…</p>}
      {erro && (
        <p class={css.erro} role="alert">
          {erro}
        </p>
      )}
    </>
  );
}
export function usarPagina(pagina: string) {
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    const titulo = document.querySelector<HTMLElement>("h1");
    if (titulo) {
      titulo.tabIndex = -1;
      titulo.focus();
    }
  }, [pagina]);
}
