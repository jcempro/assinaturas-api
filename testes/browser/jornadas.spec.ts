/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";

test("tema, conta, compra e cancelamento com preservação do ciclo", async ({
  page,
  browser,
}) => {
  console.log(browser.version());
  const botao = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await botao("Tema escuro").click();
  await page.getByText("Ver meus acessos").click();
  await expect(page.locator("html")).toHaveAttribute("data-tema", "escuro");
  await botao("Revisar renovação").click();
  await botao("Cancelar renovação").click();
  await botao("Manter renovação").click();
  await botao("Cancelar renovação").click();
  await botao("Confirmar cancelamento").click();
  await expect(page.getByText("Renovação encerrada")).toBeVisible();
  await botao("Todos os produtos").click();
  await page
    .getByRole("button", { name: /Gerenciar/ })
    .last()
    .click();
  await botao("Revisar oferta").click();
  await botao("Aceitar e continuar").click();
  await expect(page.getByText("Aguardando confirmação")).toBeVisible();
  await botao("Simular pagamento confirmado").click();
  await botao("Recibos e privacidade").click();
  await botao("Confirmar solicitação").click();
  await expect(page.getByRole("status")).toContainText("EX-1042");
});
test("administração isolada", async ({ page }) => {
  await page.goto("/admin/");
  page.on("dialog", (d) => d.accept());
  await page.getByLabel(/Justificativa/).fill("Revisão anual");
  await page.getByText("Nova versão").click();
  await page.getByText("Simular oferta").click();
  await page.getByText("Salvar rascunho").click();
  await page.getByText("Publicar", { exact: true }).click();
  await expect(page.getByText("Publicada", { exact: false })).toHaveCount(1);
  await page.getByLabel(/Justificativa/).fill("Revisão do lote recebido");
  await page.getByRole("button", { name: "Reagendar verificação" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Eventos reagendados em caderno · 1",
  );
  await expect(page.getByText(/Em processamento/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Reagendar verificação" }),
  ).toHaveCount(0);
});
test("preço em USD mostra total em reais, fonte e dia na demonstração isolada", async ({
  page,
}) => {
  await page.goto("/admin/");
  await page.getByText("Nova versão").click();
  await page.getByLabel("Moeda de referência").selectOption("USD");
  await page.getByLabel(/Centavos de dólar/).fill("200");
  await page.getByText("Simular oferta").click();
  await expect(page.getByText(/11,30/)).toBeVisible();
  await expect(page.getByText(/PTAX de venda/)).toContainText("5,65200");
  await expect(page.getByText(/Exemplo histórico/)).toBeVisible();
});
test("leitura sem JavaScript", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto("/");
  await page.getByText("Guia de integração").click();
  await page
    .getByRole("link", { name: "Integração", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Primeira consulta" }),
  ).toBeVisible();
  await page.close();
});
test("mapas de serviços e segurança funcionam sem scripts ou consultas externas", async ({
  browser,
  browserName,
}) => {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 800 },
  });
  const externos: string[] = [];
  await page.route("**/*", async (rota) => {
    if (new URL(rota.request().url()).hostname === "127.0.0.1")
      return rota.continue();
    externos.push(rota.request().resourceType());
    await rota.abort();
  });
  await page.goto("/docs/");
  for (const [nome, quantidade] of [
    ["Serviços e limites", 6],
    ["Preço e câmbio", 0],
    ["Mercado Pago", 1],
    ["Credenciais e segurança", 3],
    ["Preparar o serviço", 0],
  ] as const) {
    await page.getByRole("link", { name: nome, exact: true }).first().click();
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.locator("ol.fluxo")).toHaveCount(quantidade);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (
        browserName === "chromium" &&
        quantidade === 6 &&
        [390, 1440].includes(width)
      ) {
        await page.locator("ol.fluxo").first().scrollIntoViewIfNeeded();
        await page.screenshot({
          path: "dist/capturas/servicos-" + width + ".png",
        });
      }
    }
  }
  expect(externos).toEqual([]);
  await page.close();
});
test("preferência indisponível não impede a navegação", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error();
      },
    }),
  );
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByText("Ir ao conteúdo")).toBeFocused();
  await page.getByRole("button", { name: "Tema escuro" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-tema", "escuro");
});
test("larguras de referência e acessibilidade automática", async ({
  page,
  browserName,
}) => {
  test.setTimeout(150000);
  for (const [nome, url] of Object.entries({
    site: "/",
    portal: "/portal/",
    admin: "/admin/",
    docs: "/docs/",
    erro: "/404.html",
  })) {
    await page.goto(url);
    await expect(page.locator("h1").first()).toBeVisible();
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width === 768 ? 450 : 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        nome + " " + width,
      ).toBeLessThanOrEqual(width);
      if (browserName === "chromium" && [390, 1440].includes(width))
        await page.screenshot({
          path: "dist/capturas/" + nome + "-" + width + ".png",
        });
    }
    if (browserName === "chromium") {
      for (const tema of ["claro", "escuro"]) {
        if (tema === "escuro")
          await page.getByRole("button", { name: "Tema escuro" }).click();
        const r = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        expect
          .soft(
            r.violations.map((v) => [v.id, v.nodes[0].target]),
            nome + " " + tema,
          )
          .toEqual([]);
      }
      await page.screenshot({ path: "dist/capturas/" + nome + "-escuro.png" });
      await page.getByRole("button", { name: "Tema escuro" }).click();
    }
  }
});
