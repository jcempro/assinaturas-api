-- assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente
-- A identidade do cursor de contratos muda mesmo quando a mutação não concede direito.
CREATE TABLE revisoes_contratos(produto TEXT REFERENCES produtos,titular TEXT,valor INTEGER NOT NULL,PRIMARY KEY(produto,titular));
CREATE TRIGGER contrato_criado AFTER INSERT ON contratos BEGIN
 INSERT INTO revisoes_contratos VALUES(NEW.produto,NEW.titular,1) ON CONFLICT(produto,titular) DO UPDATE SET valor=valor+1;
END;
CREATE TRIGGER contrato_alterado AFTER UPDATE ON contratos WHEN OLD.estado IS NOT NEW.estado OR OLD.fim IS NOT NEW.fim OR OLD.renovacao IS NOT NEW.renovacao BEGIN
 INSERT INTO revisoes_contratos VALUES(NEW.produto,NEW.titular,1) ON CONFLICT(produto,titular) DO UPDATE SET valor=valor+1;
END;
CREATE TRIGGER oferta_imutavel BEFORE UPDATE OF dados ON ofertas WHEN OLD.inicio IS NOT NULL BEGIN
 SELECT RAISE(ABORT,'oferta-publicada');
END;
CREATE TRIGGER oferta_nao_reabrir BEFORE UPDATE OF inicio ON ofertas WHEN OLD.inicio IS NOT NULL BEGIN
 SELECT RAISE(ABORT,'inicio-definido');
END;
CREATE TABLE comandos (produto TEXT REFERENCES produtos,titular TEXT,chave TEXT,impressao TEXT NOT NULL,id TEXT UNIQUE,criado TEXT,resultado TEXT,PRIMARY KEY(produto,titular,chave));
CREATE INDEX por_comando ON comandos(produto,criado);
CREATE INDEX pendencias_contrato ON contratos(estado,criado,id);
CREATE INDEX pendencias_evento ON eventos(ambiente,provedor,conta,estado);
