
import { test, expect } from "@playwright/test";

// Faz login no sistema
async function fazerLogin(page) {
  await page.goto("/login");

  await page.getByPlaceholder("Email").fill(process.env.E2E_EMAIL);
  await page.getByPlaceholder("Senha").fill(process.env.E2E_SENHA);

  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "A Fazer" })).toBeVisible();
}

// Localiza uma coluna do Kanban pelo título
function coluna(page, titulo) {
  return page.locator(".kanban-coluna").filter({
    has: page.getByRole("heading", { name: titulo }),
  });
}

test("ciclo de vida de uma tarefa: criar, mover e excluir", async ({ page }) => {
  const nome = `Tarefa E2E ${Date.now()}`;

  await fazerLogin(page);

  // CT-01 - Criar uma tarefa
  await expect(page.locator(".card").first()).toBeVisible();

  const colunaAFazer = coluna(page, "A Fazer");

  await colunaAFazer.locator(".kanban-btn-add").click();

  await page.locator("#tarefa-texto").fill(nome);
  await page.locator("#tarefa-prioridade").selectOption({ index: 0 });
  await page.locator("#tarefa-projeto").selectOption({ index: 1 });
  await page.locator("#tarefa-responsavel").selectOption({ index: 0 });

  await page.getByRole("button", { name: "Salvar" }).click();

  // Confirma que a tarefa apareceu em A Fazer
  await expect(
    colunaAFazer.locator(".card").filter({ hasText: nome })
  ).toBeVisible();

  // F5 - Confirma que a tarefa continua salva
  await page.reload();

  await expect(
    coluna(page, "A Fazer").locator(".card").filter({ hasText: nome })
  ).toBeVisible();

  // CT-03 - Mover para Em Andamento
  const card = page.locator(".card").filter({ hasText: nome });

  await card.getByRole("button", { name: "→" }).click();

  await expect(
    coluna(page, "Em Andamento").locator(".card").filter({ hasText: nome })
  ).toBeVisible();

  // CT-04 - Excluir a tarefa
  const cardEmAndamento = coluna(page, "Em Andamento")
    .locator(".card")
    .filter({ hasText: nome });

  await cardEmAndamento.getByTitle("Excluir tarefa").click();

  await expect(
    page.locator(".card").filter({ hasText: nome })
  ).toHaveCount(0);

  // F5 - Confirma que a tarefa continua excluída do banco
  await page.reload();

  await expect(page.getByRole("heading", { name: "A Fazer" })).toBeVisible();

  await expect(
    page.locator(".card").filter({ hasText: nome })
  ).toHaveCount(0);
});
