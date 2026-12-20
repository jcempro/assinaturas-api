<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · autoria e licença do produto não declaradas -->
# Arquitetura do gestor

## Limites de confiança

**AR1.** Cada dependência DEVE seguir a direção abaixo. A UI do operador e a do titular usam clientes distintos. O SDK público não inclui funções administrativas. O núcleo recebe relógio, regras e eventos normalizados, sem importar Worker, D1, Firebase, SCSS ou o perfil de um consumidor. Um recurso de negócio só existe no produto que o executa. [PENDENTE-CODIGO]

```mermaid
flowchart LR
  App[Aplicativo] --> SDK[SDK web]
  Portal[Portal do titular] --> SDK
  SDK --> API[Worker /v1]
  Admin[Operador] --> Restrita[API administrativa]
  Restrita --> Casos[Casos de uso]
  API --> Casos
  Casos --> Dominio[Políticas e vigência]
  Casos --> Repo[Repositórios D1]
  Casos --> Pag[Adaptador de pagamento]
  Pag --> Externo[Provedor]
  Externo --> Hook[Webhook autenticado]
  Hook --> Caixa[Entrada durável]
  Caixa --> Casos
  Relogio[Conciliação] --> Casos
```

**AR2.** A estrutura alvo DEVE usar nomes em minúsculas com hífen para diretórios, nomes de arquivo e IDs novos de produto e recurso. Preservar IDs já contratados. JSON usa camelCase em português sem acento, SQL snake_case, tipos e componentes PascalCase. A unidade de organização é o caso de uso. Extrair capacidade comum somente com consumidores e invariantes coincidentes. [PENDENTE-CODIGO]

| Raiz relativa planejada | Responsabilidade exclusiva | Entrega |
|---|---|---|
| `contratos/http/v1/` | Descrição de consumo, formato e erros | OpenAPI para geradores e portal |
| `src/dominio/`, `src/aplicacao/` | Decisões puras e coordenação por portas | Worker |
| `src/worker/` | HTTP, autenticação, relógio, D1, verificadores, provedores | serviço isolado por ambiente |
| `src/sdk/` | transporte, validação e projeções públicas | pacote navegador |
| `src/ui/`, `src/portal/`, `src/admin/` | componentes, jornadas e permissões de apresentação | entradas web separadas |
| `src/site/`, `docs/` | apresentação pública e guias selecionados | HTML estático em `/` e `/docs/` |
| `config/`, `migracoes/d1/` | parâmetros por contexto e alterações numeradas de banco | subconjunto por destino |
| `constructor/`, `testes/` | auditoria, protótipos, fixtures e ensaios | internos |
| `dist/{sdk,worker,web}/` | saídas independentes recriáveis | publicar só a raiz de cada alvo |

**AR3.** Configuração DEVE resolver Global → Sessão → Execução. Global fixa ambientes, origens HTTPS exatas, emissores, políticas, limites e recursos permitidos. Sessão restringe por identidade verificada, função e vínculos. Execução seleciona produto, operação e prazo dentro dessa interseção. Tema local não altera autorização. Campos desconhecidos em configuração de segurança, origem ausente, fuso inválido ou combinação não homologada bloqueiam a capacidade antes da ativação. Segredos somente por referência a binding privado. Para desenvolvimento, usar o contrato dev-live da governança com configuração central de host, porta, protocolo, proxy e recarga. [PENDENTE-CODIGO]

## Versões e leitores

**AR4.** Arquivos de intercâmbio do catálogo e da configuração DEVEM ser JSON UTF-8, sem chaves repetidas, com `tipo` (catalogo ou configuracao), `formato` (inteiros maior e menor separados por ponto), `produto`, `ambiente`, `revisao` inteira positiva, `geradoEm` UTC, `requer` (capacidades distintas) e `dados`. A partir de 1.0, cada tipo DEVE ter schema imutável por versão antes da primeira emissão. A versão do leitor, o formato, a revisão dos dados, a versão aceita da oferta, a migração SQL, o HTTP e a versão SemVer do pacote são eixos independentes. [PENDENTE-CODIGO]

| Entrada → leitor | Resultado exigido |
|---|---|
| 1.0 → 1.1 | Validar 1.0, converter em memória com defaults neutros, conservar original e comparar decisão |
| 1.1 → 1.0 | Aceitar somente extensão opcional em `dados.extensoes` sem efeito decisório, se requisitos compreendidos. Preservar na regravação ou impedir escrita |
| 2.0 → 1.x ou requisito desconhecido | Recusar antes de gravar com `formato_incompativel`, indicar leitor mínimo |
| Ausente, truncado, duplicado ou digest divergente | Quarentena sem aplicação parcial, restaurar último conjunto íntegro autorizado |
| Arquivo legado sem versão | Sem legado comprovado. Exigir identificador inequívoco, conversor e fixture antes de admitir |

**AR5.** Cada ruptura DEVE introduzir leitor novo antes do escritor, conversor determinístico por par adjacente, corpus de arquivos anteriores, validação de equivalência e caminho de restauração. Conservar conversores das versões emitidas. Ensaiar ida e volta onde reversível e bloquear perda silenciosa. Não remover leitor até migração comprovada de todos os consumidores afetados. Manifesto separado vincula caminho relativo, mídia, tamanho em bytes, SHA-256 dos bytes distribuídos, revisão fonte, destino e versão. Verificar origem confiável antes do digest. [PENDENTE-CODIGO]

## Persistência e falhas

**AR6.** No mesmo banco por ambiente, a aplicação DEVE separar entrada durável e aplicação do efeito. Primeiro autenticar a entrega e registrar a chave única de E1. Confirmar ao provedor apenas após persistência. Na segunda transação, condicionar inserção do efeito, concessão, incremento de revisão e conclusão do evento à mesma transição válida. Usar instruções preparadas e lote transacional do D1. Uma atualização de zero linhas não lança erro por si só. Vincular cada escrita posterior ao efeito recém-admitido ou abortar o lote por restrição, verificando o resultado. Nunca manter uma transação durante HTTP externo. [PENDENTE-CODIGO]

**AR7.** O adaptador DEVE correlacionar `ambiente + provedor + conta + cobranca + produto + titular + recurso + periodo + tipoEfeito`. Normalizar confirmação e liquidação no mesmo efeito de crédito. Estorno referencia a origem. Sem ordem autoritativa, buscar situação no provedor ou manter pendência. Datas de entrega, isoladamente, não ordenam alterações. Para intenção externa salvar referência antes da chamada. Após timeout, consultar pela referência antes de autorizar qualquer repetição. Um cancelamento HTTP do navegador não garante reversão no banco. [PENDENTE-CODIGO]

**AR8.** D1 DEVE ter índices por (ambiente, produto, titular, recurso, fim), (estado, proximaTentativa, id) e unicidade das chaves de entrega, efeito, vínculo e consumo de prova. Calendário requer fuso IANA, âncora original e regra explícita de mês curto. Exemplo de política permitida para dia 31 com ajuste ao último dia e retorno à âncora em março. Migração aditiva precede troca de leitores. Retirar coluna somente depois de conferir contagens, vínculos e decisões e testar restauração em destino isolado. [PENDENTE-CODIGO]

**AR9.** A integração de identidade DEVE distinguir validação local, consulta de revogação e vínculo. Para Livra.me, o atraso de detecção mais cache e validade residual não excede 300 s. Se a fonte de revogação estiver indisponível além do orçamento, retornar indisponibilidade. Proibir uso de token de acesso Google como token ID Firebase. A API administrativa exige público próprio, escopos por produto e ação, reautenticação para I3 e auditoria com motivo. Impedir acesso direto do suporte a estorno e concessão. [PENDENTE-CODIGO]

A hipótese operacional considera [transações e limites de cancelamento do D1](https://developers.cloudflare.com/d1/worker-api/d1-database/), [revogação Firebase](https://firebase.google.com/docs/auth/admin/manage-sessions) e [entrega fora de ordem](https://docs.stripe.com/webhooks). A última referência é ilustrativa. A decisão inicial segue MP1. A contratação comercial e a homologação externa continuam pendentes.

## Inventário de terceiros

**AR10.** Cada integração, serviço externo, ferramenta participante e biblioteca direta DEVE aparecer no [mapa dos serviços](../docs/integracao/terceiros.md), com finalidade em linguagem comum, etapa, dados acessados, alcance, limites e estado por ambiente. Mostrar os caminhos de dados em fluxos legíveis sem scripts externos e manter explicação textual. Para cada credencial ou referência protegida, o [guia de segurança](../docs/operacao/seguranca.md) distingue nome, custódia, permissões, exposição, revogação aplicável e risco residual, sem valores utilizáveis. A revisão de mudanças confere o inventário contra dependências, vínculos e comportamento observado. O lock identifica dependências transitivas. Integrações propostas não comprovam proteções implantadas. [22a4361]

## Checkout Pro

**MP1.** Estratégia A. A primeira integração DEVE usar Mercado Pago Checkout Pro hospedado, um recebedor pessoa física para os produtos próprios, Brasil, canal web, BRL, referência USD opcional conforme P2.1, Pix comum ou crédito à vista conforme P2–P3. Aceitar mensal e anual com renovação manual, novo aceite e pagamento após vencimento. Cancelar não revoga o período pago. Preservar domínio, SDK, contratos e chaves por produto, ambiente, provedor e conta. Nenhum segundo conector, débito automático ou roteamento ativo. Reavaliar Efí e Stripe por elegibilidade, conversão, recusas, abandono, custo efetivo e suporte. [PENDENTE-CODIGO]

**MP2.** O serviço privado de teste DEVE emitir preferência de uma unidade com referência opaca à intenção persistida, preço aceito, BRL, meio limitado, uma parcela e expiração. Usar credencial de teste e vendedor esperado. Retornar só init_point HTTPS brasileiro validado contra origem, caminho e ID da preferência. Na repetição autorizada reconstituir o mesmo destino até a expiração. Em resultado incerto manter pendência sem novo POST. Isolar segredos do Worker público, SDK, banco e logs. [PENDENTE-CODIGO]

**MP3.** Para payment, o adaptador DEVE verificar assinatura oficial, identificador e tempo, consultar o pagamento na API e correlacionar P4. Somente approved integral em teste inicia o período em date_approved, com fim por C3. Estorno integral ou chargeback confirmado revoga só a origem. Pagamento ambíguo, divergência, duplicidade financeira ou estorno parcial exigem revisão sem crédito novo. Conciliar inclusive sem entrega por E3. Comprovar externamente vendedor e comprador de teste distintos, tarifa, crédito, Pix, recusa, perda de entrega, reentrega e estorno antes de ativar. Produção requer decisão própria. [PENDENTE-CODIGO]
