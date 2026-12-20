<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · autoria e licença do produto não declaradas -->
<!-- Redação assistida por IA · FT-001 · revisão humana pendente -->
# Auditoria do produto · 20 de dezembro de 2026

## Evidência e consequência

O inventário de 20c581d continha 191 arquivos rastreados, com RCF, instalação da Norma, bootstrap e metadados. Nenhum Worker, banco migrado, SDK, aplicação, testes de produto ou site. Ausência no Git não prova inexistência de serviço externo. Não se acessaram contas de pagamento, titulares ou ambientes produtivos.

| Constatação na base | Risco ou contraexemplo | Decisão e destino |
|---|---|---|
| RCF dizia “futuro repositório”, G1 enumerava artefatos ainda ausentes | Confundir proposta com produto entregue | Entrada do [RCF](../RCF.md) e README distinguem estágio e obrigação. FT-011 preservada como origem do texto |
| Raiz identifica agents-governance 0.1.21, upstream Axiotrel, seleção de arquivos da Norma e scripts de ciclo de vida | Distribuir o pacote errado, inclusive estado em .ia.rules | DIST1–2 exigem segregação e bloqueio prévio. Correção material do manifesto na FT-002 antes de instalar ou publicar |
| D3 tratava SDK como opcional | Integradores implementariam validações divergentes | SDK obrigatório na integração web. [Contrato de consumo](../_RCF/consumo.md) e sete operações em OpenAPI |
| L3 exemplificava dois estados, A1 exigia resposta por recurso | Leitor genérico não reconheceria calculos | HTTP6 conserva forma inicial no perfil e exige projeção atual com recursos |
| Ordem por revisão sem critério de empate | A passagem do tempo expira prova sem nova escrita | HTTP7 distingue relógio e revisão, exige novo teste no instante de uso |
| Cancelamento, indisponibilidade e conflito tratados só em prosa | Repetir uma compra depois de perder a resposta | HTTP4–5 separam correlação e intenção. Falha exige reconciliação |
| E2 exigia atomicidade sem mecanismo de concorrência | Duas entregas distintas para uma mesma cobrança | AR6–8 separam persistência, efeito e revisão na unidade transacional do D1 |
| Janela de 240 horas sem duração configurada do benefício | Interpretar bloqueio entre resgates como duração do bônus | HTTP8 remete a B1 e exige configuração explícita. Não habilitar campanha |
| Ausência de formatos legados e de leitores | Inventar compatibilidade com arquivos desconhecidos | AR4–5 fixam evolução, recusa e ensaios por versão. Nenhum arquivo anterior alegado |
| U4 propõe claro inicial e a regra web geral tem fallback escuro | Oscilação no primeiro acesso | Prevalece a condição de produto prevista na própria regra de tema. UX2 detalha escolha válida e falha de armazenamento |
| Site, documentação, SDK e publicação partilhavam intenção sem alvo verificável | Criar tag ao publicar conteúdo ou expor operação interna | DIST4–5, WEB1–3 e [plano](plano.md) separam artefatos, publicação e produção |

## Bibliotecas e manutenção

Consulta a metadados do registro oficial npm em 20/12/2026. Cada link fixa a versão observada. Faixas são declarações dos pacotes, não resultados de instalação. Não houve alteração de dependências. A coluna de decisão orienta o ensaio, sem aprovar release, segurança ou custo.

| Candidato | Evidência | Decisão de avaliação |
|---|---|---|
| [Preact 11.3.0](https://registry.npmjs.org/preact/11.3.0) e [preset 2.10.6](https://registry.npmjs.org/@preact%2fpreset-vite/2.10.6) | MIT, Preact publicado em 05/12/2026. Preset inclui Vite 8 na faixa declarada | Ensaiar TSX estrito, teclado, atualização de estado e peso por rota. HTML nativo para conteúdo estático |
| [Vite 8.4.4](https://registry.npmjs.org/vite/8.4.4) e [Sass 2.2.0](https://registry.npmjs.org/sass/2.2.0) | MIT. Peer de Sass ^1.70.0 no Vite | Ensaiar [Sass 1.109.0](https://registry.npmjs.org/sass/1.109.0) de 08/12/2026. Reavaliar 2.x após suporte. Separar [checagem de tipos](https://vite.dev/guide/features) |
| [TypeScript 7.1.2](https://registry.npmjs.org/typescript/7.1.2), [openapi-typescript 7.13.0](https://registry.npmjs.org/openapi-typescript/7.13.0), [TypeDoc 0.28.20](https://registry.npmjs.org/typedoc/0.28.20) | Apache-2.0, MIT, Apache-2.0. Gerador declara ^5.x e TypeDoc lista até 6.0.x | Isolar geração com [5.9.3](https://registry.npmjs.org/typescript/5.9.3) se a revisão de suporte permitir. Compilar as declarações em 7 separadamente. Não silenciar peers incompatíveis |
| [Ajv 8.20.0](https://registry.npmjs.org/ajv/8.20.0) | MIT. [Geração antecipada](https://ajv.js.org/guide/managing-schemas.html) | Comparar validadores gerados com validação dinâmica. Verificar formatos, condicionais, bundle, CSP e comportamento no Worker |
| [jose 6.3.1](https://registry.npmjs.org/jose/6.3.1) | MIT, publicação de 08/12/2026 | Alternativa condicionada ao SDK oficial e à compatibilidade de runtime. Validação de assinatura não verifica revogação |
| [Wrangler 4.176.0](https://registry.npmjs.org/wrangler/4.176.0) | MIT ou Apache-2.0, Node ≥22.19 | Ferramenta de desenvolvimento para ensaio de bindings e migrações. Não entra no SDK |
| [Vitest 5.1.2](https://registry.npmjs.org/vitest/5.1.2) e [Playwright 1.66.1](https://registry.npmjs.org/@playwright%2ftest/1.66.1) | MIT e Apache-2.0. Vitest declara Vite 8 e Node 24 | Ensaiar decisões puras com relógio controlado e jornadas reais em navegadores. Acrescentar revisão manual assistiva |
| [VitePress 1.6.4](https://registry.npmjs.org/vitepress/1.6.4) | MIT, publicado em agosto de 2025, depende de Vite ^5.4.14 | Não misturar com o build do aplicativo. Priorizar seleção e histórico do portal oficial. Avaliar gerador externo isolado somente para lacuna comprovada |

A escolha do [OpenAPI 3.1.2](https://spec.openapis.org/oas/v3.1.2.html) preserva a família [suportada pelo gerador](https://openapi-ts.dev/introduction) e o dialeto 2020-12. Não pressupõe que toda ferramenta implemente as condicionais. Preferir Intl para apresentação de moeda e data, sem calcular mensalidades com milissegundos. Validar biblioteca de calendário por fuso e fim de mês antes de adotá-la. Preferir controles HTML e SVG locais a bibliotecas de UI quando a interação nativa for suficiente. SDK de pagamento depende de escolha comercial, verificação de webhook e runtime testados.

## Pendências reais

O Node observado no terminal foi 22.21.0. A governança distribuída identifica Node 24+ nos scripts transpilados. A execução pontual de validadores não comprova a matriz de build. Continuam sem homologação os provedores, canais sociais, políticas de retenção, tolerâncias de recuperação e cotas da conta. A versão do gestor, a licença, o nome do pacote, a hospedagem, a identidade comercial e as permissões de publicação ainda exigem definição.
