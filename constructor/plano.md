<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · autoria e licença do produto não declaradas -->
<!-- Redação assistida por IA · FT-001 · revisão humana pendente -->
# Plano de implementação e aceite

A [auditoria](auditoria.md) registra a base. A especificação e os mockups pertencem à FT-001. As etapas abaixo detalham a FT-002. Cada avanço pressupõe autorização para a fase e evidência do antecessor indicado. A aprovação do desenho não autoriza cobrança ou contratação.

## Sequência e saídas

| Ordem | Depende de | Incremento verificável | Critério de saída |
|---|---|---|---|
| 1 | FT-001 validada e autorização nova | Separar manifesto privado e pacote, registrar licença, nomes e versões. Fixar Node, lock e CI | Instalação limpa sem publicar. Confirmar que check, test e build rodam verificações reais. Nenhum arquivo de governança no SDK |
| 2 | 1 | Validar OpenAPI e schemas de arquivo, gerar tipos e validadores, exemplos atuais e anteriores | Resolver todas as referências, rejeitar breaking changes em v1 e comparar fixtures por leitor. Testar enum desconhecido e entrada excedente |
| 3 | 2 | Cliente ESM e módulos de tipos e validação | Instalar tarball local em dois consumidores limpos. Typecheck e build sem dependência de UI ou Worker. Verificar encerramento de sessão durante resposta |
| 4 | 2 | Domínio, migrações D1, Worker, identidade e segurança | Ensaio de concorrência e isolamento do catálogo até as consultas. Provar rollback e restauração. Bloquear acesso cruzado |
| 5 | 4 | Cobrança e benefícios por adaptador em ambiente isolado | Reprocessar eventos sem crédito duplo, com falha entre persistência e efeito. Demonstrar reconciliação da primeira entrega ausente |
| 6 | 3, 4, 5 | Portal, administração, site e documentação | Ligar as jornadas aprovadas aos estados reais. Revisar WCAG, retorno, foco, idioma, matriz visual e orçamento de rede |
| 7 | 6 | Homologação e ensaio de entrega | Dois builds isolados, hashes, allowlist, ZIP por release, portal e migração reversível. Comprovar limites e recuperação |
| 8 | 7 e destino autorizado | Publicação limitada e operação acompanhada | Conferir digest remoto, links, versão do leitor, métricas e primeira reconciliação. Recuar diante de efeito duplicado, quebra de isolamento ou falha de recuperação |

## Matriz mínima de regressão

| Regras | Ensaio | Resultado para aprovação |
|---|---|---|
| C1–C5, D2 | Produtos com ID de plano igual, titulares distintos, troca de versão, ano bissexto, dia 31, instante final e concessão permanente | Sem herança de preço ou duração. União sem soma. Fim exclusivo. Plano antigo permanece recuperável |
| I1–I4, AR9 | Token expirado, outra audiência, vínculo ocupado, papel insuficiente, rotação, revogação e falha da fonte | Zero vazamento entre escopos ou em logs. Recusa segura. No Livra.me, propagação ≤300 s medida de ponta a ponta |
| P1–P4, E1–E3 | Assinatura de evento inválida, conta ou moeda incorreta, 50 reentregas, duas liquidações concorrentes, estorno e reordenação | Rejeitar origem indevida. Um único efeito válido por chave. Sem cobrança extra após timeout. Compensação identificável |
| B1–B3, L1–L4 | Dois dispositivos, objeto repetido, expiração aos 30 min, bloqueio antes e na fronteira de 240 h, sessão offline e relógio incerto | Um recibo por prova. Sem extensão em replay. Nenhum bônus indevido ou débito automático da franquia |
| HTTP1–8, SDK1–2 | Versões antiga e atual, maior desconhecida, campos extras, 429, 503, corpo truncado, redirect, cursor trocado, resposta tardia | Um retry só para leitura transitória no orçamento. POST sem repetição implícita. No Livra.me, meta 32 KiB transferidos, teto 64 KiB e 10 s |
| HTTP4, L2 | Criar desafio e repetir com nova correlação. Trocar apenas o código mantendo a chave de intenção | Mesma intenção e corpo recuperam o desafio sem prorrogação. Corpo alterado retorna 409. Verificar geração independente do código e da chave |
| HTTP6–7, L3–4 | [Matriz de migração](../docs/integracao/consumo.md#migração), contradição entre origens, expiração em voo | Validar separadamente emissão e leitura. Nenhum acesso por prova contraditória ou vencida, mesmo com revisão idêntica |
| AR4–5 | Arquivo anterior, extensão desconhecida, digest incorreto, dois escritores e downgrade | Igualdade semântica, recusa sem gravação parcial, cópia restaurável e detecção de conflito |
| U1–U6, UX1–6 | Estados vazio, carregando, pendente, concluído e falha com teclado, leitor de tela, ambas as orientações, zoom e temas | Sem corte financeiro, foco perdido, movimento obrigatório ou operação sem rótulo. Guardar comparação visual por região |
| F1–F4 | Rajada, indisponibilidade D1, falha de provedor, restauração e fila acumulada | Medir custos por ação, recuperação e perda frente aos limites previamente aprovados. Sem transição automática de plano |
| DIST1–5, WEB1–3 | Zero releases, seis releases com três estados, onze estados distintos, alteração só de RCF, pacote alterado e falha após upload | Seletor e latest corretos, um ZIP por release, nenhuma tag por publish e retomada sem duplicação |

## Operação e reversão

Estimar por operação o volume diário multiplicado por leituras, escritas com índices, CPU e requisições observadas. Somar rotinas periódicas, custo de falhas, outros projetos e reserva para eventos. Como exemplo, 1.000 consultas com 8 linhas lidas cada geram 8.000 leituras, antes de retries. Medir em conta de teste e confrontar com [limites Workers](https://developers.cloudflare.com/workers/platform/limits/), [D1](https://developers.cloudflare.com/d1/platform/limits/) e [métricas de cobrança](https://developers.cloudflare.com/d1/platform/pricing/). Não usar a estimativa como prova de capacidade.

Cada ensaio registra commit, ambiente, versão de ferramentas e adaptador, massa sintética, relógio, condição, esperado, observado, diagnóstico sanitizado e responsável. Sem política aprovada de atraso, retenção, tempo de recuperação e perda máxima de dados, não habilitar o produto. Na reversão, congelar novas adesões do escopo, preservar entradas, recuperar a última saída compatível e reconciliar antes de reabrir. Não apagar eventos para fazer a contagem coincidir.

Os comandos oficiais de entrega e seus limites estão em [Distribuição](../_RCF/distribuicao.md). A evidência final inclui versão e integridade do pacote consumido, disponibilidade da documentação, efeitos externos e restauração ensaiada. Um teste local isolado não comprova operação.
