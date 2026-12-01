import { test, expect } from "@playwright/test";

test("CT-01 - deve criar uma tarefa", async ({ page }) => {
  // Faz login
  await page.goto("/login");

  await page.getByPlaceholder("Email").fill(process.env.E2E_EMAIL);
  await page.getByPlaceholder("Senha").fill(process.env.E2E_SENHA);

  await page.getByRole("button", { name: "Entrar" }).click();

  // Aguarda entrar no Kanban
  await expect(page).toHaveURL("/");

  // Aguarda as tarefas terminarem de carregar
  await expect(page.locator(".card").first()).toBeVisible();

  // Abre o formulário de nova tarefa na coluna A Fazer
  await page
    .locator(".kanban-coluna")
    .filter({
      has: page.getByRole("heading", { name: "A Fazer" }),
    })
    .getByRole("button", { name: "+" })
    .click();

  // Cria uma descrição única
  const descricao = `Tarefa E2E ${Date.now()}`;

  // Preenche os campos
  await page.getByPlaceholder("Descreva a tarefa").fill(descricao);

  await page.locator("#tarefa-prioridade").selectOption({ index: 0 });
  await page.locator("#tarefa-projeto").selectOption({ index: 1 });
  await page.locator("#tarefa-responsavel").selectOption({ index: 0 });

  // Registra as requisições enviadas para a API
  page.on("request", (request) => {
    if (request.url().includes("/tarefas") && request.method() === "POST") {
      console.log("REQUISIÇÃO:", request.method(), request.url());
      console.log("DADOS ENVIADOS:", request.postData());
    }
  });

  // Registra as respostas recebidas da API
  page.on("response", async (response) => {
    if (
      response.url().includes("/tarefas") &&
      response.request().method() === "POST"
    ) {
      console.log("RESPOSTA DA API:", response.status());

      if (!response.ok()) {
        console.log("ERRO DA API:", await response.text());
      }
    }
  });

  // Salva a tarefa
  await page.getByRole("button", { name: "Salvar" }).click();

  // Confirma que não existem erros no formulário
  console.log(
    "ERROS DO FORMULÁRIO:",
    await page.locator("ul li").allTextContents(),
  );

  // Confirma que a tarefa apareceu
  await expect(
    page.locator(".card").filter({ hasText: descricao }),
  ).toBeVisible();

  // Atualiza a página (F5)
  await page.reload();

  // Confirma que a tarefa continua salva
  await expect(
    page.locator(".card").filter({ hasText: descricao }),
  ).toBeVisible();
});

test("CT-03 - deve mover uma tarefa para Em Andamento", async ({ page }) => {
  // Faz login
  await page.goto("/login");

  await page.getByPlaceholder("Email").fill(process.env.E2E_EMAIL);
  await page.getByPlaceholder("Senha").fill(process.env.E2E_SENHA);

  await page.getByRole("button", { name: "Entrar" }).click();

  // Aguarda entrar no Kanban
  await expect(page).toHaveURL("/");

  // Aguarda as tarefas carregarem
  await expect(page.locator(".card").first()).toBeVisible();

  // Localiza uma tarefa na coluna A Fazer
  const colunaAFazer = page.locator(".kanban-coluna").filter({
    has: page.getByRole("heading", { name: "A Fazer" }),
  });

  const tarefa = colunaAFazer.locator(".card").first();

  // Guarda o texto da tarefa
  const descricao = await tarefa.locator("p").first().textContent();

  // Clica no botão para avançar a tarefa
  await tarefa.getByRole("button", { name: "→" }).click();

  // Confirma que a tarefa apareceu em Em Andamento
  const colunaAndamento = page.locator(".kanban-coluna").filter({
    has: page.getByRole("heading", { name: "Em Andamento" }),
  });

  await expect(
    colunaAndamento.locator(".card").filter({ hasText: descricao }),
  ).toBeVisible();
});

test("CT-04 - deve excluir uma tarefa", async ({ page }) => {
  // Faz login
  await page.goto("/login");

  await page.getByPlaceholder("Email").fill(process.env.E2E_EMAIL);
  await page.getByPlaceholder("Senha").fill(process.env.E2E_SENHA);

  await page.getByRole("button", { name: "Entrar" }).click();

  // Aguarda as tarefas carregarem
  await expect(page.locator(".card").first()).toBeVisible();

  // Localiza a primeira tarefa do Kanban
  const tarefa = page.locator(".card").first();

  // Guarda o texto da tarefa antes de excluir
  const descricao = await tarefa.locator("p").first().textContent();

  // Clica no botão de excluir
  await tarefa.getByTitle("Excluir tarefa").click();

  // Confirma que a tarefa foi excluída
  await expect(
    page.locator(".card").filter({ hasText: descricao }),
  ).toHaveCount(0);

  // Atualiza a página (F5)
  await page.reload();

  // Aguarda o Kanban carregar novamente
  await expect(page.getByRole("heading", { name: "A Fazer" })).toBeVisible();

  // Confirma que a tarefa continua excluída
  await expect(
    page.locator(".card").filter({ hasText: descricao }),
  ).toHaveCount(0);
});

test("CT-02 - não deve permitir criar tarefa com texto vazio", async ({
  page,
}) => {
  // Faz login
  await page.goto("/login");

  await page.getByPlaceholder("Email").fill(process.env.E2E_EMAIL);
  await page.getByPlaceholder("Senha").fill(process.env.E2E_SENHA);

  await page.getByRole("button", { name: "Entrar" }).click();

  // Aguarda o Kanban carregar
  await expect(page.getByRole("heading", { name: "A Fazer" })).toBeVisible();

  // Localiza a coluna A Fazer
  const colunaAFazer = page.locator(".kanban-coluna").filter({
    has: page.getByRole("heading", { name: "A Fazer" }),
  });

  // Clica no botão + para abrir o formulário
  await colunaAFazer.locator(".kanban-btn-add").click();

  // Aguarda o formulário aparecer
  await expect(page.locator("#tarefa-texto")).toBeVisible();

  // Tenta salvar sem preencher o texto
  await page.getByRole("button", { name: "Salvar" }).click();

  // Confirma que o formulário continua aberto
  await expect(page.locator("#tarefa-texto")).toBeVisible();

  // Confirma que o campo continua vazio
  await expect(page.locator("#tarefa-texto")).toHaveValue("");
});
