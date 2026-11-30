import { test, expect } from '@playwright/test';

test('CT-07 - login com senha incorreta mostra erro', async ({ page }) => {
  await page.goto('/login');

  await page.getByPlaceholder('Email').fill(process.env.E2E_EMAIL);
  await page.getByPlaceholder('Senha').fill('senha_incorreta_123');

  await page.getByRole('button', { name: 'Entrar' }).click();

  await expect(page.locator('.login-erro')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test('CT-08 - usuário sem login é redirecionado para /login', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByPlaceholder('Email')).toBeVisible();
  await expect(page.getByPlaceholder('Senha')).toBeVisible();
});


