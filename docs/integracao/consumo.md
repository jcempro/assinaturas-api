<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · autoria e licença do produto não declaradas -->
<!-- Redação assistida por IA · FT-001 · revisão humana pendente -->
# Integração com um aplicativo

[Guia](../README.md) / Integração / HTTP v1

O aplicativo faz a consulta pelo titular com sessão válida. O servidor decide o produto autorizado. Enviar preço, identificador de outro titular ou um campo local chamado “pago” não substitui essa verificação.

## Primeira consulta

Exemplo sem credencial utilizável para o serviço completo em desenvolvimento. O domínio reservado ilustra a URL. A [amostra de homologação](../operacao/ambientes.md) não aceita tokens. Consulte [quem recebe os dados](terceiros.md) e [como proteger a sessão](../operacao/seguranca.md).

```http
GET /v1/produtos/livrame/direitos HTTP/1.1
Host: gestor.example
Authorization: Bearer <token-de-identidade-da-sessao>
X-Request-Id: 8b8f2530-14a7-4b86-84cb-743be32370ac
Accept: application/json
```

A [resposta completa em L3–L4](../../RCF.md#8-perfil-inicial-do-livrame) ilustra uma assinatura anual e um bônus ausente. A revisão 7 serve para ordenar alterações. A decisão foi verificada às 16h UTC e vale, no máximo, até 16h01. Mesmo com um ano contratado, às 16h01 a prova perdeu a atualidade. Uma nova resolução paga requer nova consulta online.

| Entrada | Origem e valor | Consequência |
|---|---|---|
| baseUrl | origem HTTPS aprovada por ambiente, obrigatória | rejeitar outra origem antes de obter o token |
| produto | ID de catálogo, obrigatório | seleciona o contexto. Conferir coincidência na resposta |
| obterToken | função assíncrona da sessão corrente | erro de autenticação interrompe operação privada |
| perfil | aplicativo por padrão ou portal | envia X-Contexto. Usar portal para listar assinaturas, contratar e cancelar. O servidor verifica a identidade própria do portal |
| origensCheckout | lista de origens HTTPS homologadas, vazia por padrão | sem uma origem confiável o SDK recusa a URL de pagamento |
| prazoMs | inteiro de 1 a 10000, padrão 10000 | orçamento total, incluindo eventual repetição |
| sinal | cancelamento opcional da chamada | ignorar entrega tardia. Encerrar o cliente na troca de conta |
| Idempotency-Key | UUID novo por intenção de escrita | conservar quando o resultado se perde. Trocar X-Request-Id em cada tentativa |
| limite e cursor | 20 por padrão, máximo 100, cursor opaco | continuar até faltar proximoCursor. Em conflito de revisão, reiniciar a lista |

## Como ler o resultado

```mermaid
sequenceDiagram
  participant A as Aplicativo
  participant S as SDK
  participant W as Worker
  participant D as D1
  A->>S: Consultar recurso da sessão
  S->>W: GET direitos com token e correlação
  W->>W: Conferir identidade, escopo e vínculo
  W->>D: Ler origens do titular e produto
  D-->>W: Coberturas e revisão
  W-->>S: Estado calculado no instante da leitura
  S->>S: Validar estrutura, contexto e validade
  S-->>A: Decisão ou motivo de indisponibilidade
```

A união do SDK separa sucesso, pendência e erro. Um sucesso de transporte não indica que o recurso está ativo. Em estado futuro, aguardar o início e consultar de novo. Em expirado, revogado ou ausente, mostrar as opções elegíveis. Em nao_confirmado, permitir tentar novamente ou escolher o gratuito sem débito silencioso.

## Exemplo de contratação

Para uma oferta fictícia do Caderno, a chamada autenticada ao caminho `/v1/produtos/caderno/contratacoes` usa POST e as duas chaves descritas acima. O servidor resolve o valor a partir da oferta aceita.

```json
{"plano":"completo","oferta":"anual","versaoOferta":3,"meio":"pix"}
```

Com 201, conferir a URL e o prazo do checkout. Com 202, conservar a operação e consultar assinaturas. Em 409, comparar oferta e intenção antes de nova ação. Não repetir POST automaticamente. Um GET com 429 ou 503 só admite nova tentativa dentro do prazo e sob HTTP5.

## Como distinguir as chaves

Uma contratação pode gerar duas notificações, de confirmação e de liquidação. O cliente conserva a mesma `Idempotency-Key` para a intenção original. O provedor identifica cada evento. O gestor registra as duas entregas e aplica um único crédito à mesma cobrança, recurso e período. Se a confirmação chegar de novo, seu identificador permite reconhecer a entrega repetida. Após perda da resposta, consultar o estado antes de tentar criar outra cobrança.

Em `POST /desafios`, o campo `codigo` faz parte da publicação a comprovar. Já o cabeçalho `Idempotency-Key` identifica a intenção de criar o desafio. Gerar valores independentes. Um UUID sequencial não atende a HTTP4. O comprimento do texto enviado em `codigo` tampouco comprova os 128 bits imprevisíveis exigidos por L2.

## Migração

O leitor de Livra.me aceita a resposta inicial com assinatura e bônus sem a lista de recursos. A compatibilidade é restrita a esse perfil. Outros produtos exigem a lista. Ao receber valores contraditórios, versão desconhecida ou corpo incompleto, encerrar a decisão sem conceder acesso. Antes de alterar o leitor, testar os dois formatos e o caso de divergência.

| Corpo recebido ou produzido | Leitor v1 (`Direitos`) | Saída atual (`DireitosAtuais`) |
|---|---|---|
| Exemplo completo de L3 | Aceitar a estrutura | Aceitar a estrutura |
| Mesmo exemplo sem `recursos` | Derivar apenas `calculos` | Recusar antes do envio |
| Outro produto sem `recursos` | Recusar | Recusar |
| Livra.me sem `bonus`, mesmo com `recursos` | Recusar | Recusar |

Depois da validação estrutural, conferir os dados entre si e com a sessão. Por exemplo, uma assinatura ativa para cálculos com `recursos: []` passa na verificação de tipos. HTTP6 exige bloquear essa inconsistência. Uma prova que atinge `validoAte` durante a operação também precisa de nova consulta antes da entrega paga.

[Contrato das sete operações](../../contratos/http/v1/openapi.json) · [Transporte e SDK](../../_RCF/consumo.md) · [Arquivos e leitores](../../_RCF/arquitetura.md)
