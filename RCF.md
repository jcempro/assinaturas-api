<!-- Gestor de assinaturas e benefícios multiproduto | RCF autônomo | Origem FT-011, 20/12/2026 | Licença não definida -->
# RCF do gestor de assinaturas e benefícios multiproduto

**Especificação em revisão · 20/12/2026 · Consumo v1 · FT-001 / FT-002**

Uma pessoa paga, por exemplo, a anuidade de um produto, usa outro gratuitamente e recebe um benefício temporário em um terceiro. O gestor responde, para o produto e a pessoa autenticada, **qual acesso está confirmado, por qual motivo e até quando**. O portal reúne a gestão dessas relações. Cada aplicativo conserva seus dados de negócio, sua interface e a execução de suas funções.

Este repositório contém a especificação do gestor. O marcador `[PENDENTE-CODIGO]` identifica obrigação sem implementação comprovada. Este texto não atesta operação, contratação ou homologação. As referências comerciais e os dados das telas são exemplos.

### Módulos normativos

- Para desenho técnico, persistência, arquivos e leitores, aplicar [Arquitetura](_RCF/arquitetura.md) com §§1–7 e 10.
- Para integrar um aplicativo, aplicar [Consumo](_RCF/consumo.md) e [OpenAPI v1](contratos/http/v1/openapi.json) com §§3, 7 e o perfil selecionado.
- Para projetar interfaces, aplicar [Experiência](_RCF/experiencia.md) com §9 e as restrições do perfil.
- Para lançamentos e conteúdo, aplicar [Distribuição](_RCF/distribuicao.md) com §§9–11. Para monitorar riscos e contratos externos, aplicar [Auditoria mensal](_RCF/auditoria.md).

Regras de negócio residem nesta raiz. Módulos especializam por cenário. Contratos de máquina fixam estrutura e tipos. Divergência bloqueia a operação afetada até conciliação. Exemplos não criam políticas.

## 1. Escopo e decisões

**G1.** O gestor DEVE atender vários produtos com um catálogo versionado, identidade verificável, cobrança externa, concessão de direitos, reciprocidade, consulta por API, portal do cliente e administração restrita. O repositório próprio reúne contratos, SDK, interfaces, Worker, migrações e testes, com artefatos separados. A adoção por um aplicativo não exige acesso ao repositório, ao D1 ou aos dados de outros produtos. [PENDENTE-CODIGO]

**G2.** São obrigatórios o isolamento entre titulares e produtos, a UI integralmente client-side, HTML semântico, TypeScript estrito, TSX e SCSS, a API em Cloudflare Workers com D1 no plano gratuito e a prioridade a bibliotecas abertas seguras e mantidas. O projeto DEVE distinguir essas condições de preferências técnicas e exemplos comerciais. Dentro delas, alternativas são admitidas mediante evidência de funcionamento, acessibilidade, segurança, custo e manutenção. Mudar uma condição obrigatória exige revisão expressa deste RCF antes da adoção. [PENDENTE-CODIGO]

**G3.** Neste RCF, DEVE indica obrigação, NÃO DEVE indica proibição, DEVERIA indica preferência justificadamente substituível e PODE indica opção. Regras gerais de proteção e concessão prevalecem sobre configuração de produto. A oferta vigente no aceite rege o contrato do titular. Uma mudança posterior DEVE declarar efeitos, transição e reversão. Ausência de política impede apenas a operação que dela depende. [PENDENTE-CODIGO]

## 2. Catálogo e direitos

**C1.** Cada produto DEVE ter identificador estável, responsável, ambientes, origens, emissores de identidade, públicos autorizados, canais, recursos e políticas de concessão. Um plano agrupa recursos. Uma oferta associa a versão de um plano a moeda, preço, período, renovação, meios permitidos, condições de encerramento e identificadores externos. Diferenciar compra única, prazo determinado, renovação automática e renovação manual. Validar configuração e unicidade antes de publicar. [PENDENTE-CODIGO]

**C1.1.** Cada produto DEVE definir e publicar seu próprio catálogo de planos, inclusive gratuito, sem quantidade, nomes, periodicidades ou condições herdadas obrigatoriamente de outro produto. A identidade do plano é o par `(produto, plano)`. Oferta e versão são subordinadas a esse par. O mesmo produto admite vários planos simultâneos e o mesmo plano admite ofertas distintas por período, sem obrigar paridade de preço ou condições entre produtos. Preço, país, moeda, canal, elegibilidade, franquias, recursos, benefícios, reciprocidade, experiência gratuita, formas de pagamento, renovação, acumulação e vigência são configuráveis por produto e plano. Um modelo reutilizável DEVE ser versionado e adotado explicitamente por cada produto. [PENDENTE-CODIGO]

**C1.2.** A administração DEVE permitir rascunho, simulação, comparação entre versões, validação, publicação com data de início e retirada de oferta por produto. Rejeitar condições conflitantes para a mesma seleção. A interface exige escolha explícita entre ofertas elegíveis distintas. Retirar uma versão impede novas contratações nessa versão, preservando a referência dos contratos existentes. Proibir substituição automática pelo plano homônimo de outro produto. [PENDENTE-CODIGO]

**C2.** A contratação DEVE fixar produto, titular vinculado, oferta e versão no servidor antes do checkout. Apresentar preço final, moeda, periodicidade, eventual renovação automática, próxima cobrança conhecida, condições de cancelamento e duração. Guardar referência opaca ao aceite. Mudança de valor ou plano requer política explícita de vigência, proporcionalidade e consentimento. Impedir assinatura duplicada por repetição de clique ou retorno do checkout. [PENDENTE-CODIGO]

**C3.** Cada concessão DEVE identificar produto, titular pseudonimizado, recurso, origem, evento efetivador, regra aplicada, início e fim exclusivo em UTC. Início efetivo exige confirmação da origem. Fim aberto só para licença expressamente permanente, se o contrato do produto a admitir. Usar o período confirmado pelo provedor ou o calendário contratado com fuso e regra de fim de mês. Nunca converter mensalidade em 30 dias ou anuidade em 365. [PENDENTE-CODIGO]

**C4.** O gestor DEVE decidir por recurso. Considerar somente concessões efetivadas e vigentes em `inicio ≤ agora < fim`, sem revogação efetiva. Concessões independentes coexistem. Remover uma origem preserva as demais. A combinação padrão de permissões explícitas é a união, sem somar prazos ou quotas. Exigir política versionada para qualquer limite, acúmulo ou precedência diferente. Um pacote multiproduto exige lista explícita de recursos por produto e vínculo comprovado em cada um. [6f999f1]

| Ocorrência | Efeito exigido |
|---|---|
| Pedido criado, checkout aberto ou autorização de débito | Aguardar confirmação da cobrança |
| Pagamento confirmado e contrato elegível | Conceder uma vez o intervalo correspondente |
| Renovação confirmada antecipadamente | Registrar cobertura futura sem interromper a atual |
| Cobrança recusada ou vencida | Não estender prazo. Preservar período já pago |
| Cancelamento ao fim do ciclo | Encerrar renovações e respeitar o fim confirmado |
| Estorno, disputa ou reversão | Aplicar a política da oferta à origem afetada, registrar motivo e reconciliar o resultado |
| Evidência contraditória ou insuficiente | Suspender nova decisão sobre a origem incerta, sem declarar inadimplência |
| Restabelecimento comprovado | Recalcular os direitos a partir dos eventos válidos, sem novo crédito indevido |

**C5.** O resultado DEVE ser reprodutível para os mesmos eventos, política e instante. Corrigir por evento compensatório rastreável. Preservar histórico dentro da retenção aprovada. Calcular expiração na leitura, inclusive na fronteira exata, sem tarefa individual agendada. Distinguir cobertura ausente, futura, expirada e revogada apenas com evidência suficiente. [PENDENTE-CODIGO]

## 3. Identidade, acesso e privacidade

**I1.** O Worker DEVE autenticar cada operação privada. Para Firebase, validar token de identidade, assinatura com chave autorizada, emissor, audiência, expiração, sujeito e política de revogação. Isolar ambientes e projetos. Resolver o sujeito pela combinação de emissor, projeto e identificador validado. Verificação local de assinatura isolada não comprova ausência de revogação. Definir e testar a janela máxima de revogação antes de habilitar cada produto. [PENDENTE-CODIGO]

**I2.** Portal e aplicativos DEVEM iniciar sessões independentes. Vincular identidades diferentes somente mediante ação explícita e prova de posse dos dois acessos, com desafio curto, restrito ao destino e consumido uma vez. Impedir tomada de vínculo já ocupado. Nunca fundir contas por nome, e-mail, CPF, URL ou dado indicado pelo navegador. Prever recuperação, troca de dispositivo, desvinculação e exclusão sem confundir essas ações com cancelamento financeiro. [PENDENTE-CODIGO]

**I3.** A autorização DEVE conferir titular, produto, recurso, função e ambiente a cada leitura e mutação, inclusive em exportações, listagens e suporte. O cliente acessa os próprios dados. O operador atua apenas nos produtos e funções atribuídos. Separar suporte, operação financeira e administração. Exigir autenticação reforçada e justificativa auditável para concessões excepcionais, estornos, alteração de permissões e vínculo. Uma intervenção manual nunca simula pagamento. [PENDENTE-CODIGO]

**I4.** O serviço DEVE limitar os dados à finalidade demonstrada, separar identidade e registros comerciais, documentar base aplicável, retenção, descarte, recuperação, fornecedores, atendimento e incidentes. Hospedar coleta de dados de pagamento no provedor habilitado. Excluir números de cartão, códigos de segurança, credenciais de terceiros, simulações dos produtos e conteúdo de publicações dos registros do gestor. Segredos ficam no ambiente protegido do Worker. Remover tokens, corpos sensíveis e identificadores diretos de logs, URLs e diagnósticos. [PENDENTE-CODIGO]

## 4. Pagamentos e custo por oferta

**P1.** O gestor DEVE separar meios e provedores por adaptadores com capacidades declaradas por país, moeda, conta, canal e periodicidade. Prever cartão de crédito, Pix, Pix Automático e boleto. Habilitar somente combinações testadas e permitidas. O provedor processa o pagamento. A API cria a contratação autorizada, correlaciona os eventos, acompanha a vigência e oferece gestão segura. Na primeira fase, aplicar [MP1–MP3](_RCF/arquitetura.md#checkout-pro). [PENDENTE-CODIGO]

| Meio | Comportamento a validar | Preferência inicial para ofertas de baixo valor |
|---|---|---|
| Cartão de crédito | À vista por período. Recorrência autorizada e retentativas em fase futura | Avaliar primeiro para mensal e anual |
| Pix comum | Nova confirmação pelo pagador a cada cobrança | Avaliar primeiro no anual |
| Pix Automático | Autorização bancária, elegibilidade, limites e confirmação de cada débito | Avaliar no anual e liberar outros ciclos se sustentáveis |
| Boleto | Emissão periódica possível, quitação pelo pagador e confirmação posterior | Avaliar prazos e custo antes de oferecer |

**P2.** A política comercial DEVE comparar valores na mesma moeda de liquidação. Para preço positivo, calcular custo total por recebimento e taxa efetiva = custo total / valor bruto. Somar parcela fixa, percentual, mínimos, conversão, recorrência e demais encargos aplicáveis conforme a tabela contratada, sem duplicidade. Registrar moeda, fonte, data, vigência, promoções e custo após promoção. Usar unidades monetárias exatas e arredondamento do contrato. A referência de preço do aplicativo não substitui a cotação de liquidação. [PENDENTE-CODIGO]

Exemplo hipotético, sem representar tarifa real. A taxa fixa de R$ 2 sobre R$ 10 consome 20%. Sobre R$ 60 consome 3,33% após arredondamento. Uma tarifa exclusivamente percentual de 10% custa menos no primeiro caso e mais no segundo. Cartões também admitem parcela fixa. Com essas duas tarifas, a igualdade ocorre em R$ 20.

**P3.** A autorização de cada meio DEVE depender do custo máximo ou líquido mínimo aprovado para a oferta, considerando também prazo de recebimento, risco e conveniência. Permitir, por exemplo, Pix apenas no plano anual. Sem dados suficientes ou tarifa válida, manter a combinação em avaliação. Explicar indisponibilidade antes do aceite e preservar contratos anteriores. Não impor preço, percentual, fornecedor ou restrição de Pix universais. [PENDENTE-CODIGO]

**P4.** Preferir checkout hospedado e, em fase futura de débito automático, recorrência nativa. O gestor DEVE distinguir autorização, criação da cobrança, pagamento, disponibilidade do saldo e encerramento. Mapear por provedor qual evento e estado efetivam cada direito. Validar conta receptora, ambiente, referência da contratação, cobrança, valor, moeda, produto e período contra dados sob controle do serviço. Um comprovante enviado pelo cliente, uma URL de sucesso ou uma autorização de Pix Automático nunca libera acesso. [PENDENTE-CODIGO]

## 5. Atualização por eventos

**E1.** Cada notificação recebida por webhook DEVE ser autenticada pelo método oficial do provedor, incluindo corpo original quando exigido. Rejeitar origem ou ambiente incompatível. Persistir registro mínimo durável e deduplicado antes da confirmação de recebimento. Separar duplicidade de entrega, identificada por provedor, conta, ambiente e evento, de duplicidade do efeito, identificada pela ocorrência financeira, recurso, período e tipo de efeito. Confirmação e liquidação da mesma cobrança geram uma concessão. [PENDENTE-CODIGO]

**E2.** A aplicação DEVE atualizar evento, concessão e revisão de modo atômico, com restrições de unicidade e escrita condicional. Reprocessar interrupções a partir do último estado durável. Eventos antigos não reabrem contratos encerrados. Em conflito de ordem, usar versão ou estado autoritativo do provedor. Se persistir dúvida, registrar pendência e reconciliar. Não repetir criação de cobrança às cegas após perda da resposta. [PENDENTE-CODIGO]

**E3.** A conciliação DEVE cobrir notificações perdidas, inclusive a primeira, por janelas incrementais sobrepostas, cursor durável e paginação limitada quando disponíveis. Alternativamente, verificar cobranças esperadas, vencimentos próximos e operações pendentes por índice. Usar retentativas com intervalo crescente e limite, respeitar restrições do provedor e encaminhar falhas persistentes à revisão. Definir frequência pela tolerância ao atraso, risco e cota medida. Não consultar o processador a cada acesso nem varrer toda a base por usuário. [PENDENTE-CODIGO]

## 6. Reciprocidade e benefícios

**B1.** Cada política DEVE declarar produto, plano elegível, ação voluntária, evidência confiável, autoridade verificadora, validade, consumo único, limite por titular, duração, recurso, acumulação, prevenção de abuso e tratamento de revogação. A plataforma DEVE admitir diferentes verificadores sem exigir que todos os produtos os adotem. Regra ausente, sem permissão ou sem prova suficiente permanece desativada. [PENDENTE-CODIGO]

| Modalidade disponível para configuração | Evidência mínima | Proteção |
|---|---|---|
| Publicação incentivada | Rede e formato aprovados, publicação original pública, autoria autorizada, data, desafio, link, texto e mídia correspondentes | Confirmar pela API oficial no ato, consumir desafio e objeto canônico, descartar conteúdo |
| Indicação por ativação | Convite opaco válido, consentimento e evento de ativação verificável do indicado | Impedir autoindicação, reatribuição e múltiplo resgate da mesma conversão |
| Participação ou tarefa verificável | Evento autenticado de sistema autorizado e critério objetivo de conclusão | Não aceitar clique local, captura de tela ou autodeclaração como prova |
| Cupom, campanha ou cortesia | Emissão autorizada, elegibilidade, prazo e saldo disponíveis | Registrar origem distinta de pagamento e consumir limite atomicamente |

**B2.** Antes de habilitar um verificador, o operador DEVE comprovar permissão para a campanha, acesso gratuito suficiente, identidade, consentimento, privacidade e confiabilidade da evidência. A falha de um canal preserva os demais e o acesso gratuito aplicável. A plataforma não publica automaticamente, não raspa conteúdo e não condiciona a franquia básica à divulgação. [PENDENTE-CODIGO]

**B3.** O gestor DEVE registrar desafio vinculado ao titular, produto, política, destino, emissão e validade. Ao aceitar uma prova, conferir sessão, prazo, objeto, consumo prévio e conflito com benefício ativo na mesma operação atômica. Emitir recibo opaco com início e fim. Reenvio da mesma operação retorna o resultado anterior, inclusive após interrupção, sem prorrogar prazo. Impedir corrida entre dispositivos e contas sociais. [PENDENTE-CODIGO]

## 7. Dados privados e API

**D1.** O Cloudflare D1 DEVE persistir o catálogo, os vínculos, as assinaturas, os eventos e os direitos. O acesso ocorre pelo Worker com vínculo de recurso limitado ao ambiente. O esquema lógico abaixo admite outras divisões físicas que comprovem invariantes equivalentes. [6f999f1]

| Conjunto | Identidade e relação obrigatória |
|---|---|
| Produtos, planos, ofertas, políticas | Chaves por produto, versões imutáveis após aceite, integridade entre versão, recurso e condição |
| Titulares e vínculos | Referência interna opaca e identidade validada por emissor, ambiente e projeto. Associação por produto |
| Assinaturas e cobranças | Contrato associado ao titular e à oferta aceita. Referências do provedor separadas por ambiente e conta |
| Eventos e processamento | Unicidade da entrega e do efeito, instante de ocorrência e recepção, estado, cursor, erro sanitizado e próxima tentativa |
| Direitos e recibos | Titular, produto, recurso, origem, versão, intervalo, revisão e eventual revogação |
| Evidências e auditoria | Referência mínima da prova, chave de consumo, validade, ator, ação e motivo, com retenção limitada |

**D2.** O esquema DEVE impedir referências cruzadas entre produtos. Usar chaves compostas, restrições e índices para consulta por titular e produto, vencimentos, identificadores externos e pendências. Medir linhas lidas e escritas com dados representativos, inclusive manutenção de índices. Migrar por versão com validação de integridade, cópia protegida, ensaio de restauração e reversão compatível. Isolar teste e produção. Dados persistidos não são arquivos públicos. [PENDENTE-CODIGO]

**D3.** Dados de negócio DEVEM ser consumidos por API versionada e, para integração web, SDK TypeScript com tipos derivados do mesmo contrato. Proibir SQL, credenciais de banco ou armazenamento genérico expostos ao navegador. Cada produto acessa apenas seus recursos e os direitos do titular autorizado. Listagens usam cursor estável, limites e seleção mínima de campos. A API administrativa tem autenticação, permissões e trilha próprias. [PENDENTE-CODIGO]

### Contrato HTTP v1

**A1.** A API DEVE publicar um contrato legível por máquina, preferencialmente OpenAPI, com esquemas de entrada, saída, autenticação, erros, tamanhos, duração, paginação e compatibilidade. A base de produto é `/v1/produtos/{produto}`. O identificador de rota apenas seleciona o contexto. A autorização decorre da sessão e do vínculo permitido pelo servidor. [dec5b5a]

| Método e caminho relativo à base | Entrada e resultado |
|---|---|
| `GET /planos` | Catálogo exclusivo do produto com versões, moeda, valores, períodos, recursos, limites, meios e elegibilidade. Separar ofertas públicas das pessoais. Vazio não herda catálogo global |
| `GET /direitos` | Sem UID ou preço informado pelo cliente. Retorna a decisão por recurso do titular atual, validade e revisão |
| `POST /desafios` | Rede, formato e código. Registra o desafio e devolve referência, emissão e expiração do servidor |
| `POST /provas` | Desafio e referência canônica. Verifica evidência, retorna resultado e, se concedido, recibo e vigência |
| `POST /contratacoes` | Portal autenticado. Plano, oferta e versão. Revalida elegibilidade e devolve referência de checkout autorizado |
| `GET /assinaturas` | Portal autenticado. Contratos próprios, período, renovação, situação e ações permitidas |
| `POST /assinaturas/{id}/cancelamento` | Portal autenticado. Confirma intenção, registra pedido e distingue solicitação de encerramento efetivo |

**A2.** Para operações privadas, o cliente DEVE enviar `Authorization: Bearer` com token de identidade aceito, HTTPS sem redirecionamento e `X-Request-Id` imprevisível por tentativa. Mutações exigem `Idempotency-Key` por intenção, vinculada a ambiente, produto, titular, operação e conteúdo. Conteúdo divergente com a mesma chave retorna conflito. Em repetição legítima, preservar o efeito e correlacionar a nova resposta. Revalidar escopo antes de devolver resultado anterior. Webhooks usam rota separada por provedor e autenticação de E1. [PENDENTE-CODIGO]

**A3.** Respostas privadas DEVEM usar JSON, `Cache-Control: no-store`, CORS limitado a origens aprovadas e correlação com a requisição. Recusar redirecionamento, origem inesperada e versão incompatível. Usar 200 para consulta conclusiva, 201 para criação, 202 para pendência sem liberação, 400 para entrada inválida, 401 para autenticação inválida, 403 para acesso vedado, 404 para recurso não localizado, 409 para conflito, 429 para limite e 503 para indisponibilidade. Erros trazem código estável, correlação e orientação de repetição sem expor outros titulares. [PENDENTE-CODIGO]

**A4.** O SDK DEVE validar esquema, produto, correlação, ordem da revisão e validade. Cancelar operações em troca de sessão e descartar respostas obsoletas. Respeitar `Retry-After`, limitar tentativas e repetir automaticamente somente leituras transitórias dentro do orçamento. O cliente não decide preço, confirmação financeira ou concessão. Uma versão incompatível exige nova rota principal, testes de coexistência e transição documentada por consumidor. [PENDENTE-CODIGO]

## 8. Perfil inicial do Livra.me

**L1.** O produto `livrame` DEVE preservar login Google via Firebase Authentication Spark e a franquia local de três cálculos bem-sucedidos por hora e sete por 24 horas, em janelas móveis por UID, instalação e origem. O gestor não recebe dados das simulações nem controla essa franquia. Ofertas independentes de referência de USD 2 mensais e USD 12 anuais concedem cálculos ilimitados durante vigência paga confirmada. Preço de referência não determina moeda ou valor liquidado. Os demais produtos definem políticas próprias. [PENDENTE-CODIGO]

**L2.** No Livra.me, somente publicação pública voluntária comprovada DEVE habilitar o bônus. Exigir código local imprevisível de ao menos 128 bits registrado previamente, desafio único com prazo de 30 minutos e invalidação do anterior. Conferir autoria social vinculada, publicação entre emissão e verificação, URL exata, código isolado e mídia. Consumir o objeto canônico uma vez e impedir nova concessão ao titular por 240 horas contínuas, inclusive entre redes. Não acumular, monitorar nem revogar pela remoção posterior do post. Nova concessão exige novo desafio e nova publicação. Nenhuma rede, indicação ou atividade educativa fica habilitada por este documento. [PENDENTE-CODIGO]

**L3.** O contrato de `GET /v1/produtos/livrame/direitos` DEVE retornar versão, produto, requisição, revisão monotônica por titular e produto, tempo de verificação, limite de atualidade e estados independentes de assinatura e bônus. Cada estado pertence a `ativo`, `ausente`, `futuro`, `expirado`, `revogado` ou `nao_confirmado`. Exigir intervalo para direito ativo, plano `mensal` ou `anual` para assinatura ativa e recibo para bônus ativo. As rotas de reciprocidade deste perfil são `POST /v1/produtos/livrame/desafios` e `POST /v1/produtos/livrame/provas`. A revisão aumenta a cada alteração relevante. A passagem do tempo também exige recalcular vigência. [PENDENTE-CODIGO]

Exemplo sintético da resposta atual para uma assinatura anual, sem bônus. A forma inicial, sem `recursos`, permanece coberta por HTTP6. Os instantes ilustram o formato e não fixam o prazo operacional de atualização.

```json
{
  "versao": 1,
  "produto": "livrame",
  "requisicao": "8b8f2530-14a7-4b86-84cb-743be32370ac",
  "revisao": 7,
  "verificadoEm": "2026-12-20T16:00:00Z",
  "validoAte": "2026-12-20T16:01:00Z",
  "recursos": [
    {
      "recurso": "calculos",
      "estado": "ativo",
      "origens": [
        {
          "tipo": "assinatura",
          "referencia": "origem_7",
          "inicio": "2026-12-01T12:00:00Z",
          "fim": "2027-12-01T12:00:00Z"
        }
      ]
    }
  ],
  "assinatura": {
    "estado": "ativo",
    "plano": "anual",
    "inicio": "2026-12-01T12:00:00Z",
    "fim": "2027-12-01T12:00:00Z"
  },
  "bonus": { "estado": "ausente" }
}
```

**L4.** A prioridade DEVE ser assinatura válida, bônus válido e franquia local. Não consumir saldo nem renovar bônus durante vigência paga. Exigir consulta online nova antes de cada resolução paga e revalidação antes da entrega se a prova vencer em voo. O limite é o menor entre fim do direito e validade da resposta, com propagação de revogação homologada em até 300 s. Meta de até 32 KiB transferidos, resposta limitada a 64 KiB e operação em até 10 s, inclusive em teste de rede lenta. Falha significa “Direito não confirmado”. Oferecer nova tentativa ou escolha do gratuito, sem débito silencioso. Offline, somente sessão restaurada válida admite franquia ou bônus anterior com tempo ainda confiável. [PENDENTE-CODIGO]

## 9. Portal, administração e implementação

**U1.** O portal DEVE permitir escolher produto, comparar somente ofertas elegíveis, identificar acesso atual, origem do benefício, período, próxima cobrança conhecida e renovação. Separar contratação, confirmação, gestão, cancelamento e exercício dos direitos sobre dados. Mostrar a consequência de cada ação antes de confirmar, preservar o contexto ao voltar e oferecer acompanhamento de pendências sem reenviar uma compra. Exibir recibos e histórico mínimo apenas ao titular autenticado. [PENDENTE-CODIGO]

**U2.** O painel administrativo DEVE mostrar o produto e o ambiente ativos em qualquer ação, restringir a seleção às permissões do operador e oferecer configuração, prévia, auditoria, busca paginada, tratamento de divergências e acompanhamento das cotas. Exigir confirmação para efeitos financeiros, destrutivos ou coletivos. Disponibilizar simulação com dados fictícios isolados e impedir que o modo de teste conceda direitos reais. [PENDENTE-CODIGO]

**U3.** As duas interfaces DEVEM executar integralmente no navegador, com HTML estático, TypeScript estrito, componentes TSX e SCSS modular. Usar Preact e Vite como primeira escolha, com verificação de tipos separada. Otimizar conteúdo inicial, dividir recursos por rota e carregar autenticação, gráficos, ajuda e integrações sob demanda. Não depender de renderização por servidor. Nenhuma decisão privilegiada, chave privada ou regra de autorização fica confiada à UI. [PENDENTE-CODIGO]

**U4.** A interface DEVE começar pelas telas pequenas, em português do Brasil, tema claro inicial e escuro opcional, escolha persistida conforme preferência autorizada. Compartilhar componentes de navegação, campos, tabelas, diálogos, avisos, ícones e estados de espera, vazio, erro, êxito e confirmação. Exigir WCAG 2.2 AA, rótulos visíveis, ajuda por toque e teclado, foco previsível, avisos acessíveis, ícones com texto equivalente e redução de movimento. Preservar espaço no carregamento, evitar progresso fictício e testar leitor de tela, zoom de 200%, larguras de 320 a 1440 px, rotação e rede lenta. [PENDENTE-CODIGO]

**U5.** Bibliotecas prontas, mantidas, seguras e de código aberto DEVEM ter prioridade sobre implementação própria, sobretudo para identidade, SDKs de pagamento, validação de webhooks, contratos, componentes acessíveis, ícones SVG, internacionalização, valores monetários, datas e testes. Avaliar primeiro o SDK oficial compatível e as bibliotecas estabelecidas do ecossistema Preact. Verificar licença, procedência, manutenção recente, vulnerabilidades, integridade, dependências transitivas, suporte a Workers e impacto no pacote. Fixar versões e testar atualizações. Não entregar SDK de servidor ao navegador. [PENDENTE-CODIGO]

**U6.** Na ausência de opção adequada, o projeto DEVE registrar a lacuna e as alternativas avaliadas, preferir adaptador mínimo para a API oficial e testar o contrato. Não criar protocolos próprios de autenticação ou criptografia. Separar UI, API, SDK, contratos, testes e migrações. Validar configuração por ambiente, impedir alteração de permissões por parâmetros de sessão e gerar artefatos reproduzíveis sem documentação interna, fontes privadas ou segredos. Usar testes unitários e de integração e jornadas de navegador, com preferência por Vitest e Playwright. [PENDENTE-CODIGO]

## 10. Gratuidade e continuidade

**F1.** O gestor DEVE operar dentro dos planos gratuitos de Workers e D1, sem servidor próprio permanente ou serviço pago obrigatório para manter a gestão sem vendas. Registrar separadamente tarifas de transação, domínio e serviços opcionais. Nenhum módulo pode exigir contratação, cobrança por excedente ou mudança automática de plano. Funcionalidade incompatível com a gratuidade permanece inativa até alternativa comprovada ou nova decisão expressa. [PENDENTE-CODIGO]

**F2.** Antes de ativar um produto, o operador DEVE aferir os limites vigentes da conta, incluindo outros projetos e ambientes. Estimar e medir por operação requisições, CPU, subrequisições, linhas lidas e escritas incluindo índices, espaço por banco e total, repetições e picos. Somar volume de cada operação multiplicado por seu custo medido, acrescido de tarefas agendadas e margem justificada. Repetir com falhas e rajadas. O número de produtos isoladamente não comprova capacidade. [PENDENTE-CODIGO]

**F3.** O serviço DEVE limitar abuso por produto, conta e operação. Reservar margem para notificações financeiras e conciliação. Priorizar leituras indexadas, configuração pública cacheável por versão e ações explícitas. Não usar consultas contínuas de tela, gravação a cada leitura ou tarefas agendadas por assinante. Reduzir primeiro relatórios e rotinas adiáveis. Em esgotamento, sinalizar indisponibilidade, nunca confirmar evento perdido, preservar dados e recuperar pendências após restabelecimento. Testar falha compartilhada da conta mesmo com bancos separados. [PENDENTE-CODIGO]

**F4.** O operador DEVE monitorar atrasos, duplicações, rejeições, pendências, revogações e consumo com métricas agregadas e retenção limitada. Aprovar por produto os prazos de atualização e os objetivos de recuperação e perda máxima de dados antes da operação. Ensaiar indisponibilidade do provedor, perda de acesso, restauração, rotação de segredos, troca de adaptador e retirada de versão sem cobrança ou crédito duplicado. [PENDENTE-CODIGO]

## 11. Critérios de aceite

**T1.** Cada combinação de produto, oferta, canal e integração DEVE ser habilitada separadamente após evidência reproduzível. Executar os cenários abaixo com relógio controlado, dados sintéticos e ambientes isolados. Testes locais não comprovam homologação de conta, fornecedor, campanha ou operação de produção. [PENDENTE-CODIGO]

| Cenário | Resultado verificável |
|---|---|
| Produtos A e B possuem plano `pro`. A oferece mensal com cartão e B anual com Pix | Listagens distintas. A não aceita a oferta de B. Alterar ou retirar `pro` de A preserva B e contratos anteriores |
| Mesmo titular possui assinatura em A e bônus em B | Cada aplicativo consulta somente seu escopo. O portal agrega apenas vínculos comprovados |
| Troca de identificador, token de outro projeto, ambiente ou conta | Nenhuma leitura ou alteração cruzada. Credencial e dados privados ausentes dos logs |
| Webhook repetido, fora de ordem ou interrompido após gravação | Uma concessão por efeito. Evento antigo não ressuscita direito revogado. Retomada sem cobrança extra |
| Renovação antecipada, atraso, cancelamento e expiração | Períodos preservados em fim de mês, ano bissexto e instante exato do fim. Nova cobertura somente confirmada |
| Cartão com parcela fixa, Pix sujeito a mínimo e moedas diferentes | Comparação normalizada por oferta, bloqueio de condição sem tarifa e confirmação do preço efetivo |
| Mesma prova em dois dispositivos, contas ou redes | Um único resgate, recibo estável e nenhuma extensão indevida |
| Bônus e assinatura coexistentes, revogação de apenas uma origem | Direitos remanescentes preservados conforme a regra do produto |
| Catálogo vazio, sessão trocada, rede lenta, versão obsoleta, 429 ou 503 | Estado claro, sem autorização inferida, migração silenciosa ou duplicação |
| Restauração, incidente de credencial ou limite de cota | Isolamento comprovado, recuperação reconciliada e custo medido dentro da gratuidade |

## Referências de verificação

Estas fontes orientam a homologação. Tarifas, elegibilidade e cotas dependem da conta e da data. A documentação de um provedor não constitui escolha comercial.

- [Limites de Workers](https://developers.cloudflare.com/workers/platform/limits/), [limites do D1](https://developers.cloudflare.com/d1/platform/limits/) e [contabilização de uso](https://developers.cloudflare.com/d1/platform/pricing/).
- [Validação de identidade Firebase](https://firebase.google.com/docs/auth/admin/verify-id-tokens) e [separação de projetos](https://firebase.google.com/docs/projects/dev-workflows/general-best-practices).
- [Asaas · assinaturas](https://docs.asaas.com/docs/faq-assinaturas), [Pix Automático](https://docs.asaas.com/docs/faq-2) e [idempotência](https://docs.asaas.com/docs/como-implementar-idempotencia-em-webhooks).
- [Stripe · eventos de assinatura](https://docs.stripe.com/billing/subscriptions/webhooks) e [processamento de webhooks](https://docs.stripe.com/webhooks).
