<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · autoria e licença do produto não declaradas -->
<!-- Redação assistida por IA · FT-001 · revisão humana pendente -->
# Gestor de assinaturas e benefícios

**Qual acesso está confirmado, por qual motivo e até quando?** Essa é a pergunta que o gestor responde para cada produto. Uma pessoa pode manter um plano pago, usar um segundo aplicativo de graça e ganhar acesso temporário a um recurso. Cada aplicativo conserva os próprios dados.

**Em desenvolvimento.** O SDK TypeScript, a API e as interfaces têm ensaios locais. A homologação online expõe apenas a consulta de uma oferta gratuita fictícia com Worker e D1 isolados. Identidade real, cobrança, comprovação externa e distribuição em registro permanecem desligadas.

## Por onde começar

- [Pagamento por período](docs/operacao/mercadopago.md) explica o Checkout Pro em teste, o isolamento do recebedor e a renovação manual.

- [Quem recebe o quê?](docs/integracao/terceiros.md) acompanha cada serviço, os dados recebidos e os limites de acesso.
- [Onde ficam as credenciais?](docs/operacao/seguranca.md) explica as chaves, a sessão do operador e a resposta a incidentes.
- [Preparar e verificar](docs/operacao/ambientes.md) mostra como executar os testes e distinguir a demonstração local da amostra online.

Com Node.js 24, execute `npm ci --ignore-scripts`, `npm run build`, `npm test` e `npm run test:lib`. Use `npm run dev-live` para explorar o site. A versão do manifesto identifica o desenvolvimento.

## Explorar

- [Documentação por tarefa](docs/README.md) para entender cobranças, acessar exemplos e planejar uma integração.
- [Demonstração navegável](constructor/prototipo/compasso.svg) para abrir como arquivo local no navegador. A prévia embutida do GitHub não executa a navegação.
- [Roteiro, direções e telas](constructor/prototipo/README.md) e [pranchas no Figma](https://www.figma.com/design/MZ8v8cbdck56BxfGxr5NT0), sujeitas à permissão do rascunho.
- [RCF](RCF.md), [OpenAPI v1](contratos/http/v1/openapi.json) e [mapa de arquitetura](_RCF/arquitetura.md).
- [Auditoria](constructor/auditoria.md), [plano de implementação](constructor/plano.md) e [frentes em andamento](handoff.md).

## O que a demonstração mostra

Um plano mensal do Ateliê continua válido depois do pedido de cancelamento. O Caderno só libera a oferta anual após a confirmação do Pix. Na área de teste, duas notificações sobre a mesma cobrança produzem um único crédito. São exemplos fictícios. Compasso é uma proposta de identidade.

## Autoria

O histórico inicial registra JeanCarloEM. A titularidade e os contatos de publicação do produto aguardam confirmação.

## Repositório

[jcempro/assinaturas-api](https://github.com/jcempro/assinaturas-api)

## Licença

Licença do gestor não definida. Componentes de terceiros mantêm as respectivas licenças. A licença da governança não determina a do produto.
