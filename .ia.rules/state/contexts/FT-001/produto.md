<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · autoria e licença do produto não declaradas -->
# FT-002 · implementação de código · técnica · prioridade alta

Criada em 2026-12-20T15:21:35-03:00. Em andamento após [aceite de FT-001 e autorização](../../requests/FT-001/adendo-03.md) sobre aed75aa, SHA-256 do adendo 05eaed52d19ab3ddc01c3ab0a6c019268a6344848f5de0f0fe1cb6c83ae35172. [Pedido e limites](mestre.md). Entregar software conforme RCF.md, separado do pacote da governança. Sem autorização para operar pagamentos ou publicar em registro externo.

1/3 Implementação inicial validada. Node 24.24.0, TypeScript 5.9.3 e Ajv standalone. Sete testes do SDK e tarball verificado offline em consumidores NodeNext e Bundler. Nome provisório e aprovação de distribuição pendente. Base aed75aa, sem código do gestor. 1/2 preparar manifesto do produto, configuração, validação e tipos. 2/2 gerar SDK ESM com declarações, compilar consumidor isolado e ensaiar compatibilidade. Previsão no primeiro incremento técnico.
2/3 Em andamento após 1. 1/2 integrar Worker, D1, identidade, adaptadores e migrações em teste. 2/2 ligar site, documentação, portal e administração ao contrato. Previsão após fixtures e integração de leitura.
3/3 Após 2. 1/2 executar testes de regressão, segurança, acessibilidade, custo e recuperação. 2/2 validar artefatos, release e publish em alvos autorizados. Previsão após homologação de cada destino. Critérios de aceite em RCF.md §11 e plano derivado.

Aplicar [plano de oito incrementos](../../../../constructor/plano.md) e cenários T1. Localworker em tarefa isolada de dados sintéticos de calendário. Conferência e commits pelo supervisor, nunca incluir arquivo pendente do Worker em outro incremento. Conferir npm run check, npm test, empacotamento, proveniência, reversão e os efeitos reais de cada comando. Sucesso de wrapper sem implementação não vale como teste.

## Evidência e limites da FT-002

O titular autorizou API e D1 de teste, pediu isolamento e documentação dos terceiros e indicou Firebase de teste e uma futura conta sandbox de pagamento. Usar Livra.me como referência de integração. Preservar o projeto consumidor. Cobrança padrão em BRL com base opcional em USD. Não publicar no histórico credenciais, conta, identificadores reais de ambientes ou saídas de autenticação.

- fdb3813 e c6efa01 iniciam SDK e Worker. f9fee99 integra os portais. db4281b cobre recuperação, calendário e segunda migração. O Localworker entregou seis casos. Cinco corretos e um erro de data corrigido na revisão. 30 de novembro de 2023 mais 13 meses resulta em 30 de dezembro de 2024. Revisão Q8S registrada com nota 6 de 10.
- 708e1da isola a amostra gratuita online. Duas migrações aplicadas no D1 novo. Um produto e uma oferta, zero vínculos, contratos, direitos e eventos na conferência. GET do catálogo 200 com correlação, direitos, query e POST 404 sem corpo. Limite aproximado, sem cron, login ou adaptadores. A sessão de operação foi verificada com o cofre do sistema obrigatório.
- eba0675 reduz o trânsito de dados no pagamento e persiste pedidos de privacidade. c8fd00f inclui mapa e controles de terceiros. 2c20faa liga o reagendamento administrativo com motivo e confirmação. Atualização independente de governança para 0.1.22 preservada. a7c4dd0 valida perfis com identidades sintéticas.
- 0041f28 cobre cotação, aceite e preço BRL por versão. Ensaio de 37 testes locais, pacote instalado offline com NodeNext e Bundler, 21 jornadas em Chromium 161.0.8219.4, Firefox 162.0.1 e WebKit 27.2. Windows x64, Node 24.24.0, npm 10.9.4, dependências no lock. Os nove fluxos HTML funcionam sem scripts. Os testes automáticos não certificam WCAG. O pacote permanece privado.
- [Mapa e alcance](../../../../docs/integracao/terceiros.md), [cofre e resposta a incidentes](../../../../docs/operacao/seguranca.md), [PTAX](../../../../docs/operacao/cambio.md) e [ambientes](../../../../docs/operacao/ambientes.md) registram hipóteses, fatos e procedimentos sem dados de implantação.

## FT-003 → FT-002 · Checkout Pro

Base aprovada FT-001, estado b961e14. Solicitação do titular no chat em 2026-12-20, [FT-003](../../requests/FT-003/request.md) SHA-256 1b488dd65fdf0f2f559e2f77f4674eddb6f9b7df8289687b8706b84a69088da2 e [opção 7](../../requests/FT-003/decisao.md) 3581569f28dda114aeda6bae96ca70c1ab53f0a812ba6c8c6b4894acdc92ac01. Autoriza norma, implementação e homologação em teste. Preserva restrição de operação real. Nenhuma recusa aplicável.

1/2 FT-003, antes do código. 1/2 fechar seleção em P1, preservar P2.1 e meios futuros. 2/2 concentrar perfil em _RCF para integradores e operação, conferir referências, mapa e estados.
2/2 FT-002 etapas 2 e 3, após norma. 1/3 adaptador privado PF único, Pix e crédito em BRL, pagamento avulso por período. 2/3 verificar origem, pagamento, efeito único, estorno, reconciliação, vencimento, regressão de outros adaptadores e build. 3/3 homologar só com vendedor fictício e serviços isolados. Registrar impeditivos e evidências. Sem produção, débito automático ou segundo conector.

## FT-002 · credencial de teste e cofre

[Adendo 01 de FT-003](../../requests/FT-003/adendo-01.md), titular via chat em 2026-12-20, SHA-256 0fcb77037d457efd245c78bba342bbc511b8fe9736470029a96b1eb18e579c17. Continuação de MP2 e MP3. A documentação de Checkout Pro confirma prefixo compartilhado com produção. Preservar a exigência de credencial e conta fictícias. 1/3 validar a identidade brasileira de teste antes da operação e ensaiar rejeições. 2/3 conferir conta Cloudflare, isolamento, build e configuração sem segredos. 3/3 orientar o cadastro no painel e conferir apenas presença dos nomes no serviço privado. Sem pagamento real, alteração de amostra, conta pessoal no Git ou acesso ao segredo pelo agente.

## Próximas unidades

1. Obter alvos efetivos de Firebase para aplicativo, portal e administração. A referência de Livra.me consultada documenta configuração pendente. Integrar servidor de sessão e serviço privado de identidade, testar posse, revogação e acessos indevidos sem reutilizar credenciais. Validar separadamente o provedor financeiro, a conta de teste, tarifas e o calendário autorizado de publicação da PTAX. O BCB fornece cotação, não processa cobranças.
2. Homologar verificadores, filas, ciclo completo de pagamentos, vínculos e atendimento. Conferir todos os itens ainda pendentes do RCF. Validar custos, concorrência, retenção, restauração, acessibilidade manual e versões anteriores dos navegadores. O site e a administração são prévias locais.
3. Confirmar licença, titularidade, nome, acesso e registro antes de publicar o SDK. Validar release, publicação, destino e reversão separadamente. A FT continua aberta. Não inferir autorização de produção.
