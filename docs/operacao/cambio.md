<!-- assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente -->
# Quanto vou pagar em reais?

[Guia](../README.md) / Operação / Preço e câmbio

**O preço padrão é em reais.** Uma oferta de R$ 19,90 continua a custar R$ 19,90 sem consultar câmbio. Se o produto definir uma base em dólares, o gestor calcula o total em reais antes do aceite. O cliente vê a oferta e confirma o valor. Uma mudança de câmbio não altera a vigência adquirida.

## Exemplo do Livra.me

Com o fechamento de venda de **5 de maio de 2025**, cada dólar correspondia a R$ 5,65200. O exemplo se refere à oferta do dia seguinte. Não representa a cotação de hoje. [Boletins históricos do Banco Central](https://dadosabertos.bcb.gov.br/dataset/taxas-de-cambio-todos-os-boletins-diarios).

| Período | Base independente | Resultado antes do arredondamento | Total a aceitar |
|---|---|---|---|
| Mensal | US$ 2,00 | R$ 11,30400 | **R$ 11,30** |
| Anual | US$ 12,00 | R$ 67,82400 | **R$ 67,82** |

O cálculo usa todas as casas da taxa e arredonda apenas o total para centavos. Se o resultado estiver exatamente entre dois centavos, fica o centavo par. Assim, R$ 11,305 vira R$ 11,30 e R$ 11,315 vira R$ 11,32. O valor anual tem base própria. Multiplicar doze vezes a mensalidade daria outro preço.

A equivalência é a do preço bruto na taxa exibida, com o arredondamento indicado. Não há garantia de câmbio em tempo real, recomposição de tarifas, impostos ou recebimento líquido em dólar. A indisponibilidade da conversão impede novo aceite indexado. Uma contratação já aceita conserva a versão e o total em reais.

## Como reproduzir na demonstração

Abra `/admin/`, escolha **Nova versão**, selecione **USD · Cobrar em reais pela PTAX**, informe `200` e pressione **Simular oferta**. A prévia exibe R$ 11,30, data e taxa históricas. O exemplo é local, sem consulta externa ou cobrança. Para o valor anual, repita com `1200`. A demonstração ilustra a aritmética, sem alterar o período cadastrado.

## Como operar no ambiente integrado

1. O responsável pelo produto aprova datas em `ptax` na política do servidor. `dia` é a data civil de aceite em `America/Sao_Paulo`. `competencia` é a última data de publicação PTAX estritamente anterior. `calendario` identifica a versão validada do calendário. Ausência de resposta não determina feriado. A operação precisa homologar esse calendário, inclusive suspensões. O código não descobre sozinho qual foi o último dia de publicação.
2. Em `admin/simular`, enviar a oferta com `baseUSD` inteiro em centavos de dólar. Sem essa opção, editar o preço fixo. Apenas a administração pode solicitar a conversão. Renovação automática indexada fica indisponível até existir política de novo aceite. Para duas bases comerciais, usar duas ofertas.
3. O Worker consulta `CotacaoMoedaPeriodo` por HTTPS com início igual ao fim, limite de 64 KiB e prazo de 4,5 segundos. O rascunho exige nova consulta com a mesma taxa. Falha exige nova simulação. Nenhum dado de cliente é enviado. [Fluxo e limites do BCB](../integracao/terceiros.md).
4. O servidor salva a versão com `referenciaUSD`, contendo `centavos`, `venda` decimal em texto, `dia`, `competencia`, `calendario` e `consultadaEm` em UTC. `moeda` é BRL, `casas` é 2 e `valorMenor` é o total em centavos de real. O portal mostra o valor final e a base antes da confirmação.
5. O titular envia apenas plano, oferta, versão e meio. O servidor confere elegibilidade, validade, preço e tarifas. Não repassa a referência cambial ao processador financeiro. Um evento posterior deve corresponder à moeda e ao valor da versão contratada. Em caso de dúvida, [conciliar](conciliacao.md).
6. A cada novo dia, preparar e publicar outra versão com o calendário atualizado. A anterior perde elegibilidade à meia-noite de São Paulo. Não trocar a taxa de uma versão já aceita. Uma recusa por preço vencido exige atualizar as ofertas e solicitar novo aceite.

## Compatibilidade

Leitores v1 continuam recebendo o preço final em reais nos mesmos campos. A referência adicional é opcional para ofertas fixas. Integradores que precisam apresentar a base devem atualizar o leitor antes de habilitar ofertas indexadas. Não usar o campo adicional para recalcular o valor enviado na compra. O catálogo de homologação pública continua exclusivamente gratuito.
