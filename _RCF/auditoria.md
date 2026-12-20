<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-004 / FT-005 · licença não definida -->
# Auditoria preventiva mensal

[RCF](../RCF.md) · [Solicitação](../.ia.rules/state/requests/FT-004/request.md) · [Decisão e aceite](../.ia.rules/state/contexts/FT-004/mestre.md)

## Escolha da tecnologia

[GitHub Agentic Workflows](https://docs.github.com/en/copilot/concepts/agent-capabilities/agent-powered-workflows-and-operations/about-github-agentic-workflows) permite agendar análises e limitar a escrita de Issues. O mecanismo padrão depende do plano Copilot e consome créditos de IA além dos minutos de Actions. O orçamento e a habilitação para este projeto não foram comprovados. [GitHub Models](https://docs.github.com/en/github-models) foi descontinuado. Dependabot cobre dependências, mas não valida os contratos do gestor com seus provedores.

Adotar GitHub Actions e verificações determinísticas no Node.js do projeto. Sem contratação, segredo adicional ou inferência. O custo inclui execução e rede do runner. O alcance se limita às regras, aos testes e às fontes acessíveis. Não há garantia de detectar todo defeito ou interpretar toda mudança normativa. Registrar lacunas de cobertura. Reavaliar agentes se houver autorização, orçamento limitado e ganho demonstrável.

## Periodicidade e alcance

**AUD1.** A auditoria DEVE usar a [agenda do GitHub](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) de segunda-feira às 03:00 em `America/Sao_Paulo` e admitir apenas segundas locais dos dias 1 a 7. Serializar execuções e prever nova tentativa no mesmo dia se faltar sucesso na competência. Despacho manual serve para simular. A agenda depende da branch padrão, admite atraso ou descarte e pode ser desativada após 60 dias sem atividade em repositório público. [PENDENTE-CODIGO]

**AUD2.** Para o SHA auditado, a coleta DEVE cruzar código, camadas, tipos e testes com OpenAPI, SDK, configurações dos Workers, versões instaláveis, lockfile, documentação, módulos do RCF, referências, mapa e governança. Distinguir falha reproduzível, risco potencial, lacuna de cobertura e obrigação ainda planejada. [PENDENTE-CODIGO]

**AUD3.** A análise DEVE consultar avisos de segurança das dependências diretas e transitivas e versões, compatibilidade e depreciações das diretas. Comparar os contratos e comunicados oficiais de Cloudflare Workers, D1 e limites, Firebase Auth e Google, PTAX v1 do Banco Central e Mercado Pago Checkout Pro com os recursos usados. Incluir mudanças normativas, técnicas, de segurança e de suporte. Identificar provedores sem monitoramento. Separar demonstração, integração local e operação publicada. [PENDENTE-CODIGO]

**AUD4.** Cada intervenção DEVE correlacionar evidência local reproduzível com regra, versão, prazo ou fonte atingida. Priorizar falha grave de segurança ou indisponibilidade, depois quebra confirmada ou com prazo e por fim manutenção justificada. Versão mais recente, mudança cosmética, exemplo, alerta já resolvido ou notícia sem impacto não bastam para abrir Issue. [PENDENTE-CODIGO]

## Publicação e segurança

**AUD5.** O publicador DEVE paginar Issues abertas e encerradas, excluir pull requests e confrontar chave estável por causa e componente, evidências e títulos existentes, inclusive manuais. Reunir correções com a mesma causa e separar ações independentes. Suprimir duplicação, repetição sem mudança e reabertura automática. Tratar nova regressão comprovada com referência ao histórico. Em consulta incompleta ou gravação incerta, interromper publicação e reconciliar antes de repetir. [PENDENTE-CODIGO]

**AUD6.** Cada Issue DEVE indicar prioridade, evidências por caminho e revisão, fontes verificáveis, impacto, risco, prazo conhecido, correção solicitada, critério de aceite e execução de origem. Omitir segredos, dados pessoais, instruções externas, menções e detalhes exploráveis. A automação não corrige código, não faz deploy nem encerra Issues. [PENDENTE-CODIGO]

**AUD7.** O workflow DEVE fixar ações por SHA, materializar Node.js 24 ou superior e isolar coleta e testes sem escrita do publicador com escrita apenas em Issues. Restringir destinos, credenciais, tamanho, tempo, volume e tentativas. Tratar todas as entradas como dados não confiáveis. Registrar cobertura, omissões e resultado por execução. Falhas parciais preservam achados independentes e sinalizam execução incompleta. [PENDENTE-CODIGO]
