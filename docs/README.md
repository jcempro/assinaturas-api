<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · autoria e licença do produto não declaradas -->
<!-- Redação assistida por IA · FT-001 · revisão humana pendente -->
# Guia do gestor

O gestor reúne assinaturas de produtos diferentes. **Pagamento** é o registro de que um valor foi recebido. **Direito** é a permissão de usar um recurso em certo período. Às vezes o direito vem de um bônus e não envolve dinheiro.

Os exemplos usam dados inventados e não realizam transações. Só a leitura de uma oferta de teste está disponível na homologação online. O fluxo de pagamento ilustrado abaixo descreve a integração prevista.

| Para entender | Começar por |
|---|---|
| O que está ativo e como cancelar | [Planos, recibos e benefícios](titular/assinaturas.md) |
| Como receber por Pix e cartão sem débito automático | [Mercado Pago em teste](operacao/mercadopago.md) |
| Quais empresas e ferramentas participam | [Mapa dos serviços e dos dados](integracao/terceiros.md) |
| Onde ficam os tokens e como revogar acesso | [Credenciais e incidentes](operacao/seguranca.md) |
| Como testar sem afetar clientes | [Ambientes e verificação](operacao/ambientes.md) |
| Como um preço em dólares vira uma cobrança em reais | [Preço, cotação e aceite](operacao/cambio.md) |
| Como um aplicativo pede uma decisão | [Integração HTTP e SDK](integracao/consumo.md) |
| Como evitar crédito duplicado e recuperar pendências | [Operação e conciliação](operacao/conciliacao.md) |
| Quais campos e respostas cada chamada admite | [OpenAPI v1](../contratos/http/v1/openapi.json) e [regras de leitura](../_RCF/consumo.md) |

## Quem faz o quê

```mermaid
flowchart LR
  A[Pessoa escolhe uma oferta] --> B[Provedor recebe o pagamento]
  B --> C[Gestor confere o evento]
  C --> D{Confirmação suficiente?}
  D -->|Sim| E[Registrar o direito uma vez]
  D -->|Ainda não| F[Reconciliar a pendência]
  F --> C
  E --> G[Aplicativo consulta e entrega o recurso]
```

A tela do provedor indica que o fluxo de pagamento terminou. O gestor ainda precisa confirmar valor, conta e período. Enquanto a confirmação não chega, o aplicativo preserva as opções já disponíveis e informa a pendência.

[Especificação completa](../RCF.md)
