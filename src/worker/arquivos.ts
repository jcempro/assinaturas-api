/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { lerJson, validar } from "../sdk/validacao";
import { politica, type Politica, digest, exige } from "./ambiente";
import * as checks from "../sdk/gerado/arquivos.js";

interface Manifesto {
  caminho: string;
  midia: string;
  bytes: number;
  sha256: string;
  revisao: number;
  produto: string;
  destino: string;
  versao: string;
}
interface Envelope {
  tipo: "catalogo" | "configuracao";
  formato: "1.0" | "1.1";
  ambiente: string;
  produto: string;
  revisao: number;
  requer: string[];
  geradoEm: string;
  dados: {
    ofertas?: unknown[];
    politica?: Politica;
    extensoes?: Record<string, unknown>;
  };
}
/** O chamador obtém a referência de uma fonte de confiança, separada do arquivo. */
export async function lerArquivo(
  bytes: Uint8Array,
  manifesto: Manifesto,
  autorizar: (m: Manifesto) => Promise<boolean>,
  leitor: "1.0" | "1.1" = "1.1",
) {
  exige(await autorizar(manifesto), 403, "origem");
  exige(
    /^[a-z0-9-]+\.json$/.test(manifesto.caminho) &&
      manifesto.midia === "application/json" &&
      bytes.length === manifesto.bytes &&
      bytes.length <= 1048576,
    400,
    "quarentena",
  );
  const texto = new TextDecoder("utf-8", {
    fatal: true,
    ignoreBOM: true,
  }).decode(bytes);
  exige((await digest(texto)) === manifesto.sha256, 400, "quarentena");
  const x = lerJson(texto) as Envelope;
  exige(
    x &&
      ["1.0", "1.1"].includes(x.formato) &&
      ["catalogo", "configuracao"].includes(x.tipo) &&
      Array.isArray(x.requer) &&
      x.requer.length === 0,
    409,
    "formato-incompativel",
  );
  const chave = ((x.tipo === "catalogo" ? "Catalogo" : "Configuracao") +
    (x.formato === "1.0" ? "10" : "11")) as
    "Catalogo10" | "Catalogo11" | "Configuracao10" | "Configuracao11";
  exige(
    checks[chave](x) &&
      x.revisao === manifesto.revisao &&
      x.produto === manifesto.produto &&
      x.ambiente === manifesto.destino &&
      x.formato === manifesto.versao,
    400,
    "quarentena",
  );
  if (x.tipo === "catalogo") {
    const ids = new Set();
    for (const oferta of x.dados.ofertas!) {
      exige(validar("Oferta", oferta));
      const id = [oferta.plano, oferta.oferta, oferta.versaoOferta].join("/");
      exige(!ids.has(id), 409, "duplicada");
      ids.add(id);
    }
  } else politica(x.dados.politica!, x.ambiente);
  return {
    original: texto,
    somenteLeitura: leitor === "1.0" && x.formato === "1.1",
    valor:
      leitor === "1.1" && x.formato === "1.0"
        ? { ...x, formato: "1.1", dados: { ...x.dados, extensoes: {} } }
        : x,
  };
}
