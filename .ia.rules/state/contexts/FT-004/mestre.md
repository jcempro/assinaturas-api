# Auditoria mensal · FT-004 e FT-005

## Promoção autorizada

FT-005 concluída em 21/12/2026. O workflow auditoria-mensal.yml foi registrado como ativo (462103739). A [simulação manual em main](https://github.com/jcempro/assinaturas-api/actions/runs/50739353371) passou em 7877d24 com Node 24.22.3. Calendário, análise e simulação concluídos, sem falha de cobertura. Apenas leitura de Issues na simulação e etapa de publicação ignorada. Não houve criação de Issues reais. O primeiro disparo de calendário e eventuais gravações futuras são distintos deste teste.

Em 21/12/2026, o [adendo 3](../../requests/FT-004/adendo-03.md) do usuário (SHA-256 20af421fa359fc39ff4fc4faab7f7e34f80d602567a99ea9d62716eea57a5cf6) substituiu a restrição anterior de aguardar a promoção. A branch principal avançou de 20c581d até 7877d24 por fast-forward. Node 24.24.0, geração do SDK, TypeScript, 15 testes da auditoria, 53 testes do produto e 91 unidades do RCF validados antes da promoção. O escopo não inclui release, deploy dos Workers nem homologação da FT-002.

## Validação técnica

Em 20/12/2026, [operação](../../../../constructor/auditoria/operacao.md) e implementação em 4c28a25. Node 24.24.0, YAML lido, hashes conferidos, 13 testes do auditor e 53 do produto aprovados. Geração do SDK e TypeScript sem emissão sobre cópia temporária de 7c708a4. O sandbox bloqueou Git Bash e o loopback do Miniflare. Reexecução autorizada fora do sandbox passou. npm ci com scripts inativos, cache e instalação isolados, 173 pacotes. Sem alteração das dependências compartilhadas.

Coleta real sem publicação, com os resultados locais das etapas. Sem grupos acionáveis. Quatro diferenças de versão e descontinuação transitiva de desenvolvimento. A validação excluiu alertas de SDKs e serviços sem uso. Incluída a confirmação de conta Mercado Livre encontrada em 7c708a4. Simulação de gravação, deduplicação e erro ambíguo apenas com dados de teste. Finalização do mapa restrita à FT-005 para preservar as pendências alheias.

## Retomada da FT-005

Inventário conferido diretamente em 0637a7f. A amostra online usa Workers, D1 e Rate Limiting. As configurações wrangler.jsonc e wrangler.pagamentos.jsonc usam compatibility_date 2026-01-01. Os adaptadores locais em src/worker incluem Firebase Auth e chaves Google (identidade/sessao.ts), PTAX v1 (ptax.ts), conta Mercado Livre e Checkout Pro (pagamentos/mercadopago.ts e perfil.ts). Os bindings internos e os exemplos não comprovam operação financeira em produção. Conferir [limites e ambientes](../../../../docs/integracao/terceiros.md).

Filtros corrigidos para priorizar D1 e Rate Limiting e identificar métodos e consultas de pagamento em caminhos ou URLs oficiais sem reter parâmetros. Node 24.24.0, 15 testes do auditor aprovados, incluindo retirada simulada de contratos, links de terceiros e classificação dos casos omitidos. Sete fontes públicas consultadas com sucesso, sem achados acionáveis ou escrita externa. Mapa com 91 unidades validado. Somente a simulação na branch padrão permanece pendente.

Em 20/12/2026 a revisão do job de leitura citado abaixo confirmou WORKER_INCOMPLETE, fase tool_result, etapa 15 de 15 ações (418.243 ms). Após ler o workflow e externas.mjs nas etapas 8 e 10, o Worker repetiu a consulta ao workflow nas etapas 12 e 15, intercalada com listagens de .github e .github/workflows. Quatro ações sem progresso dispararam o bloqueio. Não há evidência de WORKER_INFRA_ERROR. Git determinístico e conferência independente em 0637a7f apontaram dev limpa e sincronizada. Sem inventário entregue. Q8S 2/10 registrada na revisão 1. Resultado consultado uma vez, sem reinício.

Encaminhamento no consumidor com Norma 0.1.23. Preservar a exploração e confrontar diretamente URLs e versões dos adaptadores com o coletor. Sem mudança no provedor. Os controles de AUD3 e AUD4 reproduziram omissão de /v1/payment_methods e classificação de Rate Limiting como Workers. Corrigir os filtros e testar sinais aplicáveis e irrelevantes. Ativação e validação remota aguardam integração normal na branch padrão. Não promover dev nem disparar publicação de teste.

FT-005 autorizada em 20/12/2026 após 5012ba5 pelo [adendo 1](../../requests/FT-004/adendo-01.md) (SHA-256 6b1716b7667a45b992e93e82d8c060f2d84093e381ece3f5f39f1c9b530225f5). [Adendo 2](../../requests/FT-004/adendo-02.md) (SHA-256 a2d260769d24190ec3744bf98dcb75e9a23e933c0caebae21201826735a9f0ef) confirma Node 24+ de AUD7. Acervo de recusas vazio. Executar conforme etapas 1 e 2 da FT-005 sem promover dev.

Origem em 20/12/2026, usuário do Codex, [solicitação integral](../../requests/FT-004/request.md), SHA-256 d8c3bc7a6bfceed651c4bdda25b4ca86ae6f405268bb47947007829bf78aaf99. Triagem sem acervo de recusas. Escopo técnico, prioridade preventiva. LocalWorker em leitura para inventário de provedores. Preservar FT-002, seus testes, arquivos e publicação.

1. FT-004 nesta fase. Comparar GitHub nativo, custos e fontes. Adicionar ao índice RCF.md um módulo _RCF/auditoria.md para operadores e executores, sem reescrever módulos existentes. Base vigente d131803, última alteração do índice em 4fbfe30. Aceite por cobertura do pedido, referências, marcadores e limites explícitos.
2. FT-005 após validação e nova autorização. Isolar leitura e escrita, condicionar calendário local, cruzar sinais com artefatos e consultar Issues antes de criar. Validar com cenários de calendário, falhas, fontes, repetição e simulação sem efeitos remotos. Sem publicar produto nem promover dev. Ativação depende da branch padrão receber a solução e as fontes do produto.

## Validação de FT-004

[AUD1–AUD7](../../../../_RCF/auditoria.md) cobrem agenda, inventário, correlação, publicação e isolamento. O índice cresce 91 bytes e mantém as posições anteriores. A folha de 4.607 bytes (~1.152 tokens a 4 bytes/token) evita carregar o contrato em toda leitura. A alternativa monolítica acrescentaria esse custo à entrada. Mesma base normativa em d131803 e ce66803. Nenhum ganho de execução medido.

Node 24.24.0, agent:rcf:trace prepare e validate, 91 unidades verificadas. Comparação com ce66803 preservou os 84 registros prévios. Sete pendências da FT-005. inspectRcf aceitou legado e exceção justificada e rejeitou módulo órfão e link quebrado em memória. Fonte conferida por SHA-256. A FT-002 continua independente. O inventário solicitado ao LocalWorker (f3012479-408a-4569-bf59-d04af84e0c1e) complementa a leitura de src/worker, wrangler*.jsonc e docs/integracao/terceiros.md.
