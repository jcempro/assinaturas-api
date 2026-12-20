<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · autoria e licença do produto não declaradas -->
# FT-002 · implementação de código · técnica · prioridade alta

Criada em 2026-12-20T15:21:35-03:00. Em andamento após [aceite de FT-001 e autorização](../../requests/FT-001/adendo-03.md) sobre aed75aa, SHA-256 do adendo 05eaed52d19ab3ddc01c3ab0a6c019268a6344848f5de0f0fe1cb6c83ae35172. [Pedido e limites](mestre.md). Entregar software conforme RCF.md, separado do pacote da governança. Sem autorização para operar pagamentos ou publicar em registro externo.

1/3 Implementação inicial validada. Node 24.24.0, TypeScript 5.9.3 e Ajv standalone. Sete testes do SDK e tarball verificado offline em consumidores NodeNext e Bundler. Nome provisório e aprovação de distribuição pendente. Base aed75aa, sem código do gestor. 1/2 preparar manifesto do produto, configuração, validação e tipos. 2/2 gerar SDK ESM com declarações, compilar consumidor isolado e ensaiar compatibilidade. Previsão no primeiro incremento técnico.
2/3 Em andamento após 1. 1/2 integrar Worker, D1, identidade, adaptadores e migrações em teste. 2/2 ligar site, documentação, portal e administração ao contrato. Previsão após fixtures e integração de leitura.
3/3 Após 2. 1/2 executar testes de regressão, segurança, acessibilidade, custo e recuperação. 2/2 validar artefatos, release e publish em alvos autorizados. Previsão após homologação de cada destino. Critérios de aceite em RCF.md §11 e plano derivado.

Aplicar [plano de oito incrementos](../../../../constructor/plano.md) e cenários T1. Localworker em tarefa isolada de dados sintéticos de calendário. Conferência e commits pelo supervisor, nunca incluir arquivo pendente do Worker em outro incremento. Conferir npm run check, npm test, empacotamento, proveniência, reversão e os efeitos reais de cada comando. Sucesso de wrapper sem implementação não vale como teste.
