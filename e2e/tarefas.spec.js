import { test, expect } from "@playwright/test";

// Faz login no sistema

async function fazerLogin(page) {
  await page.goto("/login");

  await page.getByPlaceholder("Email").fill(process.env.E2E_EMAIL);
  await page.getByPlaceholder("Senha").fill(process.env.E2E_SENHA);

  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page).toHaveURL("/");

  await expect(page.getByRole("heading", { name: "A Fazer" })).toBeVisible();

  // Aguarda a API carregar pelo menos uma prioridade
  await expect(
    page.locator(".filtro-prioridade select option").nth(1),
  ).toBeAttached({ timeout: 15000 });
}

// Localiza uma coluna do Kanban pelo título
function coluna(page, titulo) {
  return page.locator(".kanban-coluna").filter({
    has: page.getByRole("heading", { name: titulo }),
  });
}

// Seleciona uma opção válida de um select

async function selecionarOpcaoValida(locator, nomeCampo, indice = 0) {
  await expect(locator).toBeVisible();

  const opcoes = await locator.locator("option").evaluateAll((items) =>
    items.map((option, index) => ({
      index,
      texto: option.textContent.trim(),
      value: option.value,
      disabled: option.disabled,
    })),
  );

  console.log(`\nOpções de ${nomeCampo}:`, opcoes);

  const validas = opcoes.filter(
    (option) => option.value.trim() !== "" && !option.disabled,
  );

  if (!validas.length) {
    throw new Error(`O campo "${nomeCampo}" não possui opções válidas.`);
  }

  const opcao = validas[indice];

  if (!opcao) {
    throw new Error(`Não existe opção ${indice} para "${nomeCampo}".`);
  }

  await locator.selectOption(opcao.value);
}

test("ciclo de vida de uma tarefa: criar, mover e excluir", async ({
  page,
}) => {
  const nome = `Tarefa E2E ${Date.now()}`;

  await fazerLogin(page);

  // CT-01 - Criar uma tarefa
  const colunaAFazer = coluna(page, "A Fazer");

  await colunaAFazer.locator(".kanban-btn-add").click();

  await expect(page.locator("#tarefa-texto")).toBeVisible();

  await page.locator("#tarefa-texto").fill(nome);

  await selecionarOpcaoValida(page.locator("#tarefa-prioridade"), "Prioridade");

  await selecionarOpcaoValida(page.locator("#tarefa-projeto"), "Projeto", 1);

  await selecionarOpcaoValida(
    page.locator("#tarefa-responsavel"),
    "Responsável",
  );

  // Verifica os dados antes de salvar
  console.log("Tarefa:", await page.locator("#tarefa-texto").inputValue());
  console.log(
    "Prioridade:",
    await page.locator("#tarefa-prioridade").inputValue(),
  );
  console.log("Projeto:", await page.locator("#tarefa-projeto").inputValue());
  console.log(
    "Responsável:",
    await page.locator("#tarefa-responsavel").inputValue(),
  );

  // Salva a tarefa
  await page.getByRole("button", { name: "Salvar" }).click();

  // Confirma que a tarefa apareceu em A Fazer
  const tarefaCriada = colunaAFazer.locator(".card").filter({ hasText: nome });

  await expect(tarefaCriada).toBeVisible({ timeout: 15000 });

  // F5 - Confirma que a tarefa continua salva
  await page.reload();

  await expect(page.getByRole("heading", { name: "A Fazer" })).toBeVisible();

  await expect(
    coluna(page, "A Fazer").locator(".card").filter({ hasText: nome }),
  ).toBeVisible({ timeout: 15000 });

  // CT-03 - Mover para Em Andamento
  const card = page.locator(".card").filter({ hasText: nome });

  await card.getByRole("button", { name: "→" }).click();

  await expect(
    coluna(page, "Em Andamento").locator(".card").filter({ hasText: nome }),
  ).toBeVisible({ timeout: 15000 });

  // CT-04 - Excluir a tarefa
  const cardEmAndamento = coluna(page, "Em Andamento")
    .locator(".card")
    .filter({ hasText: nome });

  await cardEmAndamento.getByTitle("Excluir tarefa").click();

  await expect(page.locator(".card").filter({ hasText: nome })).toHaveCount(0);

  // F5 - Confirma que a tarefa continua excluída do banco
  await page.reload();

  await expect(page.getByRole("heading", { name: "A Fazer" })).toBeVisible();

  await expect(page.locator(".card").filter({ hasText: nome })).toHaveCount(0);
});
