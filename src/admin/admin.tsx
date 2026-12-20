/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { useEffect, useState } from "preact/hooks";
import { css, dinheiro, Mensagem, Referencia } from "../ui/componentes";
import { centavosBRL } from "../dominio/cambio";
import type { Oferta } from "../sdk/tipos";
import { privado, type SessaoWeb } from "../ui/sessao";
/** Dados restritos ao produto, ambiente e papel devolvidos pela consulta administrativa. */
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
/** Separa a demonstração do painel autenticado. Mudanças exigem confirmação e motivo. */
export function Admin({ sessao: s }: { sessao?: SessaoWeb }) {
  const [produto, escolher] = useState(s?.produtos[0].id ?? demo.produto);
  const [baseUSD, definirBase] = useState<number | undefined>();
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
  /** Lê o painel e recusa a troca de produto ou ambiente na resposta. */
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
  /** Sinaliza trabalho e descarta mensagens da operação anterior. */
  async function executar(fn: () => Promise<void>) {
    if (ocupado) return;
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
      explicar("");
      filtrar("");
      void executar(pagina);
    }
  }, [produto]);
  /** Submete a oferta sem persistir alterações no catálogo. */
  async function simular() {
    if (!oferta) return;
    mostrar(undefined);
    if (!s && baseUSD !== undefined) {
      // Exemplo histórico rotulado e restrito à demonstração. Nunca é fonte para o modo integrado.
      const venda = "5.65200";
      mostrar({
        ...oferta,
        valorMenor: centavosBRL(baseUSD, venda),
        referenciaUSD: {
          centavos: baseUSD,
          venda,
          dia: "2025-05-06",
          competencia: "2025-05-05",
          calendario: "exemplo",
          consultadaEm: "2025-05-06T12:00:00.000Z",
        },
      });
      return;
    }
    mostrar(
      s
        ? await privado<Oferta>(s, produto, "admin", "simular", {
            oferta,
            baseUSD,
          })
        : oferta,
    );
  }
  /** Recoloca até dez eventos já recebidos na fila. Nenhum crédito é autorizado por esta tela. */
  async function reconciliar() {
    if (
      !painel ||
      !pode ||
      !confirm(
        "Reagendar até 10 eventos de " +
          produto +
          " em " +
          ambiente +
          "? O gestor voltará a conferir cada evento antes de aplicar qualquer efeito.",
      )
    )
      return;
    await executar(async () => {
      let total = 0;
      if (s) {
        const resposta = await privado<{ reagendados: number }>(
          s,
          produto,
          "admin",
          "reconciliar",
          { ambiente, confirmar: true, motivo },
        );
        total = resposta.reagendados;
        await pagina();
      } else {
        total = 1;
        atualizar({
          ...painel,
          divergencias: [{ estado: "pendente", quantidade: 1 }],
          auditoria: [
            {
              acao: "Reagendamento",
              motivo,
              instante: new Date().toISOString(),
            },
            ...painel.auditoria,
          ],
        });
      }
      explicar("");
      informar(
        "Eventos reagendados em " +
          produto +
          " · " +
          total +
          ". Nenhuma cobrança foi criada.",
      );
    });
  }
  /** Confirma produto e ambiente antes de enviar uma intenção de manutenção de oferta. */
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
                Justificativa para alterações · mínimo de 5 caracteres. Omita
                nomes e credenciais.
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
                          definirBase(o.referenciaUSD?.centavos);
                          const { referenciaUSD: _referencia, ...fixa } = o;
                          editar({ ...fixa, versaoOferta: o.versaoOferta + 1 });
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
                {oferta.moeda === "BRL" &&
                  oferta.casas === 2 &&
                  oferta.renovacao !== "automatica" && (
                    <label>
                      Moeda de referência
                      <select
                        disabled={ocupado}
                        value={baseUSD === undefined ? "BRL" : "USD"}
                        onChange={(e) => {
                          definirBase(
                            e.currentTarget.value === "USD" ? 0 : undefined,
                          );
                          mostrar(undefined);
                        }}
                      >
                        <option value="BRL">BRL · Preço fixo em reais</option>
                        <option value="USD">
                          USD · Cobrar em reais pela PTAX
                        </option>
                      </select>
                    </label>
                  )}
                <label>
                  {baseUSD === undefined
                    ? "Valor em unidades menores · " + oferta.moeda
                    : "Centavos de dólar · 200 equivale a US$ 2,00"}
                  <input
                    disabled={ocupado}
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={baseUSD ?? oferta.valorMenor}
                    onInput={(e) => {
                      if (baseUSD !== undefined)
                        definirBase(e.currentTarget.valueAsNumber);
                      else
                        editar({
                          ...oferta,
                          valorMenor: e.currentTarget.valueAsNumber,
                        });
                      mostrar(undefined);
                    }}
                  />
                </label>
                {!s && baseUSD !== undefined && (
                  <p>
                    Exemplo histórico de maio de 2025. Nenhuma cobrança será
                    feita.
                  </p>
                )}
                <button disabled={ocupado}>Simular oferta</button>
                {previa && (
                  <div>
                    <p>
                      {dinheiro(previa.valorMenor, previa.casas, previa.moeda)}{" "}
                      · {previa.meios.join(", ") || "Sem meio elegível"}
                    </p>
                    <Referencia oferta={previa} />
                    <button
                      type="button"
                      class="botao"
                      disabled={!pode || !previa.elegivel}
                      onClick={() => void aplicar("rascunho", previa)}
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
            {painel.papel === "admin" &&
              painel.divergencias.some(
                (x) => x.estado === "revisao" && x.quantidade > 0,
              ) && (
                <>
                  <p>
                    Informe o motivo para devolver até dez eventos à fila. O
                    gestor verificará os dados de cada um.
                  </p>
                  <button disabled={!pode} onClick={() => void reconciliar()}>
                    Reagendar verificação
                  </button>
                </>
              )}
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
                disabled={ocupado}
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
