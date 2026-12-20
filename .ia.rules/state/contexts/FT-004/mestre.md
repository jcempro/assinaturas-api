# Auditoria mensal · FT-004 e FT-005

FT-005 autorizada em 20/12/2026 após 5012ba5 pelo [adendo 1](../../requests/FT-004/adendo-01.md) (SHA-256 6b1716b7667a45b992e93e82d8c060f2d84093e381ece3f5f39f1c9b530225f5). [Adendo 2](../../requests/FT-004/adendo-02.md) (SHA-256 a2d260769d24190ec3744bf98dcb75e9a23e933c0caebae21201826735a9f0ef) confirma Node 24+ de AUD7. Acervo de recusas vazio. Executar conforme etapas 1 e 2 da FT-005 sem promover dev.

Origem em 20/12/2026, usuário do Codex, [solicitação integral](../../requests/FT-004/request.md), SHA-256 d8c3bc7a6bfceed651c4bdda25b4ca86ae6f405268bb47947007829bf78aaf99. Triagem sem acervo de recusas. Escopo técnico, prioridade preventiva. LocalWorker em leitura para inventário de provedores. Preservar FT-002, seus testes, arquivos e publicação.

1. FT-004 nesta fase. Comparar GitHub nativo, custos e fontes. Adicionar ao índice RCF.md um módulo _RCF/auditoria.md para operadores e executores, sem reescrever módulos existentes. Base vigente d131803, última alteração do índice em 4fbfe30. Aceite por cobertura do pedido, referências, marcadores e limites explícitos.
2. FT-005 após validação e nova autorização. Isolar leitura e escrita, condicionar calendário local, cruzar sinais com artefatos e consultar Issues antes de criar. Validar com cenários de calendário, falhas, fontes, repetição e simulação sem efeitos remotos. Sem publicar produto nem promover dev. Ativação depende da branch padrão receber a solução e as fontes do produto.

## Validação de FT-004

[AUD1–AUD7](../../../../_RCF/auditoria.md) cobrem agenda, inventário, correlação, publicação e isolamento. O índice cresce 91 bytes e mantém as posições anteriores. A folha de 4.607 bytes (~1.152 tokens a 4 bytes/token) evita carregar o contrato em toda leitura. A alternativa monolítica acrescentaria esse custo à entrada. Mesma base normativa em d131803 e ce66803. Nenhum ganho de execução medido.

Node 24.24.0, agent:rcf:trace prepare e validate, 91 unidades verificadas. Comparação com ce66803 preservou os 84 registros prévios. Sete pendências da FT-005. inspectRcf aceitou legado e exceção justificada e rejeitou módulo órfão e link quebrado em memória. Fonte conferida por SHA-256. A FT-002 continua independente. O inventário solicitado ao LocalWorker (f3012479-408a-4569-bf59-d04af84e0c1e) complementa a leitura de src/worker, wrangler*.jsonc e docs/integracao/terceiros.md.
