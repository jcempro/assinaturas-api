<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · autoria e licença do produto não declaradas -->
# Compasso · estudo de experiência

Abrir [compasso.svg](compasso.svg) diretamente no navegador. A visualização embutida do GitHub restringe interações, por isso a versão local é a referência para os cliques. O logotipo reinicia a demonstração, com dados fictícios e sem chamadas de rede. Nenhuma ação autentica, compra ou cancela algo real.

[Direções de arte](direcoes.svg) · [Site, titular e documentação no desktop](desktop.svg) · [Mapa de telas](jornadas.svg) · [Pranchas no Figma](https://www.figma.com/design/MZ8v8cbdck56BxfGxr5NT0) · [Sistema visual](../../_RCF/experiencia.md)

## Escolha de identidade

A pergunta central de quem paga é quando termina o acesso e se haverá outra cobrança. Para a operação, importa saber qual origem justifica uma alteração. Para o integrador, interessa o que fazer quando falta confirmação. Como referência de categoria, o [portal de clientes da Stripe](https://docs.stripe.com/customer-management) reúne assinaturas e pagamentos. O desafio específico aqui é mostrar também origens independentes, períodos gratuitos e benefícios de vários produtos. O estudo compara o mesmo ciclo de Ateliê nas três direções. Trata-se de julgamento de design, sem pesquisa de preferência com titulares.

| Proposta | Identidade e diferenciação | Leitura, conforto e risco |
|---|---|---|
| Compasso | Arcos, ponto de renovação e serifas editoriais. O desenho se reconhece também em escala reduzida | Reserva a ênfase para a data. Aproveita o contraste entre ameixa e marfim nos dois temas. Reduzir a ilustração em tarefas densas |
| Vértice | Régua temporal, números amplos e verde luminoso | Boa leitura do dia em calendário. A prioridade visual do número compete com valor, ano e decisão de cancelamento |
| Orla | Faixas quentes e texto em tom cotidiano | Abordagem acolhedora. A ilustração toma espaço dos termos financeiros. Evitar a suposição de que a renovação é desejada |

**Recomendação de trabalho** — Compasso. O nome é provisório e não foi verificado para uso comercial. A composição admite produtos sem marca e beneficia a leitura de datas extensas. A ilustração é um motivo de ciclo, sem significado estatístico.

## Roteiro de avaliação

| Início | Caminho | Sinal a observar |
|---|---|---|
| Ver meus acessos | Gerenciar Ateliê → Histórico → Voltar → Cancelar renovação → Manter | Nenhum pedido ao desistir |
| Cancelar renovação | Confirmar → Simular falha → Tentar consultar | Protocolo AT-5038 preservado. Acesso pago mantido até o fim |
| Ver planos do Caderno | Revisar → Aceitar → Retornar → Atualizar | Básico mantido até o pagamento confirmado |
| Bônus disponível | Ver regras → Simular conclusão | Recibo independente, sem cobrança. A oficina pertence ao Caderno e não ao Livra.me |
| Conta e privacidade | Tema claro, vínculo com Arquivo ou cópia dos dados | Tema escuro demonstrativo, segunda prova de posse e pedido de dados distintos |
| Como integrar | Exemplo de resposta | Exemplo parcial indica produto, revisão e recurso |
| Operação | Revisar divergência → Trilha ou Simular oferta → Revisar → Confirmar | Duas entregas, um crédito. Nova oferta só em teste |

## Limites do estudo

O Figma contém seis quadros vetoriais em rascunho, com tipografia convertida em curvas. Os SVGs no repositório preservam texto. A navegação, entrada em 220 ms, mudança de opacidade em 160 ms e redução de movimento pertencem ao SVG autônomo. As telas representam estados fixos. O tema escuro é uma amostra. O redimensionamento da prancha não demonstra o reflow de um aplicativo. Persistência, formulários reais, API e certificação de acessibilidade dependem da FT-002.

## Revisão de composição e comportamento

| Região | Constatação | Ajuste e prova posterior |
|---|---|---|
| Cabeçalho móvel, telas de compra e bônus | Títulos longos encostavam no desenho | Limite de linha menor, título de 34 e símbolo reduzido na grade 390 × 844. Reinspeção na prancha |
| Conta → preferência | Centro da linha não reagia ao clique | Fundo acionável por toda a linha. Chrome chegou a escuro e retornou a acessos. Mesma verificação para bônus |
| Compra e cancelamento | Risco de confundir retorno com resultado | Estados de análise sem novo débito. Caminhos de falha e recuperação percorridos no Chrome |
| Claro e escuro | Medição dos pares sobre o fundo base | Contraste de ação 12,23:1 e 15,43:1, secundário 5,43:1 e 10,01:1. Não cobre toda a WCAG |
| Arquivo Figma | Cota do conector e transferências grandes interrompidas | Importação por grupos menores e conferência visual das seis camadas superiores no editor |

Inspeção estrutural dos quatro documentos XML e do grafo da prévia confirmou 30 estados alcançáveis, 84 pares únicos de origem e destino e retorno à abertura. Revisão visual humana independente e matriz completa permanecem abertas.
