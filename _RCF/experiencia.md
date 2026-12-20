<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · autoria e licença do produto não declaradas -->
# Experiência e sistema visual

## Identidade

**UX1.** A experiência DEVE responder primeiro qual produto está em uso, o que está ativo e até quando. A marca de trabalho Compasso usa dois arcos abertos e um ponto para representar o ciclo e a próxima ocorrência. A ilustração de linhas concêntricas acompanha a abertura e o resumo. O símbolo é decorativo quando acompanhado do nome. Não usar o desenho como medidor de progresso. A identidade do consumidor ocupa apenas o identificador do produto. Nenhuma cor, fonte ou marca de terceiro redefine a interface global. [PENDENTE-CODIGO]

**UX2.** Os componentes DEVEM consumir os papéis semânticos abaixo por propriedades CSS compartilhadas. Tema claro inicial conforme U4. Aplicar preferência escura explícita antes de apresentar conteúdo privado. Sem armazenamento permitido, manter só a sessão. O tema escuro usa ameixa profundo e texto quente. Não inverter ilustrações ou imagens automaticamente. [PENDENTE-CODIGO]

| Papel | Claro | Escuro |
|---|---|---|
| fundo / superfície | #F8F5EE / #FFFFFF | #241921 / #33252C |
| texto / secundário | #281F24 / #6E6163 | #FFF2E4 / #D5C3BD |
| ação / sobre ação | #501E34 / #FFFFFF | #FFF2E4 / #241921 |
| destaque / foco | #9D3926 / #9D3926 | #FFA78C / #FFA78C |
| êxito / alerta / erro | #1A6755 / #80520E / #962C35 | #A8E8CE / #FFD186 / #FFACB6 |
| divisor decorativo | #D9CEC5 | #594650 |

**UX3.** Títulos DEVEM usar Georgia local com fallback serif, 2–4,8 rem, entrelinha 1,1 e ajuste mínimo de letras. Corpo Segoe UI local ou system-ui, 1–1,125 rem e entrelinha 1,5. Código em ui-monospace. Evitar redistribuição de fontes do sistema. Numerais tabulares em totais. Espaçamento em múltiplos de 0,25 rem com passos 1, 2, 3, 4, 6, 8, 12 e 16. Controles com raio de 0,5 rem, painéis até 1 rem. Ícone vetorial em grade de 24 com traço de 1,75 e rótulo equivalente. Superfícies planas, sombra reservada a sobreposições, deslocamento vertical 0,5 rem, desfoque 1,5 rem, opacidade de 12%. [PENDENTE-CODIGO]

## Interação

**UX4.** Cada tela DEVE ter uma ação principal. Links mudam de destino, botões executam ações. Linhas acionáveis respondem em toda a extensão. Alvo preferencial de 44 × 44 CSS px ou maior. Garantir foco visível de dois pixels com afastamento e contraste mínimo de 3:1. Texto comum 4,5:1 e texto grande 3:1. Não usar cor como único sinal. Campos mantêm rótulo, unidade, exemplo e erro associado. Antes de perder dados, oferecer saída reversível. Diálogos identificam título, contêm foco, fecham por Escape quando seguro e devolvem foco ao controle de origem. [PENDENTE-CODIGO]

| Estado | Comportamento |
|---|---|
| Repouso, hover, pressionado | Ação preenchida, sublinhado de link, reforço de contraste sem deslocar texto |
| Selecionado ou foco | Indicador persistente e estado programático, anel independente da seleção |
| Desabilitado ou em envio | Motivo acessível e bloqueio de repetição. Preservar o tamanho e anunciar espera |
| Vazio | Apresentar produto selecionado, explicar ausência e oferecer próximo passo válido |
| Pendente ou falha | Preservar protocolo, distinguir falta de confirmação de recusa, oferecer consulta segura |
| Concluído | Confirmar efeito, data, fuso e acesso remanescente. Não anunciar sucesso financeiro por redirecionamento |

**UX5.** O layout DEVE partir de uma coluna com margem de 1 rem em 320 px, crescendo até 1,625 rem em celular convencional. A partir de 48 rem, usar duas regiões somente se a leitura couber. A partir de 64 rem, limitar a composição a 76 rem, com resumo lateral e tabelas alinhadas. Em paisagem baixa, priorizar conteúdo e permitir rolagem livre. Recolher navegação antes de truncar texto. A 200% de zoom, empilhar pares e ações, preservar unidades, sinais e valor completo. Sem animação necessária à compreensão. Feedback em 160 ms, entrada em 220 ms e painel em 280 ms com desaceleração. Redução de movimento desliga deslocamentos e transições não essenciais. [PENDENTE-CODIGO]

**UX6.** A evolução DEVE confrontar telas de referência em claro e escuro, dados longos, rotação, 320, 390, 768, 1024 e 1440 CSS px, densidades 1 e 2, teclado, leitor de tela e zoom. Comparar região, motivo, mudança esperada e nova captura. Bloquear perda de resumo financeiro, alvo, foco, contraste, significado ou retorno. Alteração de token exige revisão dos componentes consumidores. Mudança de fluxo exige revisar comunicação, exemplos e testes do contrato. [PENDENTE-CODIGO]
