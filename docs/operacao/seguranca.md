<!-- assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente -->
# Onde ficam as credenciais?

[Guia](../README.md) / Operação / Segurança · [Mapa dos serviços](../integracao/terceiros.md)

Um **identificador** localiza algo, como um protocolo. Um **token** pode permitir que outra pessoa aja em seu nome enquanto for válido. Um **segredo** é uma informação reservada, como a chave de um serviço. Copiar um token para um chamado, captura ou repositório pode conceder acesso. Compartilhe apenas o horário, a operação e o protocolo necessário, em canal autorizado.

## A chave de implantação

```fluxo
Operador | Autoriza o Wrangler no navegador
Cofre do Windows | Protege a credencial de implantação
Wrangler | Solicita operação à conta Cloudflare
Cloudflare | Executa conforme as permissões do operador
```

**Verificado na homologação.** A autenticação OAuth foi feita pelo Wrangler com `--use-keyring`. A leitura da sessão funcionou com `CLOUDFLARE_AUTH_USE_KEYRING=true`, sem aceitar alternativa em arquivo. Essa variável não é secreta. Na versão instalada, deixar apenas a preferência persistida pode permitir retorno a arquivo local se o cofre falhar. Exigir a variável em cada processo de operação e interromper em caso de erro. O módulo do cofre foi instalado em prefixo local separado. Não distribuir o cache da ferramenta.

| Permissão concedida na sessão | Alcance e risco |
|---|---|
| `account:read` e `user:read` | Identificar conta e operador. A saída de diagnóstico contém dados privados |
| `workers_scripts:write` | Pode alterar programas na conta. Um programa substituído poderia usar os vínculos que recebeu |
| `d1:write` | Pode alterar bancos acessíveis. Uma configuração apontada ao banco errado pode afetar dados reais |

A seleção do alvo de teste limita esta operação. A autorização OAuth pode alcançar outros recursos da conta. O cofre protege o armazenamento local, mas um processo atuando como o operador pode usar a sessão. Para encerrar, usar `wrangler logout` no perfil correto com o cofre exigido e conferir a revogação no painel Cloudflare. Encerrar a sessão não derruba o Worker. Não reutilizar essa sessão pessoal em automação.

**Automação futura.** Se aprovada, guardar `CLOUDFLARE_API_TOKEN` no cofre do executor com acesso mínimo e duração definida. Injetar só no processo autorizado. `CLOUDFLARE_ACCOUNT_ID` seleciona a conta e não é senha. Nenhuma dessas duas variáveis precisa chegar ao site ou ao SDK. Evitar chaves globais. Separar contas, recursos e credenciais de teste e produção.

## A sessão de quem usa o produto

```fluxo
Servidor de sessão | Autentica e entrega token curto por HTTPS
Navegador | Mantém token na memória da sessão
API privada | Lê Authorization e consulta IDENTIDADE
D1 | Recebe a referência do titular e o vínculo
```

Este fluxo exige serviços ainda desligados. A amostra recusa credenciais. Não envie um token para experimentá-la.

| Nome | Onde aparece | Proteção e limite |
|---|---|---|
| `token`, `obterToken`, `Authorization: Bearer` | Objeto de sessão em memória, função do consumidor e cabeçalho HTTPS. `IDENTIDADE` recebe o token para validar | O SDK não persiste o valor. Fechar a instância com `encerrar()` na troca de conta e descartar a sessão. O encerramento local não revoga o token. Scripts injetados poderiam ler memória |
| Cookie de sessão | O servidor de sessão deverá definir nome, expiração, `Secure`, `HttpOnly` e `SameSite` adequado, com proteção contra ações forjadas | O navegador só deve usá-lo na origem do servidor de sessão. Chamadas do SDK usam `credentials: omit` e recusam redirecionamentos. Emissão e revogação do cookie ainda não implantadas |
| `projeto`, `portal`, `admin`, `X-Contexto` | Política por produto e cabeçalho de contexto | O contexto seleciona a verificação. O servidor confere emissor e projeto, vínculo, papel e autenticação forte para ações sensíveis. Não aceitar o contexto como autorização |
| `X-Request-Id` e `Idempotency-Key` | UUID aleatório de tentativa e UUID de intenção respectivamente | Repetir a intenção conserva a segunda chave e troca a primeira. Nenhuma comprova identidade. Não inserir e-mail ou token nesses campos |
| `compasso.tema` | Preferência de tema no armazenamento local do navegador | Único dado gravado ali pela interface do gestor. O integrador responde pelo armazenamento do aplicativo consumidor |
| `VITE_INTEGRADO` | Variável incorporada ao site no build. Somente `sim` ativa o modo integrado | Qualquer configuração enviada ao navegador é pública. Proibido usar `VITE_*` para segredo |

## O que o serviço armazena

O serviço de câmbio do Banco Central é público e dispensa chave. A configuração `ptax` é controlada pela operação. A oferta mantém `referenciaUSD`, taxa, data e versão de calendário. Esses dados de preço não dão permissão de acesso. O contrato referencia a versão aceita. [Ver exemplo](cambio.md).

| Nome ou dado | Local e escopo | Limite |
|---|---|---|
| `DB` e `LIMITE` | Vínculos do Worker com D1 e limitador | Não são senhas de banco. Não expor SQL ao navegador. No serviço completo a chave de limite deriva de produto, rota e IP, depois de produto, titular e rota. Na amostra a chave é fixa |
| `AMBIENTE`, `ORIGENS` e `database_id` | Configuração de implantação. Identificadores concretos ficam no arquivo local ignorado | No serviço completo a origem informada precisa constar das duas listas, do ambiente e do produto. Restrições de navegador não autenticam chamadas diretas |
| `IDENTIDADE`, `PAGAMENTOS` e `PROVAS` | Referências a serviços privados no Worker completo | Ausentes na amostra online. Usar [Secrets do Worker](https://developers.cloudflare.com/workers/configuration/secrets/) no adaptador responsável por ambiente. Nunca em `vars`, D1 ou repositório |
| `MP_ACCESS_TOKEN_TESTE` e `MP_WEBHOOK_SECRET_TESTE` | Cofre do [serviço privado Mercado Pago](mercadopago.md) | O primeiro autentica a consulta e a criação da preferência. O segundo verifica `x-signature`. Rotacionar separadamente. Não expor na API ou no SDK |
| `Webhook-Signature` | Cabeçalho da entrega original ao verificador privado | A chave de assinatura fica no provedor e no verificador. Não registrar o corpo original nem o cabeçalho. Teste local verifica filtragem, não uma assinatura real |
| `vinculos.sujeito` e `desafios.hash_codigo` | D1, resumo SHA-256 da identidade contextual ou do código. `vincular` mantém desafio de posse por três minutos de validade | Resumo não torna dados anônimos. Restringir acesso também aos identificadores internos. Expiração de uso não equivale à exclusão física |
| `intencoes`, `comandos`, `eventos` e `auditoria` | D1, referência e resultado operacional, evento normalizado, ação e motivo. Checkout persiste origem, referência e expiração | Não há campo de cartão. Motivos livres podem receber dados indevidos. Usar justificativas operacionais sem nomes ou segredos e revisar antes de habilitar |
| `cursores` e `solicitacoes` | D1, paginação vinculada com validade de cinco minutos e solicitações pendentes do titular | O agendamento do serviço completo remove cursores expirados. Um pedido de exclusão cria protocolo e não comprova eliminação |

**Separação no repositório.** `.env`, `.env.*`, `.dev.vars*`, `.wrangler/`, `wrangler.teste.local.json`, `.ia.rules/cache/` e `dist/` são ignorados. Ignorar não cifra arquivos, não evita inclusão forçada nem remove histórico. Revisar a seleção do commit e o pacote final. Nunca colar saídas de login ou comandos com credenciais. Na amostra a observabilidade do Worker e o envio de mapas de fontes foram desativados. Isso não elimina metadados operacionais da plataforma.

## Se houver suspeita de vazamento

```fluxo
Conter | Interromper a capacidade afetada
Revogar | Invalidar o acesso na origem
Substituir | Renovar credenciais em escopo mínimo
Verificar | Testar recusa da antiga e revisar efeitos
```

1. Identifique ambiente, janela, tipo de acesso e responsável. Preserve evidência com acesso restrito. Não copie o valor suspeito para tickets ou logs.
2. Sessão de implantação comprometida exige revogação na Cloudflare e revisão de scripts, vínculos e operações D1. Para identidade, invalidar a sessão no emissor e conferir revogação em cada produto. Para pagamentos, interromper novas operações e conciliar pendências antes da retomada.
3. Gere substitutos no cofre correto, atualize apenas o serviço afetado e teste com dados artificiais. Revogar continua necessário mesmo após retirar um arquivo público. Tratar cópias, histórico e notificações com o responsável pelo incidente.
4. Retome após confirmar isolamento, escopo e integridade dos efeitos. Documente datas, ação e decisão, sem valores de segredos.

**Antes de aceitar titulares reais**, definir responsável, finalidade, base aplicável, fornecedores, localização, retenção e descarte por tabela, cópias e logs. Ensaiar restauração, revalidação, revogação, rotação, resposta a incidentes e atendimento. Verificar limites e custos em carga. Estes controles reduzem risco. Nenhum teste atesta inviolabilidade.

[Ambientes e verificação](ambientes.md) · [Contrato do aplicativo](../integracao/consumo.md)
