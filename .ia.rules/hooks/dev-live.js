/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
/** Especialização local do comando oficial. Apenas loopback de desenvolvimento. */
module.exports = async ({ configuration }) => {
  const { host, port, protocol, proxy, reload } = configuration.devLive;
  if (
    !["127.0.0.1", "localhost"].includes(host) ||
    protocol !== "http" ||
    proxy ||
    reload !== "watch"
  )
    throw Error("Ambiente de desenvolvimento não autorizado");
  const { createServer } = await import("vite");
  const server = await createServer({
    server: { host, port, strictPort: true, open: false },
    plugins: [
      {
        name: "guias",
        configureServer(v) {
          v.middlewares.use("/docs", async (req, res, next) => {
            const fs = require("node:fs"),
              path = require("node:path"),
              root = path.resolve("dist/web/docs");
            const parte =
              new URL(req.url, "http://localhost").pathname.slice(1) ||
              "index.html";
            const alvo = path.resolve(root, parte);
            if (
              !alvo.startsWith(root + path.sep) ||
              !alvo.endsWith(".html") ||
              !fs.existsSync(alvo)
            )
              return next();
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.end(
              fs
                .readFileSync(alvo, "utf8")
                .replaceAll(
                  /<script[^>]*src="\/assets\/principal-[^>]*><\/script>/g,
                  '<script type="module" src="/principal.ts"></script>',
                )
                .replaceAll(/<link [^>]*href="\/assets\/principal-[^>]+>/g, ""),
            );
          });
        },
      },
    ],
  });
  await server.listen();
  server.printUrls();
};
