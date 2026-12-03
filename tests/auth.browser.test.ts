import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { hash } from '@node-rs/argon2';
import { freePort, startNext, startPostgres } from './helpers/postgres';

test('browser: admin entry, help navigation, required password change and mobile layout', { timeout: 180_000 }, async () => {
  const db = await startPostgres();
  let app: Awaited<ReturnType<typeof startNext>> | undefined;
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    await promisify(execFile)(process.execPath, ['--import', 'tsx', 'scripts/db-migrate.ts'], {
      windowsHide: true, env: { ...process.env, DATABASE_URL: db.url, DATABASE_ADMIN_URL: db.url, DATABASE_SSL: 'false' },
    });
    const password = 'Temporary-browser-test-1234';
    const newPassword = 'My-new-browser-password-1234';
    const user = await db.pool.query<{ id: string }>(`INSERT INTO app_private.admin_users
      (username_display,username_normalized,password_hash,roles,temporary_credential_expires_at)
      VALUES ('Browser.Admin','browser.admin',$1,ARRAY['admin'],now()+interval '24 hours')
      RETURNING id`,
    [await hash(password, { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 })]);
    await db.pool.query(`INSERT INTO app_private.admin_forms
      (owner_id, catalog_key, title, description, status, definition_state, published_at)
      VALUES ($1, 'PENRISK', 'PENRISK', 'Esta avaliação ajuda a identificar seu risco.', 'unpublished', 'incomplete', now()),
             ($1, 'QUALIPEN', 'QUALIPEN', 'Esta avaliação ajuda a entender o impacto da doença.', 'published', 'complete', now())`,
    [user.rows[0].id]);
    const base = `http://127.0.0.1:${await freePort()}`;
    app = await startNext(db.url, base);
    browser = await chromium.launch({ headless: true, channel: process.env.AUTH_BROWSER_CHANNEL || 'msedge' });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(`${base}/admin`);
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeEnabled();
    await expect(page.getByLabel('Nome de usuário', { exact: true })).toHaveAttribute('maxlength', '64');
    const passwordInput = page.getByLabel('Senha', { exact: true });
    await expect(passwordInput).toHaveAttribute('maxlength', '128');
    await page.getByRole('button', { name: 'Mostrar senha', exact: true }).click();
    await expect(passwordInput).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Ocultar senha', exact: true }).click();
    await expect(passwordInput).toHaveAttribute('type', 'password');
    await page.getByLabel('Nome de usuário', { exact: true }).fill('browser.admin');
    await page.getByLabel('Senha', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/alterar-senha/, { timeout: 30_000 });
    await page.getByLabel('Senha atual', { exact: true }).fill(password);
    await page.getByLabel('Nova senha', { exact: true }).fill(newPassword);
    await page.getByLabel('Confirme a nova senha', { exact: true }).fill(newPassword);
    await page.getByRole('button', { name: 'Alterar senha', exact: true }).click();
    await expect(page).toHaveURL(`${base}/admin/formularios`, { timeout: 30_000 });
    const greeting = page.getByRole('heading', { name: 'Bem-vindo, Browser.Admin', level: 1 });
    await expect(greeting).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Meus Formulários', level: 2 })).toBeVisible();
    const adminNav = page.getByRole('navigation', { name: 'Navegação administrativa' });
    const formsLink = adminNav.getByRole('link', { name: /^meus formulários$/i });
    const helpLink = adminNav.getByRole('link', { name: 'Ajuda', exact: true });
    await expect(adminNav.getByRole('link')).toHaveCount(2);
    await expect(formsLink).toHaveAttribute('aria-current', 'page');
    await page.setViewportSize({ width: 320, height: 844 });
    await helpLink.click();
    await expect(page).toHaveURL(`${base}/admin/ajuda`);
    await expect(page.getByRole('heading', { name: 'Ajuda', level: 1 })).toBeVisible();
    await expect(helpLink).toHaveAttribute('aria-current', 'page');
    await expect(page.getByText('Crie um novo formulário para começar.', { exact: false })).toBeVisible();
    const helpContent = page.getByRole('main');
    await expect(helpContent.getByRole('link', { name: 'Novo Formulário', exact: true })).toHaveCount(0);
    await expect(helpContent.getByRole('link', { name: 'Ir para Meus Formulários', exact: true })).toHaveCount(0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
    await page.screenshot({ path: path.join('.auth-test', 'ajuda-mobile.png') });
    const helpIndex = page.getByRole('navigation', { name: 'Seções da ajuda' });
    await helpIndex.getByRole('link', { name: 'Criar e editar', exact: true }).click();
    await expect(page).toHaveURL(`${base}/admin/ajuda#criar-editar`);
    await expect(page.getByRole('heading', { name: 'Criar e editar formulários' })).toBeInViewport();
    await helpIndex.getByRole('link', { name: 'Perguntas frequentes', exact: true }).click();
    const questionName = 'O endereço público muda depois de republicar?';
    const question = page.getByRole('button', { name: questionName });
    await expect(question).toHaveAttribute('aria-expanded', 'false');
    await question.click();
    await expect(question).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('region', { name: questionName })).toBeVisible();
    await formsLink.click();
    await expect(page).toHaveURL(`${base}/admin/formularios`);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${base}/admin`);
    await expect(page).toHaveURL(`${base}/admin/formularios`);
    await expect(page.getByTestId('form-row')).toHaveCount(2);
    await expect(page.getByText('Não publicado', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Editar QUALIPEN', exact: true })).toHaveCount(0);
    await page.getByRole('link', { name: 'QUALIPEN', exact: true }).click();
    await expect(page.getByText(/para editar, despublique-o/i)).toBeVisible();
    await expect(page.getByTestId('save-form')).toBeDisabled();
    await page.getByTestId('back-form').click();
    await page.getByRole('link', { name: 'Editar PENRISK', exact: true }).click();
    await expect(page.getByTestId('save-form')).toBeEnabled();
    const title = page.getByRole('textbox', { name: /^Nome do Formulário/ });
    await title.fill('PENRISK teste');
    await helpLink.click();
    const leaveDialog = page.getByTestId('leave-dialog');
    await expect(leaveDialog).toBeVisible();
    await leaveDialog.getByRole('button', { name: 'Continuar editando', exact: true }).click();
    await title.fill('PENRISK');
    await page.getByTestId('back-form').click();
    await page.getByLabel('Buscar formulários', { exact: true }).fill('PENRISK');
    await expect(page.getByTestId('form-row')).toHaveCount(1);
    await page.getByLabel('Buscar formulários', { exact: true }).fill('');
    await expect(page.getByTestId('form-row')).toHaveCount(2);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, 'admin page must fit a mobile viewport');
    const cookies = await page.context().cookies();
    assert.ok(cookies.find(cookie => cookie.name === 'admin_session' && cookie.httpOnly && cookie.sameSite === 'Strict'));
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    await page.screenshot({ path: path.join('.auth-test', 'admin-mobile.png'), fullPage: true });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.screenshot({ path: path.join('.auth-test', 'admin-desktop.png'), fullPage: true });
    await db.pool.query(`
      insert into app_private.admin_forms (owner_id, catalog_key, title, description, status, definition_state)
      select $1, 'BROWSER_EXTRA_' || item, 'Formulário extra ' || item, 'Registro de paginação', 'unpublished', 'incomplete'
        from generate_series(1, 50) as item
    `, [user.rows[0].id]);
    await page.setViewportSize({ width: 375, height: 844 });
    await page.reload();
    await expect(page.getByTestId('form-row')).toHaveCount(6);
    await expect(page.getByText('…', { exact: true })).toBeVisible();
    const manyFormsOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(manyFormsOverflow, false, 'pagination must fit a narrow mobile viewport');
    await page.getByRole('button', { name: 'Página 2', exact: true }).click();
    await expect(page.getByTestId('form-row')).toHaveCount(6);
    await page.getByRole('button', { name: 'Sair', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/login/, { timeout: 30_000 });
    await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeEnabled();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.screenshot({ path: path.join('.auth-test', 'login-desktop.png'), fullPage: true });
    await page.goto(`${base}/admin/ajuda`);
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.getByLabel('Nome de usuário', { exact: true }).fill('browser.admin');
    await page.getByLabel('Senha', { exact: true }).fill(newPassword);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(page).toHaveURL(`${base}/admin/formularios`, { timeout: 30_000 });
    await expect(greeting).toBeVisible();
    await page.goto(`${base}/admin/login`);
    await expect(page).toHaveURL(`${base}/admin/formularios`);
    await helpLink.click();
    await expect(page.getByRole('heading', { name: 'Ajuda', level: 1 })).toBeVisible();
    await page.screenshot({ path: path.join('.auth-test', 'ajuda-desktop.png') });
    await page.getByRole('link', { name: /^câncer de pênis, meus formulários$/i }).click();
    await expect(page).toHaveURL(`${base}/admin/formularios`);
    await helpLink.click();
    await page.getByRole('button', { name: 'Sair', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
  } finally {
    await browser?.close();
    await app?.stop();
    await db.stop();
  }
});
