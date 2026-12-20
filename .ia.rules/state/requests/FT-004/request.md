Utilizadno obrigatóriamente a integração loxcalworker, execute o promtp, sem colidir com trabalho paralelo deste mesmo repositório.

\# PROMPT — AUTOMATIZAR AUDITORIA MENSAL E ATUALIZAÇÃO PREVENTIVA DO PROJETO\
\
Verifique se o GitHub disponibiliza recursos nativos de IA/Agentes adequados para auditoria automatizada de repositórios. Havendo disponibilidade e viabilidade, utilize-os para implementar uma GitHub Action recorrente que:\
\
\- Inspecione código, arquitetura, dependências, vulnerabilidades, configurações, governança, RCFs e documentação.\
\- Monitore alterações normativas, técnicas, de segurança, compatibilidade e versionamento nas APIs, bibliotecas e serviços de terceiros utilizados pelo projeto.\
\- Identifique desatualizações, incompatibilidades, depreciações, mudanças de contratos, riscos, bugs potenciais, lacunas e necessidades de atualização ou correção.\
\- Compare os achados com o estado real do projeto, avaliando impacto, urgência e necessidade efetiva de intervenção.\
\
\*\*Agendamento:\*\* executar na primeira segunda-feira de cada mês, às \*\*03:00 (\`America/Sao_Paulo\`)\*\*, respeitando as limitações reais do agendador do GitHub e implementando a condição necessária para garantir a periodicidade exata.\
\
\*\*Issues automáticas:\*\* para cada conjunto de problemas relacionados, criar Issues concisas, coesas e objetivas, mas suficientemente fundamentadas, discriminadas e acionáveis, contendo evidências, fontes, impacto, riscos, prioridades e correções ou atualizações solicitadas. Consultar Issues existentes para evitar duplicações, agrupamentos inadequados e notificações desnecessárias.\
\
A automação DEVE ser resiliente, segura, rastreável, econômica e possuir permissões mínimas necessárias, sem depender de acompanhamento humano recorrente ou consumo desnecessário de IA paga.\
\
Caso os recursos nativos de IA/Agentes do GitHub não sejam disponíveis ou adequados, avaliar alternativas compatíveis, documentando as limitações antes de adotá-las.\
\
\*\*Resultado esperado:\*\* monitoramento preventivo e recorrente, com identificação fundamentada de mudanças externas e geração automatizada de Issues que mantenham o projeto continuamente atualizado, seguro, compatível e aderente às tecnologias e serviços dos quais depende.