import { test, expect } from "@playwright/test";

test("CT-01 - deve criar uma tarefa", async ({ page }) => {
  // Faz login
  await page.goto("/login");

  await page.getByPlaceholder("Email").fill(process.env.E2E_EMAIL);
  await page.getByPlaceholder("Senha").fill(process.env.E2E_SENHA);

  await page.getByRole("button", { name: "Entrar" }).click();

  // Aguarda entrar no Kanban
  await expect(page).toHaveURL("/");

  // Abre o formulário de nova tarefa
  await page
    .locator(".kanban-coluna")
    .filter({
      has: page.getByRole("heading", { name: "A Fazer" }),
    })
    .getByRole("button", { name: "+" })
    .click();

  // Preenche os campos
  const descricao = `Tarefa E2E ${Date.now()}`;

  await page.getByPlaceholder("Descreva a tarefa").fill(descricao);

  await page.locator("#tarefa-prioridade").selectOption({ index: 0 });
  await page.locator("#tarefa-projeto").selectOption({ index: 1 });
  await page.locator("#tarefa-responsavel").selectOption({ index: 0 });

  // Salva
  await page.getByRole("button", { name: "Salvar" }).click();

  await page.waitForTimeout(1500);

  await page.waitForTimeout(1000);

  console.log(
    "Erros apresentados pelo formulário:",
    await page.locator("li").allTextContents(),
  );

  console.log(
    "Formulário continua aberto:",
    await page.getByRole("heading", { name: "Nova tarefa" }).isVisible(),
  );

  // Confirma que a tarefa apareceu
  await expect(
    page.locator(".card").filter({ hasText: descricao }),
  ).toBeVisible();
});
