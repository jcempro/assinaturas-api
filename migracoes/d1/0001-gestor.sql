-- assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente
-- Banco exclusivo por ambiente. Valores de tempo ISO UTC com milissegundos.
CREATE TABLE produtos (
 produto TEXT PRIMARY KEY, revisao INTEGER NOT NULL DEFAULT 1,
 configuracao TEXT NOT NULL CHECK(json_valid(configuracao)), ativo INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE vinculos (
 produto TEXT REFERENCES produtos, emissor TEXT, sujeito TEXT, titular TEXT NOT NULL, papel TEXT NOT NULL CHECK(papel IN ('titular','suporte','financeiro','admin')),
 PRIMARY KEY(produto,emissor,sujeito), UNIQUE(produto,titular,emissor)
);
CREATE INDEX por_titular ON vinculos(produto,titular);
CREATE TABLE ofertas (
 produto TEXT REFERENCES produtos, plano TEXT, oferta TEXT, versao INTEGER,
 dados TEXT NOT NULL CHECK(json_valid(dados)), inicio TEXT, retirada TEXT,
 PRIMARY KEY(produto,plano,oferta,versao)
);
CREATE TABLE intencoes (
 produto TEXT REFERENCES produtos,titular TEXT,chave TEXT,impressao TEXT NOT NULL,
 id TEXT UNIQUE NOT NULL,criado TEXT NOT NULL,resultado TEXT, status INTEGER,
 PRIMARY KEY(produto,titular,chave)
);
CREATE TABLE contratos (
 produto TEXT, titular TEXT, id TEXT, plano TEXT, oferta TEXT, versao INTEGER,
 meio TEXT NOT NULL, criado TEXT NOT NULL, estado TEXT NOT NULL, inicio TEXT, fim TEXT, renovacao TEXT NOT NULL,
 PRIMARY KEY(produto,id), FOREIGN KEY(produto,plano,oferta,versao) REFERENCES ofertas
);
CREATE UNIQUE INDEX compra_aberta ON contratos(produto,titular,plano) WHERE estado IN ('pendente','ativo');
CREATE INDEX listar_contratos ON contratos(produto,titular,id);
CREATE TABLE eventos (
 ambiente TEXT, provedor TEXT, conta TEXT, evento TEXT, dados TEXT NOT NULL, recebido TEXT NOT NULL,
 estado TEXT NOT NULL, proxima_tentativa TEXT NOT NULL,tentativas INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(ambiente,provedor,conta,evento)
);
CREATE INDEX fila ON eventos(estado,proxima_tentativa,evento);
CREATE TABLE efeitos (
 produto TEXT, id TEXT, contrato TEXT, evento TEXT NOT NULL, tipo TEXT NOT NULL,
 PRIMARY KEY(produto,id),FOREIGN KEY(produto,contrato) REFERENCES contratos
);
CREATE TABLE direitos (
 produto TEXT REFERENCES produtos,titular TEXT,recurso TEXT,referencia TEXT,tipo TEXT NOT NULL,
 plano TEXT NOT NULL,inicio TEXT NOT NULL,fim TEXT,revogado TEXT,regra TEXT NOT NULL,
 PRIMARY KEY(produto,titular,recurso,referencia),CHECK(fim IS NULL OR fim>inicio)
);
CREATE INDEX consultar ON direitos(produto,titular,recurso,fim);
CREATE TABLE revisoes (produto TEXT REFERENCES produtos,titular TEXT,valor INTEGER NOT NULL,PRIMARY KEY(produto,titular));
CREATE TRIGGER direito_criado AFTER INSERT ON direitos BEGIN
 INSERT INTO revisoes VALUES(NEW.produto,NEW.titular,1) ON CONFLICT(produto,titular) DO UPDATE SET valor=valor+1;
END;
CREATE TRIGGER direito_revogado AFTER UPDATE OF revogado ON direitos WHEN OLD.revogado IS NOT NEW.revogado BEGIN
 UPDATE revisoes SET valor=valor+1 WHERE produto=NEW.produto AND titular=NEW.titular;
END;
CREATE TABLE desafios (
 produto TEXT REFERENCES produtos,titular TEXT,id TEXT,rede TEXT,formato TEXT,hash_codigo TEXT,
 inicio TEXT,fim TEXT,consumido TEXT,politica TEXT,PRIMARY KEY(produto,id)
);
CREATE INDEX por_desafio ON desafios(produto,titular,fim);
CREATE TABLE resgates (
 objeto TEXT PRIMARY KEY,produto TEXT,titular TEXT,desafio TEXT,recibo TEXT UNIQUE,inicio TEXT,fim TEXT,
 UNIQUE(produto,desafio),FOREIGN KEY(produto,desafio) REFERENCES desafios
);
CREATE INDEX por_resgate ON resgates(produto,titular,inicio);
CREATE TABLE auditoria (id INTEGER PRIMARY KEY, produto TEXT REFERENCES produtos, ator TEXT,acao TEXT,motivo TEXT,instante TEXT);
CREATE INDEX por_acao ON auditoria(produto,id);
CREATE TABLE cursores(id TEXT PRIMARY KEY,contexto TEXT,ultima TEXT,expira TEXT);
CREATE INDEX expirar ON cursores(expira);
CREATE TABLE vincular(id TEXT PRIMARY KEY,produto TEXT REFERENCES produtos,titular TEXT,destino TEXT,expira TEXT,usado TEXT);
CREATE TABLE solicitacoes(id TEXT PRIMARY KEY,produto TEXT REFERENCES produtos,titular TEXT,assunto TEXT,estado TEXT,criado TEXT);
CREATE TABLE conciliacao(produto TEXT PRIMARY KEY REFERENCES produtos,cursor TEXT,instante TEXT);
