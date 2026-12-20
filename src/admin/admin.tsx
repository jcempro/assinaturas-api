/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { useEffect, useState } from "preact/hooks";
import { css, dinheiro, Mensagem } from "../ui/componentes";
import type { Oferta } from "../sdk/tipos";
import { privado, type SessaoWeb } from "../ui/sessao";
interface Painel {
  produto: string;
  ambiente: string;
  papel: string;
  ofertas: { dados: string; inicio: string | null; retirada: string | null }[];
  auditoria: { acao: string; motivo: string; instante: string }[];
  divergencias: { estado: string; quantidade: number }[];
  antes: number | null;
  leituras: number;
}
const modelo: Oferta = {
  plano: "pro",
  oferta: "anual",
  versaoOferta: 1,
  moeda: "BRL",
  valorMenor: 19900,
  casas: 2,
  periodo: "anual",
  renovacao: "manual",
  recursos: ["arquivo"],
  limites: [],
  meios: ["pix"],
  elegivel: true,
  condicoes: "Um ano de acesso sem renovação automática.",
};
const demo: Painel = {
  produto: "caderno",
  ambiente: "teste",
  papel: "admin",
  ofertas: [
    { dados: JSON.stringify(modelo), inicio: "2026-12-01", retirada: null },
  ],
  auditoria: [
    {
      acao: "Conciliação",
      motivo: "Duas entregas da cobrança AT-5038. Um único crédito.",
      instante: "2026-12-19",
    },
  ],
  divergencias: [{ estado: "revisao", quantidade: 1 }],
  antes: null,
  leituras: 12,
};
export function Admin({ sessao: s }: { sessao?: SessaoWeb }) {
  const [produto, escolher] = useState(s?.produtos[0].id ?? demo.produto);
  const [painel, atualizar] = useState<Painel | undefined>(
    s ? undefined : demo,
  );
  const [oferta, editar] = useState<Oferta>(),
    [previa, mostrar] = useState<Oferta>();
  const [erro, falha] = useState(""),
    [aviso, informar] = useState(""),
    [motivo, explicar] = useState(""),
    [ocupado, aguardar] = useState(false),
    [busca, filtrar] = useState("");
  const ambiente = s?.ambiente ?? "teste";
  const pagina = async (antes?: number) => {
    if (!s) return;
    const r = await privado<Painel>(
      s,
      produto,
      "admin",
      "painel" + (antes ? "?antes=" + antes : ""),
    );
    if (r.produto !== produto || ambiente !== r.ambiente)
      throw Error("Ambiente divergente.");
    atualizar(r);
  };
  async function executar(fn: () => Promise<void>) {
    aguardar(true);
    falha("");
    informar("");
    try {
      await fn();
    } catch (e) {
      falha(e instanceof Error ? e.message : "Consulta indisponível.");
    } finally {
      aguardar(false);
    }
  }
  useEffect(() => {
    if (s) {
      atualizar(undefined);
      editar(undefined);
      mostrar(undefined);
      void executar(pagina);
    }
  }, [produto]);
  async function simular() {
    if (!oferta) return;
    mostrar(
      s
        ? await privado<Oferta>(s, produto, "admin", "simular", { oferta })
        : oferta,
    );
  }
  async function aplicar(acao: string, o: Oferta) {
    if (
      !painel ||
      !confirm(
        "Confirmar " +
          acao +
          " de " +
          o.oferta +
          " em " +
          produto +
          " (" +
          ambiente +
          ")?",
      )
    )
      return;
    await executar(async () => {
      if (s) {
        await privado(s, produto, "admin", acao, {
          oferta: o,
          ambiente,
          confirmar: true,
          motivo,
        });
        await pagina();
      } else {
        const agora = new Date().toISOString();
        const ofertas = painel.ofertas.map((x) => {
          const v = JSON.parse(x.dados) as Oferta;
          if (v.plano !== o.plano || v.oferta !== o.oferta) return x;
          if (acao === "publicar" && v.versaoOferta === o.versaoOferta)
            return { ...x, inicio: agora };
          if (
            (acao === "publicar" && x.inicio) ||
            (acao === "retirar" && v.versaoOferta === o.versaoOferta)
          )
            return { ...x, retirada: agora };
          return x;
        });
        if (acao === "rascunho")
          ofertas.push({
            dados: JSON.stringify(o),
            inicio: null,
            retirada: null,
          });
        atualizar({
          ...painel,
          ofertas,
          auditoria: [{ acao, motivo, instante: agora }, ...painel.auditoria],
        });
      }
      informar("Ação registrada em " + produto + " · " + ambiente + ".");
      editar(undefined);
      mostrar(undefined);
    });
  }
  const pode =
    painel?.papel === "admin" && !ocupado && motivo.trim().length >= 5;
  return (
    <>
      <p class="rotulo">
        Operação · {ambiente} / {produto}
      </p>
      <h1>Ofertas e atividade</h1>
      <Mensagem ocupado={ocupado} erro={erro} />
      <p role="status">{aviso}</p>
      {s && (
        <label>
          Produto
          <select
            disabled={ocupado}
            value={produto}
            onChange={(e) => escolher(e.currentTarget.value)}
          >
            {s.produtos.map((p) => (
              <option value={p.id}>{p.nome}</option>
            ))}
          </select>
        </label>
      )}
      {painel && (
        <div class={css.dupla}>
          <section>
            <div class="linha">
              <h2>Catálogo</h2>
              <button onClick={() => void executar(pagina)} disabled={ocupado}>
                Atualizar
              </button>
            </div>
            <label>
              Pesquisar plano ou oferta
              <input
                type="search"
                value={busca}
                onInput={(e) => filtrar(e.currentTarget.value)}
              />
            </label>
            {painel.papel === "admin" && (
              <label>
                Justificativa para alterações · mínimo de 5 caracteres
                <input
                  maxLength={120}
                  value={motivo}
                  onInput={(e) => explicar(e.currentTarget.value)}
                />
              </label>
            )}
            {painel.ofertas.map((x) => {
              const o = JSON.parse(x.dados) as Oferta;
              if (!(o.plano + " " + o.oferta).includes(busca.toLowerCase()))
                return null;
              return (
                <div class={css.lista}>
                  <div>
                    <h3>
                      {o.plano} / {o.oferta} · v{o.versaoOferta}
                    </h3>
                    <p>
                      {dinheiro(o.valorMenor, o.casas, o.moeda)} ·{" "}
                      {x.retirada
                        ? "Retirada"
                        : x.inicio
                          ? "Publicada"
                          : "Rascunho"}
                    </p>
                  </div>
                  {!x.retirada && painel.papel === "admin" && (
                    <>
                      <button
                        disabled={ocupado}
                        onClick={() => {
                          editar({ ...o, versaoOferta: o.versaoOferta + 1 });
                          mostrar(undefined);
                        }}
                      >
                        Nova versão
                      </button>
                      <button
                        disabled={!pode}
                        onClick={() =>
                          void aplicar(x.inicio ? "retirar" : "publicar", o)
                        }
                      >
                        {x.inicio ? "Retirar" : "Publicar"}
                      </button>
                    </>
                  )}
                </div>
              );
            })}
            {!painel.ofertas.length && (
              <p>Sem ofertas cadastradas para este produto.</p>
            )}
            {oferta && (
              <form
                onSubmit={(ev) => {
                  ev.preventDefault();
                  void executar(simular);
                }}
              >
                <h3>
                  Versão {oferta.versaoOferta} · {produto}
                </h3>
                <label>
                  Valor em unidades menores · {oferta.moeda}
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={oferta.valorMenor}
                    onInput={(e) => {
                      editar({
                        ...oferta,
                        valorMenor: e.currentTarget.valueAsNumber,
                      });
                      mostrar(undefined);
                    }}
                  />
                </label>
                <button disabled={ocupado}>Simular oferta</button>
                {previa && (
                  <div>
                    <p>
                      {dinheiro(previa.valorMenor, previa.casas, previa.moeda)}{" "}
                      · {previa.meios.join(", ") || "Sem meio elegível"}
                    </p>
                    <button
                      type="button"
                      class="botao"
                      disabled={!pode || !previa.elegivel}
                      onClick={() => void aplicar("rascunho", oferta)}
                    >
                      Salvar rascunho
                    </button>
                  </div>
                )}
              </form>
            )}
          </section>
          <aside class={css.resumo}>
            <span class="rotulo">Conciliação</span>
            <h2>Fila de revisão</h2>
            {painel.divergencias.map((x) => (
              <p>
                {x.quantidade} ·{" "}
                {x.estado === "revisao"
                  ? "Revisão necessária"
                  : "Em processamento"}
              </p>
            ))}
            {!painel.divergencias.length && <p>Nenhum evento pendente.</p>}
            <p>{painel.leituras} linhas lidas nesta consulta</p>
            <h3>Trilha de auditoria</h3>
            {painel.auditoria.map((x) => (
              <div class={css.lista}>
                <div>
                  <strong>{x.acao}</strong>
                  <p>{x.motivo}</p>
                  <small>
                    {new Date(x.instante).toLocaleDateString("pt-BR")}
                  </small>
                </div>
              </div>
            ))}
            {painel.antes && (
              <button
                onClick={() => void executar(() => pagina(painel.antes!))}
              >
                Anteriores
              </button>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
