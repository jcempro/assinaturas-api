<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-005 · licença não definida -->
# Auditoria mensal do gestor

A [Action](../../.github/workflows/auditoria-mensal.yml) implementa o [contrato AUD1–AUD7](../../_RCF/auditoria.md). Quando a branch padrão contiver o workflow, o produto e o histórico dos commits referenciados pelo RCF, habilitar Actions e Issues e permitir a escrita de Issues pelo GITHUB_TOKEN. Não há PAT, chave de IA, chamada financeira ou alteração de dependências.

Para verificar sem publicar, selecionar **Actions → Auditoria preventiva mensal → Run workflow**. O resumo mostra a revisão, os grupos, o que já tem Issue e as falhas de cobertura. Manualmente a permissão é de leitura mesmo se o relatório for alterado. Use `node --test constructor/auditoria/testes.mjs` com Node 24+ e Bash para simular calendário, fontes e publicação sem rede.

## Manifesto local

| Campo | Contrato |
|---|---|
| Identidade | auditoria-mensal v1 · generated=false · interno do produto · responsabilidade do mantenedor · FT-005 |
| Origem e destino | .github/workflows/auditoria-mensal.yml versionado no Git, sem projeção da Norma. SHA-256 em LF 5ecb8c246e2a291f7a169cda0cdc8e2ada25e5df5ec4f4c0ec7bd3c5750a3037 |
| Disparo | Segunda às 03h00 e recuperação às 04h37 em America/Sao_Paulo. Dias locais 1 a 7. Sem filtro de caminhos. Uma execução por tipo de evento, sem cancelamento em curso |
| Limites da agenda | A segunda tentativa consulta o sucesso do dia. Não recupera dois eventos perdidos, indisponibilidade prolongada ou suspensão da agenda. O horário efetivo depende da fila do GitHub |
| Runtime | Ubuntu 24.04, Node 24, Bash, gh, Git, npm, checkout v7.0.1 e setup-node v7.2.0 fixados por commit. Sem hook externo, cache npm ou instalação no publicador |
| Permissões | Calendário lê Actions. Análise lê conteúdo. Simulação lê conteúdo e Issues. Publicação agendada lê conteúdo e escreve Issues. Credencial efêmera, sem persistência no Git |
| Execução | coletar.mjs usa pacotes.mjs e externas.mjs. publicar.mjs recebe v1 em base64 pelo ambiente, valida o lote e usa a API REST. comum.mjs limita transporte HTTPS e registra resultados |
| Instalação e manutenção | Integrar com o produto pelo fluxo do repositório, preservar o histórico, validar os testes e a simulação. Em atualização rever SHAs, fontes, contrato e este manifesto. Para suspender desabilitar o workflow. Reverter a revisão em conjunto para rollback, preservando as Issues |

## Interpretação

- P1 indica aviso alto ou crítico em versão presente. Avaliar exposição. P2 pede verificar quebra, segurança ou prazo. P3 indica manutenção ou cobertura. A versão marcada como latest pode ser experimental e não constitui recomendação.
- A análise usa npm audit no lock e metadados públicos das dependências diretas. Lê comunicados dos últimos 62 dias de Cloudflare, Firebase e Mercado Pago, até oito páginas deste último. Compara referências da PTAX, verificação de tokens e conta Mercado Livre e verifica fim de suporte do Node. Apenas nomes e versões públicos seguem ao registro npm. A lista de fontes fica em comum.mjs.
- As regras procuram termos relacionados, referências ausentes e URLs literais. Não interpretam toda norma, não detectam todos os destinos dinâmicos e não comprovam exploração, indisponibilidade ou mudança por conta. Alterações de página podem exigir ajuste do leitor. Declarações de risco pedem confirmação antes de migrar.
- Falha parcial conserva grupos independentes e sinaliza erro. Até três tentativas por leitura HTTP, uma por criação. A consulta percorre até 5.000 registros com PRs incluídos na paginação e excluídos da comparação. Excesso, resposta inválida ou gravação incerta interrompem a publicação. A tentativa seguinte reconcilia com o GitHub. Até oito novas Issues por execução. Nenhuma atualização automática de Issues de terceiros.
- O limite de 95.000 caracteres de transporte rejeita lotes grandes. Sem chave comum, a comparação por título, pacote, aviso e caminho é heurística. Uma Issue encerrada com as mesmas evidências fica encerrada. Novo aviso para o pacote permite referenciar a anterior.
