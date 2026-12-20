<!-- assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente -->
# Preparar e verificar o serviço

[Guia](../README.md) / Operação · [Participantes](../integracao/terceiros.md) · [Credenciais](seguranca.md)

## Escolher o ambiente

| Destino | O que está disponível | Limite |
|---|---|---|
| Computador local | Site em `/`, guia em `/docs/`, demonstração em `/portal/` e `/admin/`, testes do SDK e Worker com Miniflare | Sem credenciais reais. A administração demonstrativa não altera a Cloudflare |
| Homologação Cloudflare | Worker independente com D1 próprio e uma oferta fictícia gratuita | Consulta anônima direta. Não é a base do SDK completo. Sem CORS para outros sites, login, escrita, cobrança, gatilhos de agenda ou domínio personalizado |
| Produção e registro npm | Bloqueados | Faltam licença, titularidade, alvos e homologação funcional dos serviços externos |

## Reproduzir localmente

O [ensaio do Mercado Pago](mercadopago.md) usa a migração 0003 em D1 local efêmero e o adaptador privado com respostas externas fictícias. A amostra online continua independente.

Use Node.js 24 e npm em uma cópia limpa. Revise o lock antes de instalar. O primeiro comando baixa dependências sem executar seus scripts de instalação. A geração explícita é necessária. Os binários de navegador são um download separado.

```sh
npm ci --ignore-scripts
npm run build
npm test
npm run test:lib
npx playwright install chromium firefox webkit
npm run test:web
npm run dev-live
```

O build gera os tipos e validadores, verifica TypeScript e produz `dist/sdk`, `dist/worker` e `dist/web`. O guia versionado usa as fontes do commit HEAD na prévia de desenvolvimento. O ensaio da biblioteca cria um pacote em `dist/ensaio-*/` e o instala offline em dois consumidores. Para conferir apenas o site estático, use `npx vite preview --host 127.0.0.1 --port 4199 --strictPort` após o build. Interrompa com Ctrl+C.

No modo integrado, preparar primeiro os serviços privados e as origens HTTPS. `VITE_INTEGRADO=sim` exige servidor de sessão de mesma origem. Não conectar a interface privada diretamente à amostra. Para um pedido de cópia, autenticar no portal, confirmar uma vez e consultar `GET /v1/produtos/{produto}/conta/historico`. O teste local verifica que duas entregas com a mesma chave produzem um só protocolo pendente. O atendimento efetivo exige operação posterior.

## Conferir o alvo de teste

1. Conferir operador, conta e inventário de recursos pelo canal privado. Criar um banco exclusivo vazio, sem reaproveitar produção. Guardar os identificadores apenas no arquivo local ignorado. Não imprimir diagnósticos em log público.
2. Usar `wrangler.teste.local.json` com `main` igual a `dist/worker/teste.mjs`, `compatibility_date` igual a `2026-01-01`, `workers_dev` ativo, `preview_urls`, `upload_source_maps` e `observability.enabled` desativados. Em `vars` usar `AMBIENTE` igual a `teste` e `ORIGENS` igual a `https://gestor.example`, reservado e sem uso na resposta pública.
3. Vincular somente `d1_databases` com `binding` igual a `DB` e `migrations_dir` igual a `migracoes/d1`, além de `ratelimits` com `name` igual a `LIMITE`, namespace separado e `simple` com `limit` 20 e `period` 60. Não associar rotas, adaptadores, filas, cron, segredos nem outro banco.
4. Validar o artefato, o arquivo ignorado e a lista de vínculos antes de qualquer operação remota. A opção `--dry-run` abaixo não publica. Não trocar `teste.mjs` pela entrada completa.

```sh
git check-ignore wrangler.teste.local.json
npm run build:lib
npx wrangler deploy --dry-run --config wrangler.teste.local.json
```

Na primeira implantação autorizada foram aplicadas as migrações `0001-gestor.sql` e `0002-controle.sql` e a carga `testes/fixtures/publico.sql`. Não repetir a carga em banco desconhecido. Conferir um produto e uma oferta, com zero vínculos, contratos, direitos e eventos. Alterar banco e publicar programa são operações distintas. Preparar restauração antes de mudar dados persistentes.

## Verificar pela internet

Abra a rota da amostra no endereço HTTPS de teste informado pelo operador. Não acrescente dados pessoais. Uma resposta 200 deve conter `produto` igual a `amostra`, uma única oferta `livre` de valor zero e lista vazia de meios de pagamento. A API pede `Cache-Control: no-store`. O identificador de requisição é diferente a cada nova consulta sem cabeçalho.

| Verificação feita em homologação | Resultado observado |
|---|---|
| GET da amostra com UUID de tentativa | 200, mesma correlação e oferta gratuita |
| GET de direitos ou planos com parâmetro de paginação | 404, corpo vazio |
| POST sem dados no caminho de planos | 404, corpo vazio |

Para suspender, desativar o acesso público ao Worker de teste no painel e confirmar que a amostra ficou inacessível. Preservar o banco para diagnóstico. Restaurar apenas versão previamente conferida e compatível com as tabelas. Se não houver versão anterior segura, manter suspenso. A primeira implantação não comprova recuperação de desastre.

## Antes de liberar

Exigir ensaio real de autenticação e revogação, integração financeira e de provas em ambiente de fornecedor, limites de custo, verificação de dados e restauração. Validar controle de acesso, acessibilidade manual, matriz de navegadores anterior e atual, repetibilidade dos artefatos, publicação e reversão por destino. O empacotamento local não autoriza uma release.
