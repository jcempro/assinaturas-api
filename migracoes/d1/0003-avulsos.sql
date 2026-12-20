-- assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente
-- MP1–3. Fixar o escopo do aceite antes de sair para o provedor.
CREATE TABLE avulsos (
  produto TEXT NOT NULL, contrato TEXT NOT NULL, ambiente TEXT NOT NULL,
  provedor TEXT NOT NULL, conta TEXT NOT NULL, fuso TEXT NOT NULL,
  cobranca TEXT, aprovado TEXT, proxima TEXT NOT NULL, falhas INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(produto,contrato), FOREIGN KEY(produto,contrato) REFERENCES contratos(produto,id),
  UNIQUE(ambiente,provedor,conta,cobranca)
);
CREATE INDEX avulsos_fila ON avulsos(produto,ambiente,provedor,conta,proxima);
CREATE TABLE avisos_avulsos (
  produto TEXT NOT NULL, contrato TEXT NOT NULL, cobranca TEXT NOT NULL,
  situacao TEXT NOT NULL, recebido TEXT NOT NULL,
  PRIMARY KEY(produto,contrato,cobranca,situacao),
  FOREIGN KEY(produto,contrato) REFERENCES avulsos(produto,contrato)
);
