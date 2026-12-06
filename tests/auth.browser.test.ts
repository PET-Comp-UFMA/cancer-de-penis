import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { hash } from '@node-rs/argon2';
import { freePort, startNext, startPostgres } from './helpers/postgres';

test('browser: admin entry, help navigation, required password change and mobile layout', { timeout: 180_000 }, async (context) => {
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
    const title = page.getByRole('textbox', { name: /^Nome do Formulário/ });
    await page.getByRole('link', { name: 'QUALIPEN', exact: true }).click();
    await expect(page.getByText(/para editar, despublique-o/i)).toBeVisible();
    await expect(title).toBeDisabled();
    await page.getByTestId('back-form').click();
    await page.getByRole('link', { name: 'Editar PENRISK', exact: true }).click();
    await expect(title).toBeEnabled();
    const leaveDialog = page.getByRole('dialog', { name: 'Sair sem salvar?', exact: true });
    await title.fill('PENRISK teste');
    await formsLink.click();
    await expect(leaveDialog).toBeVisible();
    await leaveDialog.getByRole('button', { name: 'Continuar editando', exact: true }).click();
    await expect(title).toHaveValue('PENRISK teste');
    await helpLink.click();
    await expect(leaveDialog).toBeVisible();
    await leaveDialog.getByRole('button', { name: 'Continuar editando', exact: true }).click();
    await expect(title).toHaveValue('PENRISK teste');
    await page.getByTestId('back-form').click();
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

    await context.test('cria um formulário em quatro etapas e usa a ordem dos domínios no questionário', async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole('link', { name: 'Novo formulário', exact: true }).click();
      const editor = page.getByTestId('editor');
      const next = editor.getByTestId('next-step');
      const preview = editor.getByTestId('form-page-preview');
      await expect(title).toHaveAttribute('aria-invalid', 'true');
      const formDescription = editor.getByLabel('Descrição', { exact: true });
      await expect(formDescription).toHaveAttribute('aria-invalid', 'false');
      await expect(next).toBeDisabled();
      await expect(editor.getByTestId('questions-step')).toHaveCount(0);
      await expect(editor.getByText(/1200 × 1000 px.*2 MB/)).toBeVisible();
      await expect(preview).toHaveCount(0);
      const imageInput = editor.locator('label').filter({ hasText: 'Adicionar imagem' }).locator('input[type="file"]');
      await imageInput.setInputFiles(path.resolve('public/footer-ufma.png'));
      await expect(preview).toBeVisible();
      const previewImage = preview.locator('img[src^="data:image/png"]');
      await expect(previewImage).toBeVisible();
      await expect.poll(() => previewImage.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
      await expect(preview.getByText('Nome do formulário', { exact: true })).toBeVisible();
      await title.fill('Formulário multidomínio de teste');
      await expect(title).toHaveAttribute('aria-invalid', 'false');
      await formDescription.fill('Descrição exibida na prévia');
      await expect(preview.getByText('Formulário multidomínio de teste', { exact: true })).toBeVisible();
      await expect(preview.getByText('Descrição exibida na prévia', { exact: true })).toBeVisible();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect.poll(async () => {
        const field = await title.boundingBox();
        const figure = await preview.boundingBox();
        return Boolean(field && figure && figure.x >= field.x + field.width && figure.y < field.y + field.height);
      }).toBe(true);
      await page.setViewportSize({ width: 390, height: 844 });
      await next.click();
      await expect(editor.getByRole('heading', { name: /Domínios de avaliação/ })).toBeVisible();
      await expect(next).toBeDisabled();

      const domainNames = ['Primeiro domínio', 'Segundo domínio'];
      const domainCards = editor.getByTestId('dimension-card');
      await expect(domainCards.first()).toContainText('Primeiro domínio');
      const dialog = page.getByRole('dialog');
      const domainNameInput = dialog.getByRole('textbox', { name: 'Nome do domínio', exact: true });
      const saveDomain = dialog.getByRole('button', { name: 'Salvar', exact: true });
      const nameDomain = async (name: string) => {
        await domainNameInput.fill(name);
        await saveDomain.click();
        await expect(dialog).toBeHidden();
      };
      const removeFirst = editor.getByRole('button', { name: 'Remover domínio 1', exact: true });
      await expect(domainCards).toHaveCount(1);
      await expect(removeFirst).toHaveCount(0);
      const addDomain = editor.getByTestId('add-dimension');
      await expect(addDomain).toBeEnabled();
      await addDomain.click();
      await nameDomain('Domínio criado pelo botão');
      const firstDomain = domainCards.first();
      await expect(domainCards).toHaveCount(1);
      await expect(firstDomain.getByText('Domínio criado pelo botão', { exact: true })).toBeVisible();
      const rename = firstDomain.getByRole('button', { name: 'Renomear nome do domínio', exact: true });
      const inlineName = firstDomain.getByRole('textbox', { name: 'Nome do domínio', exact: true });
      await rename.hover();
      await expect(page.getByRole('tooltip', { name: 'Renomear nome do domínio', exact: true })).toBeVisible();
      await rename.click();
      await expect(inlineName).toBeFocused();
      await inlineName.fill('');
      await expect(inlineName).toHaveAttribute('aria-invalid', 'true');
      await inlineName.fill('Nome inicial');
      await expect(inlineName).toHaveAttribute('aria-invalid', 'false');
      await inlineName.press('Enter');
      await firstDomain.getByText('Nome inicial', { exact: true }).dblclick();
      await expect(inlineName).toHaveValue('Nome inicial');
      await expect.poll(() => inlineName.evaluate((input: HTMLInputElement) => [input.selectionStart, input.selectionEnd]))
        .toEqual([0, 'Nome inicial'.length]);
      await expect(dialog).toHaveCount(0);
      await inlineName.fill('Nome descartado');
      await inlineName.press('Escape');
      await firstDomain.getByText('Nome inicial', { exact: true }).dblclick();
      await inlineName.fill(domainNames[0]);
      await next.focus();
      await expect(firstDomain.getByText(domainNames[0], { exact: true })).toBeVisible();
      await expect(firstDomain.getByText('Obrigatório', { exact: true })).toHaveCount(0);
      await expect(next).toBeEnabled();

      await editor.getByTestId('add-dimension').click();
      await expect(domainNameInput).toHaveAttribute('aria-invalid', 'true');
      await domainNameInput.fill('Domínio pendente');
      await expect(domainNameInput).toHaveAttribute('aria-invalid', 'false');
      await nameDomain('Domínio temporário');
      await editor.getByRole('button', { name: 'Remover domínio 2', exact: true }).click();
      await expect(domainCards).toHaveCount(1);
      await editor.getByTestId('add-dimension').click();
      await nameDomain(domainNames[1]);
      await expect(removeFirst).toHaveCount(0);
      await expect(domainCards.getByText('0 perguntas', { exact: true })).toHaveCount(2);
      const names = domainCards.getByText(/^(Primeiro|Segundo) domínio$/);
      const firstUp = editor.getByRole('button', { name: 'Mover domínio 1 para cima', exact: true });
      const firstDown = editor.getByRole('button', { name: 'Mover domínio 1 para baixo', exact: true });
      const secondUp = editor.getByRole('button', { name: 'Mover domínio 2 para cima', exact: true });
      await expect(firstUp).toBeDisabled();
      await expect(editor.getByRole('button', { name: 'Mover domínio 2 para baixo', exact: true })).toBeDisabled();
      await secondUp.click();
      const questionOrder = [domainNames[1], domainNames[0]];
      await expect(names).toHaveText(questionOrder);
      await expect(removeFirst).toHaveCount(0);
      await firstDown.click();
      await expect(names).toHaveText(domainNames);
      await secondUp.click();
      await expect(names).toHaveText(questionOrder);
      await expect(editor.getByTestId('questions-step')).toHaveCount(0);
      await page.setViewportSize({ width: 320, height: 844 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
      await page.setViewportSize({ width: 390, height: 844 });
      await next.click();
      await expect(next).toBeDisabled();
      const selectDomain = async (name: string) => {
        await editor.getByRole('combobox', { name: 'Domínio de avaliação' }).click();
        await page.getByRole('option', { name, exact: true }).click();
      };

      for (const [index, domainName] of domainNames.entries()) {
        await selectDomain(domainName);
        const question = editor.getByTestId('question-card');
        await expect(question).toHaveCount(1);
        await expect(next).toBeDisabled();
        const prompt = question.getByLabel('Pergunta', { exact: true });
        const alternativeText = question.getByLabel('Texto da alternativa', { exact: true });
        const score = question.getByLabel('Pontuação', { exact: true });
        await expect(prompt).toHaveValue('');
        await expect(alternativeText.nth(0)).toHaveValue('');
        await expect(alternativeText.nth(1)).toHaveValue('');
        await expect(score.nth(0)).toHaveValue('');
        await expect(score.nth(1)).toHaveValue('');
        await expect(prompt).toHaveAttribute('aria-invalid', 'true');
        await expect(alternativeText.nth(0)).toHaveAttribute('aria-invalid', 'true');
        await expect(score.nth(0)).toHaveAttribute('aria-invalid', 'true');
        await prompt.fill(`Pergunta de teste ${index + 1}`);
        await expect(prompt).toHaveAttribute('aria-invalid', 'false');
        await alternativeText.nth(0).fill('Primeira opção');
        await expect(alternativeText.nth(0)).toHaveAttribute('aria-invalid', 'false');
        await alternativeText.nth(1).fill('Segunda opção');
        await score.nth(0).fill('-2');
        await expect(score.nth(0)).toHaveAttribute('aria-invalid', 'false');
        await score.nth(1).fill('0');
        await expect(score.nth(1)).toHaveAttribute('aria-invalid', 'false');
        if (index === 0) {
          await editor.getByRole('combobox', { name: 'Domínio de avaliação' }).click();
          const pendingDomainOption = page.getByRole('option', { name: domainNames[1], exact: true });
          await expect(pendingDomainOption).toHaveAttribute('aria-label', domainNames[1]);
          await expect(pendingDomainOption).toContainText('Pendente');
          await page.keyboard.press('Escape');
        }
      }

      await editor.getByRole('button', { name: 'Etapa Anterior' }).click();
      await expect(domainCards.getByText('1 pergunta', { exact: true })).toHaveCount(2);
      await expect(names).toHaveText(questionOrder);
      await next.click();
      await next.click();
      await expect(editor.getByRole('heading', { name: /Resultados por domínio/ })).toBeVisible();
      await expect(editor.getByTestId('save-form')).toBeEnabled();
      const publish = editor.getByTestId('publish-form');
      await expect(publish).toBeDisabled();
      await expect(editor.getByText('Adicione pelo menos uma faixa neste domínio.', { exact: true })).toBeVisible();
      for (const [index, domainName] of domainNames.entries()) {
        await selectDomain(domainName);
        await editor.getByTestId('add-band').click();
        const band = editor.getByTestId('result-band');
        const minimum = band.getByLabel('De (%)', { exact: true });
        const maximum = band.getByLabel('Até (%)', { exact: true });
        const risk = band.getByLabel('Resultado/Risco', { exact: true });
        await expect(minimum).toHaveAttribute('aria-invalid', 'true');
        await expect(maximum).toHaveAttribute('aria-invalid', 'true');
        await expect(risk).toHaveAttribute('aria-invalid', 'true');
        await minimum.fill('100');
        await maximum.fill('0');
        await risk.fill(`Faixa de teste ${index + 1}`);
        await expect(minimum).toHaveAttribute('aria-invalid', 'true');
        await expect(maximum).toHaveAttribute('aria-invalid', 'true');
        await expect(risk).toHaveAttribute('aria-invalid', 'false');
        await minimum.fill('0');
        await maximum.fill('75');
        await expect(editor.getByText('As faixas devem cobrir de 0 a 100%, sem lacunas ou sobreposições.', { exact: true })).toBeVisible();
        await expect(publish).toBeDisabled();
        await maximum.fill('100');
        await expect(minimum).toHaveAttribute('aria-invalid', 'false');
        await expect(maximum).toHaveAttribute('aria-invalid', 'false');
      }
      await expect(publish).toBeEnabled();

      // A saída limpa da etapa 04 não deve abrir a confirmação.
      await editor.getByTestId('save-form').click();
      await expect(page).toHaveURL(/\/admin\/formularios\/[\da-f-]{36}$/i);
      await next.click();
      await next.click();
      await next.click();
      await expect(editor.getByRole('heading', { name: /Resultados por domínio/ })).toBeVisible();
      await editor.getByRole('button', { name: 'Voltar para Meus Formulários', exact: true }).click();
      await expect(page).toHaveURL(`${base}/admin/formularios`);

      // Alterações na etapa 04 são protegidas; cancelar preserva os dados.
      await page.getByRole('link', { name: 'Formulário multidomínio de teste', exact: true }).click();
      await expect(title).toBeEnabled();
      await next.click();
      await next.click();
      await next.click();
      await selectDomain(domainNames[0]);
      const editedBand = editor.getByTestId('result-band');
      await editedBand.getByLabel('Resultado/Risco', { exact: true }).fill('Faixa alterada sem salvar');
      const leaveFromResults = editor.getByRole('button', { name: 'Voltar para Meus Formulários', exact: true });
      await leaveFromResults.click();
      await expect(leaveDialog).toBeVisible();
      await leaveDialog.getByRole('button', { name: 'Continuar editando', exact: true }).click();
      await expect(leaveDialog).toBeHidden();
      await expect(editedBand.getByLabel('Resultado/Risco', { exact: true })).toHaveValue('Faixa alterada sem salvar');

      // Navegar entre etapas não deve abrir a confirmação, mesmo com alterações.
      await editor.getByRole('button', { name: 'Etapa Anterior', exact: true }).click();
      await expect(editor.getByRole('heading', { name: /Perguntas por domínio/ })).toBeVisible();
      await expect(leaveDialog).toBeHidden();
      await editor.getByRole('button', { name: 'Próxima Etapa', exact: true }).click();
      await expect(editor.getByRole('heading', { name: /Resultados por domínio/ })).toBeVisible();
      await expect(leaveDialog).toBeHidden();
      await expect(editedBand.getByLabel('Resultado/Risco', { exact: true })).toHaveValue('Faixa alterada sem salvar');

      // Confirmar a saída descarta a alteração e retorna à lista.
      await leaveFromResults.click();
      await expect(leaveDialog).toBeVisible();
      await leaveDialog.getByRole('button', { name: 'Sair sem salvar', exact: true }).click();
      await expect(page).toHaveURL(`${base}/admin/formularios`);

      await page.getByRole('link', { name: 'Formulário multidomínio de teste', exact: true }).click();
      await expect(title).toBeEnabled();
      await next.click();
      await next.click();
      await next.click();
      await selectDomain(domainNames[0]);
      await expect(editor.getByLabel('Resultado/Risco', { exact: true })).toHaveValue('Faixa de teste 1');
      await expect(publish).toBeEnabled();
      await publish.click();
      await expect(page).toHaveURL(`${base}/admin/formularios`, { timeout: 30_000 });
      await page.getByRole('link', { name: 'Formulário multidomínio de teste', exact: true }).click();
      await expect(title).toBeDisabled();
      await expect(preview).toBeVisible();
      await next.click();
      await expect(names).toHaveText(questionOrder);
      await expect(addDomain).toHaveCount(0);
      await expect(editor.getByRole('button', { name: /^Mover domínio/ })).toHaveCount(0);
      await next.click();
      await next.click();
      await selectDomain(domainNames[1]);
      await expect(editor.getByLabel('Resultado/Risco', { exact: true })).toHaveValue('Faixa de teste 2');
      await expect(publish).toBeDisabled();
      await page.goto(`${base}/admin/formularios`);
      await page.getByRole('link', { name: 'Visualizar Formulário multidomínio de teste', exact: true }).click();
      await page.setViewportSize({ width: 320, height: 800 });
      await page.getByRole('link', { name: 'Iniciar', exact: true }).click();
      await expect(page.getByText(questionOrder[0], { exact: true })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Pergunta de teste 2', exact: true })).toBeVisible();
      await page.getByRole('radio', { name: 'Segunda opção', exact: true }).check();
      await page.getByRole('button', { name: 'Próximo', exact: true }).click();
      await expect(page.getByText(questionOrder[1], { exact: true })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Pergunta de teste 1', exact: true })).toBeVisible();
      await page.getByRole('radio', { name: 'Primeira opção', exact: true }).check();
      await page.getByRole('button', { name: 'Finalizar', exact: true }).click();
      await expect(page.getByRole('heading', { name: `1. ${questionOrder[0]}`, exact: true })).toBeVisible();
      await expect(page.getByRole('img', { name: '100% da pontuação', exact: true })).toBeVisible();
      await page.getByRole('navigation', { name: 'Resultados por domínio' }).getByRole('button', { name: `2. ${questionOrder[1]}`, exact: true }).click();
      await expect(page.getByRole('img', { name: '0% da pontuação', exact: true })).toBeVisible();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
      assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
      await page.reload();
      await expect(page.getByText('Não encontramos respostas', { exact: false })).toBeVisible();
    });

    await context.test('associa perguntas e faixas legadas a um domínio nomeado pelo administrador', async () => {
      const original = {
        schemaVersion: 1, title: 'Formulário legado de teste', description: '', imageDataUrl: null, authors: [],
        questions: [{ id: 'original', prompt: 'Pergunta existente', type: 'two-options', alternatives: [
          { id: 'a1', label: 'Primeira opção', score: -2 }, { id: 'a2', label: 'Segunda opção', score: 3 },
        ] }],
        resultBands: [{ id: 'b1', minScore: 0, maxScore: 100, risk: 'Faixa existente', description: '' }],
      };
      const inserted = await db.pool.query<{ id: string }>(`
        insert into app_private.admin_forms (owner_id, catalog_key, title, description, definition, definition_state)
        values ($1, 'legado-teste', $2, '', $3::jsonb, 'complete') returning id
      `, [user.rows[0].id, original.title, JSON.stringify(original)]);
      const formId = inserted.rows[0].id;
      const editorUrl = `${base}/admin/formularios/${formId}`;
      await page.goto(editorUrl);
      const editor = page.getByTestId('editor');
      const next = editor.getByTestId('next-step');
      await next.click();
      await expect(next).toBeDisabled();
      await editor.getByRole('button', { name: 'Renomear nome do domínio', exact: true }).click();
      const inlineName = editor.getByRole('textbox', { name: 'Nome do domínio', exact: true });
      await inlineName.fill('Domínio escolhido');
      await inlineName.press('Enter');
      await expect(editor.getByText('Domínio escolhido', { exact: true })).toBeVisible();

      await helpLink.click();
      await leaveDialog.getByRole('button', { name: 'Salvar e sair', exact: true }).click();
      await expect(editor.getByRole('alert')).toHaveText(/associe|associar/i);
      await expect(page).toHaveURL(editorUrl);

      await next.click();
      await expect(editor.getByTestId('question-card')).toHaveCount(1);
      await expect(editor.getByLabel('Pergunta', { exact: true })).toHaveValue('Pergunta existente');
      await next.click();
      await expect(editor.getByLabel('Resultado/Risco', { exact: true })).toHaveValue('Faixa existente');
      await editor.getByLabel('Resultado/Risco', { exact: true }).fill('Faixa existente atualizada');
      await helpLink.click();
      await expect(leaveDialog).toBeVisible();
      await leaveDialog.getByRole('button', { name: 'Salvar e sair', exact: true }).click();
      await expect(page).toHaveURL(`${base}/admin/ajuda`);
      const saved = await db.pool.query('select definition from app_private.admin_forms where id = $1', [formId]);
      const { questions, resultBands, dimensions } = saved.rows[0].definition;
      assert.deepEqual(questions, []);
      assert.deepEqual(resultBands, []);
      assert.equal(dimensions.length, 1);
      assert.equal(dimensions[0].name, 'Domínio escolhido');
      assert.deepEqual(dimensions[0].questions, original.questions);
      assert.deepEqual(dimensions[0].resultBands, [{ ...original.resultBands[0], risk: 'Faixa existente atualizada' }]);
    });

    await page.setViewportSize({ width: 1280, height: 800 });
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
