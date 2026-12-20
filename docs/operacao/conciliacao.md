<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · autoria e licença do produto não declaradas -->
<!-- Redação assistida por IA · FT-001 · revisão humana pendente -->
# Operação e conciliação

[Guia](../README.md) / Operação

Conciliar significa comparar o que o gestor registrou com o que o provedor confirma. O objetivo é descobrir eventos perdidos e resolver dúvidas sem cobrar ou conceder duas vezes.

## Antes de abrir uma oferta

1. Confirmar produto, ambiente de teste, permissão do operador, versão do plano, moeda, calendário, condições de encerramento e meio elegível.
2. Conferir a tarifa da conta, data de vigência, promoção e custo depois do desconto. Comparar na mesma moeda. Em exemplo hipotético, R$ 2 fixos sobre R$ 10 consomem 20% do preço. O mesmo custo sobre R$ 60 representa cerca de 3,33%.
3. Comparar a versão publicada com a proposta. Simular a compra e a retirada. Um contrato anterior continua apontando à versão aceita.
4. Ativar apenas a combinação homologada. Sem confirmação de custo, evidência ou margem de operação, manter o canal desativado.

## Duas mensagens, um crédito

| Hora fictícia | Recebimento | Decisão |
|---|---|---|
| 15h02 | Evento A confirma AT-1412 | Registrar entrega e aplicar um crédito ao período |
| 15h03 | Reenvio de A | Reconhecer a entrega já registrada |
| 15h05 | Evento B liquida AT-1412 | Registrar outro evento e preservar o crédito único |
| 15h08 | Chega um evento mais antigo com estado divergente | Consultar a autoridade. Não decidir só pela hora de chegada |

O identificador do evento evita processar o mesmo aviso duas vezes. A chave do efeito evita que avisos diferentes dupliquem um benefício. Se o processo cair depois de guardar o aviso, retomar a partir da entrada durável. Se a primeira notificação nunca chegar, comparar as cobranças esperadas com o provedor em janelas sobrepostas.

## Recuperação

Para [Checkout Pro](mercadopago.md), a busca por intenção substitui as janelas sobrepostas do perfil genérico. Conferir separadamente a fila de consultas financeiras e a de aplicação dos eventos recebidos.

No painel de administração, confira **produto e ambiente**. Se houver eventos em revisão, descreva o motivo sem dados pessoais e selecione **Reagendar verificação**. O servidor exige papel administrativo, autenticação forte e confirmação do ambiente. Até dez entregas já registradas voltam à fila. A ação registra o motivo e informa a quantidade. Uma pendência em processamento ainda precisa ser conferida. Na demonstração o efeito é local e desaparece ao recarregar.

- **Timeout de criação** — localizar a intenção pelo protocolo antes de iniciar outra chamada externa. Sem resposta conclusiva, manter pendência e registrar revisão.
- **Cota próxima do limite** — reduzir relatórios, preservar capacidade de receber eventos, acompanhar atrasos. Se a persistência falhar, não enviar confirmação de recebimento.
- **Restauração** — isolar o ambiente, verificar a cópia, comparar contagens e chaves, reconciliar eventos posteriores ao ponto restaurado e conferir direitos antes de reabrir.
- **Acesso indevido suspeito** — interromper a ação afetada, invalidar sessões conforme o emissor e preservar somente a trilha necessária. Não copiar tokens nem conteúdo de pagamentos para o diagnóstico.

[Regras de operação](../../RCF.md#10-gratuidade-e-continuidade) · [Persistência e falhas](../../_RCF/arquitetura.md#persistência-e-falhas)
