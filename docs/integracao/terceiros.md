<!-- assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente -->
# Quem recebe o quê?

[Guia](../README.md) / Integração / Serviços e limites

**Hoje, abrir a amostra consulta um plano gratuito fictício.** Você não precisa entrar, pagar nem informar dados. A Cloudflare processa a conexão, inclusive os metadados de rede necessários para atender ao pedido. A página de demonstração local usa exemplos no próprio navegador.

Leia cada caminho da esquerda para a direita ou de cima para baixo. **Online** significa verificado na homologação. **Local** indica código em desenvolvimento com dados sintéticos. **Previsto** indica uma integração ainda desligada. Uma ligação privada entre serviços é chamada de *binding*. O navegador não recebe essa ligação.

## Online · consultar o plano

```fluxo
Pessoa | Abre o endereço HTTPS sem sessão
Cloudflare Workers | Confere a rota e consulta LIMITE
Cloudflare D1 | Lê a oferta fixa por DB
Pessoa | Recebe preço zero e condição de teste
```

- **Cloudflare Workers e workers.dev** hospedam a entrada `teste.mjs`. Só `GET /v1/produtos/amostra/planos` sem parâmetros, corpo, Cookie ou Authorization pode retornar a amostra. `X-Request-Id` é opcional nessa entrada. Respostas pedem que o navegador não as guarde. O roteador completo, o agendamento e os adaptadores privados ficam fora deste arquivo.
- **Cloudflare Rate Limiting** recebe a chave constante `amostra-global`. O limite configurado é 20 por 60 segundos, compartilhado naquela localidade. Contadores aproximados podem admitir excesso ou afetar visitantes legítimos. Requisições recusadas ainda podem consumir recursos. [Como a Cloudflare conta requisições](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).
- **Cloudflare D1** guarda tabelas em banco separado de teste. A entrada pública executa uma consulta parametrizada e compara o registro inteiro com a amostra conhecida antes de devolver os campos fixos. Alteração inesperada fecha a consulta. A restrição de leitura está no código. Quem puder substituir o Worker ou administrar o banco poderá ter acesso maior. Não inserir pessoas ou pagamentos nesse banco.

Se alguém tentar contratar pelo endereço da amostra, recebe 404. Se a oferta deixar de corresponder ao exemplo, recebe 503. Em 429, aguarde a próxima janela. O limite reduz uso excessivo e não garante teto de custos.

## Local · confirmar a identidade

```fluxo
Aplicativo ou portal | Pede a decisão com a sessão atual
Worker completo | Confere produto e perfil
IDENTIDADE | Verifica sessão e revogação
D1 | Procura vínculo e papel do titular
Worker completo | Entrega apenas o resultado autorizado
```

**Google Firebase Authentication e Google APIs, previstos.** Cada projeto emite seu token de identidade. Nos três perfis, em teste e produção, `jose` usa as chaves públicas do Google para conferir assinatura RS256, identificador da chave, emissor, projeto, sujeito e tempos. Essa busca de chaves não envia o token do titular ao endereço das chaves. A verificação de revogação é separada. [Validação do token](https://firebase.google.com/docs/auth/admin/verify-id-tokens) e [sessões do Firebase](https://firebase.google.com/docs/auth/admin/manage-sessions).

**Serviço de identidade, previsto.** O binding `IDENTIDADE` recebe o token, perfil, projeto, emissor, produto e ambiente em `validar`. Deve verificar autenticidade e revogação e devolver sujeito, validade, instante da verificação e autenticação forte. O prazo de uso não pode ultrapassar a expiração assinada, a validade do serviço nem o limite da consulta de revogação. O Worker recusa verificação com 300 segundos ou mais e vínculos ausentes. Em `posse`, envia desafio, prova, projeto, produto e ambiente para confirmar a outra conta. O desafio dura três minutos e tem uso único. Provar posse não permite escolher o papel administrativo.

**Servidor de sessão do portal, previsto.** Com `VITE_INTEGRADO=sim`, o navegador pede `/sessao/portal` ou `/sessao/admin` na mesma origem HTTPS. O servidor deve autenticar a pessoa e entregar credencial curta, ambiente, expiração em milissegundos e produtos permitidos. Os dois projetos e o do aplicativo precisam ser diferentes. A versão de exemplo não faz login. Falha do serviço não habilita modo de demonstração em sessão real.

## Local · calcular o total em reais

```fluxo
Operador | Define o preço-base em centavos de dólar
Worker completo | Consulta a data aprovada no calendário
Banco Central | Fornece o fechamento de venda da PTAX
Gestor | Calcula e fixa o total em reais por versão
Titular | Confere a base, o câmbio e o total antes do aceite
```

**Banco Central do Brasil (BCB).** A PTAX é a referência de câmbio usada para converter uma oferta em dólar. O adaptador consulta o [serviço público de boletins](https://dadosabertos.bcb.gov.br/dataset/taxas-de-cambio-todos-os-boletins-diarios) em `olinda.bcb.gov.br`. Envia uma consulta HTTPS com USD, o dia e os campos desejados, sem token de cliente, cookie, valor da compra, produto ou identificador de titular. O serviço pode observar a origem de rede. O BCB não recebe o pagamento, não define a tarifa e não concede acesso.

O servidor exige uma única linha `Fechamento` e usa `cotacaoVenda` em reais por dólar. Recusa resposta parcial, dia diferente, mais de um fechamento ou valor inválido. Validação local com dados de teste e uma leitura histórica pública. O calendário oficial, inclusive feriados e suspensões, ainda exige homologação. Não há consulta cambial no Worker público de amostra. [Exemplo e configuração da cotação](../operacao/cambio.md).

## Local · pagar e confirmar

```fluxo
Portal | Envia oferta e intenção
Gestor | Reserva referência no D1
PAGAMENTOS | Abre checkout fora do gestor
Provedor | Comunica evento assinado
Gestor | Confere e registra antes de conceder
```

**Provedor financeiro, ainda sem seleção.** Um checkout é a página onde a pessoa paga. O provedor deverá coletar os dados financeiros. O gestor envia pelo binding `PAGAMENTOS` ambiente, conta, produto, referência de contratação, oferta e meio. Apenas a origem autorizada seguida de `/checkout/{contratacao}` é aceita no perfil atual. A referência sozinha não deve permitir entrar ou pagar. URL assinada, com senha, parâmetro ou fragmento, deixa a intenção pendente para revisão. Um integrador com outro formato precisa de adaptação privada e novos testes.

**Notificação e recuperação.** A operação `webhook` recebe o corpo original e apenas `Content-Type`, `Webhook-Id`, `Webhook-Timestamp` e `Webhook-Signature`. A presença desses campos não prova autenticidade. Cabe ao adaptador verificar assinatura, tempo, repetição e conta antes de normalizar o evento. O gestor verifica escopo e dados comerciais, separa entrega de crédito e preserva o registro do efeito. `cancelar` solicita o fim da renovação. `conciliar` consulta até dez eventos por página com conta, ambiente, produto, cursor e janela sobreposta de cinco minutos. Nenhum agendamento financeiro está ativo online. [Como investigar duplicidade](../operacao/conciliacao.md).

## Local · comprovar um benefício

```fluxo
Titular | Indica uma publicação
PROVAS | Consulta a rede habilitada
Gestor | Confere autoria, prazo e desafio
D1 | Registra o resgate uma vez
```

**Rede social e verificador, previstos.** Nenhuma rede foi habilitada. `PROVAS` recebe produto, identificador interno do titular, política, desafio com resumo do código e referência da publicação. Deve consultar apenas a API oficial autorizada e retornar fatos verificáveis. O gestor confere autor, visibilidade, destino, mídia e horário. O texto integral da postagem não deve ser gravado. Sem confirmação, o bônus fica indisponível. Livra.me é um consumidor previsto, sem acesso ao banco ou às assinaturas dos demais produtos.

## Construir e entregar

```fluxo
Desenvolvimento local | Revisa código e dados fictícios
GitHub | Mantém histórico público em dev
Operador autorizado | Verifica artefato e destino
Wrangler | Envia só a entrada de teste para Cloudflare
```

| Participante | O que recebe e faz | Fronteira |
|---|---|---|
| Git e GitHub | Fontes, testes, documentação e histórico público aprovados. Git envia commits a dev | Um push não implanta o Worker. Revisar arquivos e diferenças antes do envio. Não anexar logs de login ou configuração privada |
| Figma | Pranchas de projeto com conteúdo fictício, sob as permissões do arquivo | Referência visual. Sem consulta a titulares, banco ou sessões |
| ChatGPT, Codex e RevezorAÍ Localworker | Assistência de desenvolvimento. A unidade delegada produziu casos de calendário locais revisados pelo supervisor | Fora do atendimento ao cliente. Não fornecer segredos, dados de usuários ou autorização de implantação a essas unidades |
| npm e registro de pacotes | Distribuem dependências por nome e versão. A instalação pode consultar o registro e informar metadados do ambiente | Pacote do gestor privado. Ensaio de consumo offline, sem publicação |
| Wrangler e cofre do Windows | A ferramenta oficial autentica o operador e aplica recursos na conta Cloudflare. O cofre local protege a sessão de implantação | Sessão separada da aplicação, com poder de escrita. [Custódia e revogação](../operacao/seguranca.md) |
| Playwright e distribuição de navegadores | Instalam binários dos motores para ensaios locais | Usar dados fictícios. Capturas ficam fora do Git. Não executar ensaios contra contas reais |

## Bibliotecas no projeto

As bibliotecas são código executado no processo indicado. Instalar uma biblioteca não exige uma conta para cada uma. O `package-lock.json` registra versões, dependências indiretas e integridade quando disponível. A classificação em `devDependencies` inclui código que o empacotador incorpora ao produto.

| Onde | Componentes diretos e função | Dados e limites |
|---|---|---|
| Compilação | Node.js executa os scripts. `typescript` verifica tipos, `@types/node` e `@cloudflare/workers-types` descrevem APIs, `prettier` formata fontes | Arquivos locais. Tipos são removidos na compilação |
| Contratos | `openapi-typescript` gera tipos. `ajv` e `ajv-formats` produzem verificações de campos e formatos. `jsonc-parser` auxilia a leitura controlada de JSON | Contratos locais, depois mensagens recebidas. Estrutura válida não comprova identidade |
| Interface | `preact` apresenta e atualiza telas. `sass` compila estilos, `vite` serve a prévia e monta a saída, `esbuild` empacota SDK e Worker | Código do navegador é visível. Nunca compilar chaves nele |
| Serviço | `jose` verifica tokens com chaves públicas. `@js-temporal/polyfill` calcula vigência conforme calendário e fuso | Token em memória no Worker e datas de negócio. O cálculo não efetua cobranças |
| Ensaios | `vitest` executa testes, `miniflare` simula o ambiente e D1, `@playwright/test` dirige Chromium, Firefox e WebKit, `@axe-core/playwright` examina acessibilidade | Banco local de teste e páginas de exemplo. Não substituem homologação de provedores ou avaliação humana |
| Operação | `wrangler` atua no ambiente selecionado. `@napi-rs/keyring` foi instalado separadamente como apoio local ao cofre | Dependência operacional fora do SDK. Isolar a conta do operador das sessões de clientes |

[Segredos e incidentes](../operacao/seguranca.md) · [Preparar e verificar](../operacao/ambientes.md)
