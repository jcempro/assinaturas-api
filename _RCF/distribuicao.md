<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · autoria e licença do produto não declaradas -->
# Construção, publicação e evolução

## Empacotamento

**DIST1.** O projeto DEVE manter separadas a versão da Norma recebida, a do gestor e a do SDK. Nenhuma versão, licença ou permissão de publicação do produto decorre do bootstrap. Antes de qualquer release, reconciliar identidade, licença, URLs oficiais, scripts de ciclo de vida, lock e seleção positiva. Manter a raiz de desenvolvimento privada e emitir manifesto público específico do SDK na saída. Rejeitar nome agents-governance ou referência ao upstream da Norma como destino do produto. [PENDENTE-CODIGO]

**DIST2.** O SDK DEVE entregar um pacote ESM autocontido por versão, com entradas de SDK2, tipos primeiro em cada mapa de exports, declarações estritas, README de consumo, licença confirmada e manifesto de integridade externo. Sem install scripts, .env, mapas com fontes privadas, credenciais, dependências de serviço ou governança. Validar o tarball real com consumidor limpo, imports por entrada, verificação de tipos e navegação offline da ajuda incluída. Código fora da seleção positiva interrompe a distribuição. [PENDENTE-CODIGO]

**DIST3.** A matriz de construção DEVE registrar sistema, arquitetura, Node compatível com a governança (24 ou superior), npm, TypeScript, bundler, compilador Sass, gerador de contrato, data de compatibilidade do Worker e navegadores com versões exatas de cada ensaio. Lock obrigatório. Instalação limpa e duas construções do mesmo commit produzem o mesmo conteúdo lógico e hashes dos arquivos estáveis. Validar tipos em processo próprio. Os ambientes Dev, Prod e Lib comprovam respectivamente diagnóstico local, saída mínima e consumo isolado. Bundle autônomo e Offline integral ficam inativos até requisito específico. L4 limita o comportamento offline do consumidor. [PENDENTE-CODIGO]

## Ciclos independentes

**DIST4.** A entrega DEVE compor os comandos oficiais da instalação, [Release](../.ia.rules/scenarios/release/scenario.md) §§1–4, [Publicação de conteúdo](../.ia.rules/scenarios/content-publication/scenario.md) e [Portal documental](../.ia.rules/scenarios/content-publication/documentation-portal/scenario.md). Especialização somente em configuração ou hook autorizado. Não implementar outro orquestrador nem executar wrappers degradados como prova de entrega. [PENDENTE-CODIGO]

| Entrada | Seleção e resultado esperado | Falha que interrompe |
|---|---|---|
| `npm run release` | Versão de software, pacote conferido, ZIP documental individual, notas, tag e anexos ligados ao commit | branch, versão, identidade ou digest divergente |
| `npm run publish` | HTML de apresentação e documentação selecionada por revisão, sem alteração de versão ou tag | fonte privada, link inválido ou conteúdo remoto divergente |
| `npm run dev-live` | Prévia local com host, porta, protocolo, proxy e recarga definidos no contexto de desenvolvimento | alvo de produção ou parâmetro sem origem |

**DIST5.** Registro de pacotes permanece inativo sem nome, titular, acesso e destino aprovados. Ao ativar, a operação DEVE aplicar [registro de pacote](../.ia.rules/scenarios/release/capabilities/package-registry.md), confirmar versão, canal e digest do único pacote antes de tag e release externa. Sem retentativa cega de escrita. A retomada verifica cada efeito existente e só continua se idêntico. Implantação de Worker ou migração de dados exige alvo explícito e validação separada. Reversão restaura saída anterior compatível, sem reescrever versão publicada nem apagar eventos. [PENDENTE-CODIGO]

## Site e documentação

**WEB1.** O site DEVE expor apresentação em /, guia público em /docs/, profundidade por público e tarefa, links permanentes, texto pesquisável, navegação por teclado, sumário local, títulos e descrições únicos, idioma pt-BR e 404 recuperável. Abertura explica quem confirma o acesso, demonstra uma vigência e oferece acesso ao portal e ao guia. Exibir autoria quando comprovada, vínculo ao repositório e um único download quando houver software aberto publicado. Não anunciar operação, preços ou campanha sem evidência. Separar /portal/ e /admin/ sem indexar telas privadas nem incluir dados pessoais no HTML. Bloqueio de indexação nunca substitui autenticação. [PENDENTE-CODIGO]

**WEB2.** O portal DEVE gerar HTML sem dependência de JavaScript para leitura e navegação essencial a partir da seleção de Markdown, RCF e documentação nativa. Separar introdução, exemplos, referência por versão, integração, operação e migração. Disponibilizar diagrama com explicação textual, parâmetros com unidade, default, retorno e falha. Entrada não versionada abre latest documental, deduplicado por conteúdo incluindo RCF, com seletor acessível conforme cenário oficial. Sem releases, usar a primária comprovada e indicar prévia. Excluir memória, credenciais, protótipos internos e ambientes privados. Conferir artefato remoto por revisão e links. [PENDENTE-CODIGO]

**WEB3.** A cobertura DEVE incluir Chromium, Firefox e WebKit das versões estáveis corrente e anterior disponíveis na matriz registrada. Validar sem JS, com rede lenta, perda de sessão, falha de armazenamento, zoom, navegação direta e restauração de contexto. Recursos públicos locais versionados têm cache por digest. HTML revalida. CDN opcional exige proveniência, licença, integridade e fallback. Se não houver evidência suficiente, manter a capacidade específica indisponível. [PENDENTE-CODIGO]
