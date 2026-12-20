<!-- assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente -->
# Cliente do gestor de assinaturas

Pacote ESM em prévia. Instalar o tarball local com npm install seguido do caminho do arquivo. Requer fetch, AbortSignal.any, Web Crypto e HTTPS. O cliente não persiste tokens. Definir origens confiáveis na configuração da aplicação.

```ts
import { criarCliente, permite } from '@jcempro/assinaturas'
const cliente = criarCliente({
  produto: 'livrame', baseUrl: 'https://gestor.example',
  obterToken: async () => sessao.getIdToken(),
  origensCheckout: ['https://pagamento.example']
})
const resposta = await cliente.consultarDireitos()
if (resposta.tipo === 'sucesso' && permite(resposta.dados, 'calculos', Date.now())) {
  // Revalidar antes da entrega se vencer durante o cálculo.
}
cliente.encerrar()
```

Criar um cliente por sessão. A opção `perfil` usa `aplicativo` por padrão. Para listar assinaturas, contratar ou cancelar, usar `perfil: 'portal'` com a sessão própria do portal. O servidor verifica o projeto e o vínculo mesmo que o cliente informe esse perfil. A base HTTPS e as origens de checkout devem vir de configuração confiável, nunca da URL de entrada do usuário. Prazo total de 1 a 10000 ms, padrão 10000. Em leituras listarPlanos e listarAssinaturas aceitam limite de 1 a 100 e cursor. consultarDireitos exige autenticação. Passar sinal para cancelar. Falha não autoriza acesso. Usar um relógio confiável. Cada resolução paga exige consulta nova.

Para criarContratacao, criarDesafio e verificarProva passar o corpo tipado e { chave: crypto.randomUUID() }. Para cancelarAssinatura passar antes o identificador e usar { confirmar: true } no corpo. Guardar a mesma chave por intenção. Nunca repetir uma compra automaticamente. Em pendente consultar pelo contexto da operação. Em erro verificar codigo, status e requisicao. Em sucesso ler dados. A lista origensCheckout começa vazia e bloqueia checkout até configuração.

Os módulos ./tipos e ./validacao fornecem contratos de compilação e validação estrutural. validar('Direitos', valor) admite formato anterior do Livra.me. A versão atual de emissão exige DireitosAtuais. A verificação contextual e de validade continua obrigatória.

Nome e versão de desenvolvimento. Redistribuição externa bloqueada até confirmação de licença e titularidade.
