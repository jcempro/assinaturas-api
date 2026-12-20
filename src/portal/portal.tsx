/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { useEffect, useState, useMemo } from "preact/hooks";
import {
  css,
  dinheiro,
  data,
  Mensagem,
  usarPagina,
  Referencia,
} from "../ui/componentes";
import { privado, type SessaoWeb } from "../ui/sessao";
import { criarCliente, type Oferta, type Modelos } from "../sdk";
const exemplos = [
  { id: "atelie", nome: "Ateliê", origensCheckout: [] },
  { id: "caderno", nome: "Caderno", origensCheckout: [] },
];
const exemplo: Oferta = {
  plano: "Completo",
  oferta: "Anual",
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
  condicoes:
    "Doze meses de acesso após a confirmação. Sem renovação automática.",
};
type Contrato = Modelos["Assinaturas"]["itens"][number];
type Historico = {
  direitos: {
    tipo: string;
    recurso: string;
    inicio: string;
    fim: string | null;
    referencia: string;
  }[];
  pedidos: { assunto: string; estado: string; id: string }[];
};
export function Portal({ sessao: s }: { sessao?: SessaoWeb }) {
  const produtos = s?.produtos ?? exemplos;
  const [produto, selecionar] = useState(produtos[0]);
  const [pagina, ir] = useState("inicio");
  const [ocupado, aguardar] = useState(false),
    [erro, falha] = useState("");
  const [cancelado, cancelar] = useState(false),
    [pago, pagar] = useState(false);
  const [lista, ofertas] = useState<Oferta[]>([]),
    [oferta, escolher] = useState<Oferta>();
  const [itens, contratos] = useState<Contrato[]>([]),
    [contrato, gerir] = useState<Contrato>();
  const [estado, direitos] = useState<Modelos["Direitos"]>();
  const [historico, guardar] = useState<Historico>();
  const [meio, forma] = useState<Oferta["meios"][number]>("pix");
  const [pedido, solicitar] = useState("copia"),
    [protocolo, registrar] = useState("");
  const [url, destino] = useState(""),
    [chave, intencao] = useState("");
  const cliente = useMemo(
    () =>
      s
        ? criarCliente({
            perfil: "portal",
            baseUrl: location.origin,
            produto: produto.id,
            obterToken: async () => s.token,
            origensCheckout: produto.origensCheckout,
          })
        : undefined,
    [produto, s],
  );
  useEffect(() => () => cliente?.encerrar(), [cliente]);
  usarPagina(pagina);
  function navegar(p: string) {
    falha("");
    ir(p);
  }
  async function executar(fn: () => Promise<void>) {
    if (ocupado) return;
    aguardar(true);
    falha("");
    try {
      await fn();
    } catch (e) {
      falha(e instanceof Error ? e.message : "A consulta não foi concluída.");
    } finally {
      aguardar(false);
    }
  }
  async function carregar() {
    if (!cliente) return;
    direitos(undefined);
    contratos([]);
    ofertas([]);
    const [d, a, p] = await Promise.all([
      cliente.consultarDireitos(),
      cliente.listarAssinaturas({ limite: 100 }),
      cliente.listarPlanos({ limite: 100 }),
    ]);
    if (d.tipo !== "sucesso" || a.tipo !== "sucesso" || p.tipo !== "sucesso")
      throw Error(
        "Direito não confirmado. Consulte novamente. Nenhuma compra será repetida.",
      );
    direitos(d.dados);
    contratos(a.dados.itens);
    ofertas(p.dados.ofertas.filter((o) => o.elegivel));
  }
  useEffect(() => {
    if (cliente) {
      direitos(undefined);
      contratos([]);
      ofertas([]);
      void executar(carregar);
    }
  }, [cliente]);
  const ativo = produto.id === "atelie" || pago;
  const vigente = produto.id === "atelie" ? "14 jan 2027" : "20 dez 2027";
  const preco = (o: Oferta) => dinheiro(o.valorMenor, o.casas, o.moeda);
  function abrir(x: typeof produto) {
    if (x.id !== produto.id) {
      direitos(undefined);
      contratos([]);
      ofertas([]);
      gerir(undefined);
      escolher(undefined);
    }
    selecionar(x);
    guardar(undefined);
    registrar("");
    destino("");
    navegar("produto");
    if (cliente && produto.id === x.id) void executar(carregar);
  }
  async function comprar() {
    if (cliente && oferta) {
      const r = await cliente.criarContratacao(
        {
          plano: oferta.plano,
          oferta: oferta.oferta,
          versaoOferta: oferta.versaoOferta,
          meio,
        },
        { chave },
      );
      if (r.tipo === "erro") {
        navegar("pendente");
        throw Error(
          "Resultado não confirmado. Consulte os contratos antes de tentar novamente.",
        );
      }
      if (r.tipo === "sucesso") destino(r.dados.checkout);
    }
    navegar("pendente");
  }
  async function encerrar() {
    if (cliente && contrato) {
      const r = await cliente.cancelarAssinatura(
        contrato.id,
        { confirmar: true },
        { chave },
      );
      if (r.tipo !== "sucesso") {
        navegar("pendente");
        return;
      }
    } else cancelar(true);
    navegar("encerrado");
  }
  async function consultar() {
    if (s)
      guardar(await privado<Historico>(s, produto.id, "conta", "historico"));
    navegar("conta");
  }
  async function pedir() {
    const r = s
      ? await privado<{ id: string }>(s, produto.id, "conta", pedido, {
          confirmar: true,
        })
      : { id: "EX-1042" };
    registrar(r.id);
    navegar("conta");
  }
  const voltar = (
    <button disabled={ocupado} onClick={() => navegar("produto")}>
      Voltar
    </button>
  );
  const padrao = (
    <button
      class="botao"
      disabled={ocupado}
      onClick={() =>
        void executar(async () => {
          await carregar();
          navegar("produto");
        })
      }
    >
      Atualizar acessos
    </button>
  );
  return (
    <>
      <div class="linha">
        <p class="rotulo">Portal do titular</p>
        {pagina !== "inicio" && (
          <button disabled={ocupado} onClick={() => navegar("inicio")}>
            Todos os produtos
          </button>
        )}
      </div>
      <h1>{pagina === "inicio" ? "Meus acessos" : produto.nome}</h1>
      <Mensagem ocupado={ocupado} erro={erro} />
      {pagina === "inicio" && (
        <div class={css.dupla}>
          <section>
            <p>
              Escolha um produto para consultar a vigência, os recibos e as
              opções de renovação.
            </p>
            {produtos.map((x, i) => (
              <div class={css.lista} key={x.id}>
                <span class="rotulo">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{x.nome}</h3>
                  {!s && (
                    <p>
                      {i === 0
                        ? cancelado
                          ? "Renovação encerrada"
                          : "Mensal · R$ 24,90"
                        : pago
                          ? "Anual · Ativo"
                          : "Acesso gratuito"}
                    </p>
                  )}
                </div>
                <button disabled={ocupado} onClick={() => abrir(x)}>
                  Gerenciar <span aria-hidden="true">→</span>
                </button>
              </div>
            ))}
          </section>
          <aside class={css.resumo}>
            <span class="rotulo">
              {s
                ? "Conta vinculada"
                : cancelado
                  ? "Acesso até"
                  : "Próxima renovação"}
            </span>
            <h2>{s ? produto.nome : "14 de janeiro"}</h2>
            <p>
              {s
                ? "Consulte os dados confirmados pelo gestor."
                : cancelado
                  ? "Ateliê · Sem nova cobrança"
                  : "Ateliê · R$ 24,90 no cartão"}
            </p>
            <button
              class="botao"
              onClick={() => abrir(produtos[0])}
              disabled={ocupado}
            >
              {s ? "Consultar produto" : "Revisar renovação"}
            </button>
          </aside>
        </div>
      )}
      {pagina === "produto" && (
        <div class={css.dupla}>
          <section>
            <h2>Acesso atual</h2>
            {!s ? (
              <div class={css.lista}>
                <div>
                  <strong>{ativo ? "Ativo" : "Gratuito"}</strong>
                  {ativo && <p>Assinatura · até {vigente}</p>}
                </div>
                {produto.id === "atelie" && !cancelado && (
                  <button
                    onClick={() => {
                      intencao(crypto.randomUUID());
                      ir("cancelar");
                    }}
                  >
                    Cancelar renovação
                  </button>
                )}
              </div>
            ) : (
              <>
                {estado?.recursos?.map((r) => (
                  <div class={css.lista}>
                    <div>
                      <h3>{r.recurso}</h3>
                      <strong>{r.estado}</strong>
                      {r.origens.map((o) => (
                        <p>
                          {o.tipo} ·{" "}
                          {o.fim ? "até " + data(o.fim) : "permanente"}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
                {itens.map((c) => (
                  <div class={css.lista}>
                    <div>
                      <h3>{c.plano}</h3>
                      <p>
                        {c.situacao} · Renovação {c.renovacao}
                      </p>
                      {c.proximaCobranca && (
                        <p>Próxima cobrança em {data(c.proximaCobranca)}</p>
                      )}
                    </div>
                    {c.acoes.includes("cancelar") && (
                      <button
                        onClick={() => {
                          gerir(c);
                          intencao(crypto.randomUUID());
                          ir("cancelar");
                        }}
                      >
                        Cancelar renovação
                      </button>
                    )}
                  </div>
                ))}
                {padrao}
              </>
            )}
            <div class="acoes">
              <button
                disabled={ocupado}
                onClick={() => void executar(consultar)}
              >
                Recibos e privacidade
              </button>
            </div>
          </section>
          <aside class={css.painel}>
            <span class="rotulo">Planos disponíveis</span>
            {(s ? lista : ativo ? [] : [exemplo])
              .filter((o) => o.valorMenor > 0 && o.meios.length)
              .map((o) => (
                <div>
                  <h3>
                    {o.plano} · {o.periodo}
                  </h3>
                  <p>
                    {preco(o)} · {o.condicoes}
                  </p>
                  <Referencia oferta={o} />
                  <button
                    class="botao"
                    onClick={() => {
                      escolher(o);
                      forma(o.meios[0]);
                      intencao(crypto.randomUUID());
                      ir("revisar");
                    }}
                  >
                    Revisar oferta
                  </button>
                </div>
              ))}
            {((!s && ativo) || (s && !lista.length)) && (
              <p>Nenhuma outra oferta disponível agora.</p>
            )}
          </aside>
        </div>
      )}
      {pagina === "revisar" && oferta && (
        <section class={css.painel}>
          <h2>
            {preco(oferta)} · {oferta.periodo}
          </h2>
          <Referencia oferta={oferta} />
          <p>
            {oferta.condicoes} Renovação {oferta.renovacao}.
          </p>
          <label>
            Forma de pagamento
            <select
              onChange={(e) => forma(e.currentTarget.value as typeof meio)}
            >
              {oferta.meios.map((m) => (
                <option value={m}>{m}</option>
              ))}
            </select>
          </label>
          <div class="acoes">
            <button
              class="botao"
              disabled={ocupado}
              onClick={() => void executar(comprar)}
            >
              Aceitar e continuar
            </button>
            {voltar}
          </div>
        </section>
      )}
      {pagina === "pendente" && (
        <section class={css.painel}>
          <h2>Aguardando confirmação</h2>
          <p>
            O acesso atual está preservado. Consulte a situação antes de iniciar
            outro pedido.
          </p>
          <div class="acoes">
            {url && (
              <a class="botao" href={url} target="_blank" rel="noreferrer">
                Abrir pagamento
              </a>
            )}
            {s ? (
              padrao
            ) : (
              <button
                class="botao"
                onClick={() => {
                  pagar(true);
                  ir("produto");
                }}
              >
                Simular pagamento confirmado
              </button>
            )}
          </div>
        </section>
      )}
      {pagina === "cancelar" && (
        <section class={css.painel}>
          <h2>Encerrar a renovação?</h2>
          <p>
            O período pago continua até{" "}
            {contrato?.fim ? data(contrato.fim) : vigente}. Não haverá renovação
            no próximo ciclo.
          </p>
          <div class="acoes">
            <button
              class="botao"
              onClick={() => ir("produto")}
              disabled={ocupado}
            >
              Manter renovação
            </button>
            <button disabled={ocupado} onClick={() => void executar(encerrar)}>
              Confirmar cancelamento
            </button>
          </div>
        </section>
      )}
      {pagina === "encerrado" && (
        <section>
          <h2>Renovação encerrada</h2>
          <p role="status">
            O acesso continua até o fim do período confirmado.
          </p>
          {padrao}
        </section>
      )}
      {pagina === "conta" && (
        <section>
          <h2>Recibos e privacidade</h2>
          {s ? (
            historico?.direitos.map((x) => (
              <p>
                {x.recurso} · {x.tipo} · {data(x.inicio)} · {x.referencia}
              </p>
            ))
          ) : (
            <p>
              {ativo
                ? "Recibo de exemplo · " + produto.nome + " · " + vigente
                : "Ainda não há recibos."}
            </p>
          )}
          {historico?.pedidos.map((x) => (
            <p>
              {x.assunto} · {x.estado} · {x.id}
            </p>
          ))}
          {protocolo && <p role="status">Solicitação recebida · {protocolo}</p>}
          <label>
            Atendimento
            <select
              value={pedido}
              onChange={(e) => solicitar(e.currentTarget.value)}
            >
              <option value="copia">Cópia dos dados</option>
              <option value="exclusao">Exclusão dos dados</option>
              <option value="desvinculacao">Desvincular conta</option>
              <option value="recuperacao">Recuperar conta</option>
            </select>
          </label>
          <p>
            O pedido será analisado. As assinaturas continuam vigentes até o
            cancelamento separado.
          </p>
          <div class="acoes">
            <button
              class="botao"
              disabled={ocupado}
              onClick={() => void executar(pedir)}
            >
              Confirmar solicitação
            </button>
            {voltar}
          </div>
        </section>
      )}
    </>
  );
}
