-- assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente
-- Uso exclusivo em um D1 novo de teste, sem titular, tarifa, meio ou plano pago.
INSERT INTO produtos(produto,revisao,configuracao,ativo)
VALUES ('amostra',1,'{"ambiente":"teste","responsavel":"equipe-teste","origens":["https://gestor.example"],"fuso":"UTC","projeto":"amostra-aplicativo","portal":"amostra-portal","admin":"amostra-admin","provedor":"desativado","conta":"teste","checkout":"https://checkout.example","recursos":["leitura"],"moeda":"BRL","pais":"BR","canal":"web","tarifas":{},"homologado":true,"validadeSegundos":30}',1)
ON CONFLICT DO NOTHING;
INSERT INTO ofertas(produto,plano,oferta,versao,dados,inicio)
VALUES('amostra','livre','amostra',1,'{"plano":"livre","oferta":"amostra","versaoOferta":1,"moeda":"BRL","valorMenor":0,"casas":2,"periodo":"unico","renovacao":"nenhuma","recursos":["leitura"],"limites":[],"meios":[],"elegivel":true,"condicoes":"Exemplo gratuito de homologação, sem adesão ou cobrança."}','2026-01-01T00:00:00.000Z')
ON CONFLICT DO NOTHING;
