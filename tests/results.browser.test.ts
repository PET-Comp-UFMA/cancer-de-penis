import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { freePort } from './helpers/postgres';
import type { FormResultBand } from '../src/modules/formularios/domain/types';

test('results: proportional arc, domain navigation, configured legend and responsive layout', { timeout: 180_000 }, async () => {
  const root = process.cwd();
  await fs.mkdir(path.join(root, '.auth-test'), { recursive: true });
  const fixture = await fs.mkdtemp(path.join(root, '.auth-test', 'results-app-'));
  await fs.cp(path.join(root, 'src'), path.join(fixture, 'src'), { recursive: true, filter: (file) => file !== path.join(root, 'src', 'pages') });
  await fs.mkdir(path.join(fixture, 'src', 'pages'), { recursive: true });
  await fs.copyFile(path.join(root, 'src', 'pages', '_app.tsx'), path.join(fixture, 'src', 'pages', '_app.tsx'));
  await fs.copyFile(path.join(root, 'tests', 'fixtures', 'results-preview.tsx'), path.join(fixture, 'src', 'pages', 'index.tsx'));
  await fs.copyFile(path.join(root, 'tests', 'fixtures', 'admin-results-preview.tsx'), path.join(fixture, 'src', 'pages', 'admin-editor.tsx'));
  await fs.cp(path.join(root, 'public'), path.join(fixture, 'public'), { recursive: true });
  await fs.copyFile(path.join(root, 'package.json'), path.join(fixture, 'package.json'));
  await fs.copyFile(path.join(root, 'tsconfig.json'), path.join(fixture, 'tsconfig.json'));
  await fs.copyFile(path.join(root, 'next.config.ts'), path.join(fixture, 'next.config.ts'));
  await fs.symlink(path.join(root, 'node_modules'), path.join(fixture, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, [path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'dev', '--webpack', '-p', String(port)], { cwd: fixture, windowsHide: true, stdio: 'ignore' });
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    const deadline = Date.now() + 60_000;
    let ready = false;
    while (Date.now() < deadline) {
      try { ready = (await fetch(base, { signal: AbortSignal.timeout(3000) })).ok; } catch { /* compiling */ }
      if (ready) break;
      if (server.exitCode !== null) throw new Error(`Preview server exited with ${server.exitCode}`);
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    assert.ok(ready, 'isolated Next preview started');
    browser = await chromium.launch({ headless: true, channel: process.env.AUTH_BROWSER_CHANNEL || 'msedge' });
    // Functional/geometry checks use the final state; motion is covered separately.
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, reducedMotion: 'reduce' });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(base);
    await page.getByRole('button', { name: 'Simular Figma', exact: true }).click();
    const nav = page.getByRole('navigation', { name: 'Resultados por domínio' });
    const fill = page.getByTestId('gauge-fill');
    const panel = page.getByRole('region', { name: '1. Higiene e autocuidado', exact: true });
    await expect(panel.getByText('2%', { exact: true })).toBeVisible();
    await expect(fill).toHaveAttribute('stroke', '#015D67');
    await expect(fill).toHaveAttribute('stroke-dasharray', '2 100');
    await expect(nav.getByRole('button').first()).toHaveAttribute('aria-current', 'true');
    await expect(page.getByText('0–33%', { exact: true })).toBeVisible();
    await page.screenshot({ path: path.join(root, '.auth-test', 'results-low-desktop.png'), fullPage: true });

    await page.getByRole('button', { name: 'Ver resultado de Sinais percebidos', exact: true }).click();
    await expect(fill).toHaveAttribute('stroke', '#FFEE8D');
    await expect(fill).toHaveAttribute('stroke-dasharray', '56 100');
    await expect(fill).toHaveAttribute('pathLength', '100');
    await expect(fill).toHaveCSS('stroke-linecap', 'butt');
    assert.equal(await fill.evaluate((node) => parseFloat(getComputedStyle(node).strokeDashoffset)), 0);
    await expect(page.getByText('>20–70%', { exact: true })).toBeVisible();
    const angle = await fill.evaluate((node: SVGPathElement) => {
      const fraction = parseFloat(getComputedStyle(node).strokeDasharray.split(/[ ,]+/)[0]) / 100;
      const point = node.getPointAtLength(node.getTotalLength() * fraction);
      return (Math.PI - Math.atan2(160 - point.y, point.x - 160)) * 180 / Math.PI;
    });
    assert.ok(Math.abs(angle - 100.8) < 0.1, `56% occupies 100.8 degrees, received ${angle}`);
    await page.screenshot({ path: path.join(root, '.auth-test', 'results-medium-desktop.png'), fullPage: true });

    await nav.getByRole('button', { name: '3. Histórico de saúde', exact: true }).click();
    await expect(fill).toHaveAttribute('stroke', '#FF535B');
    await expect(fill).toHaveAttribute('stroke-dasharray', '96 100');
    await page.screenshot({ path: path.join(root, '.auth-test', 'results-high-desktop.png'), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: path.join(root, '.auth-test', 'results-mobile.png'), fullPage: true });
    await expect(page.getByRole('link', { name: 'Concluir', exact: true })).toHaveAttribute('href', '/tela-avaliacao');
    await expect(page.getByRole('link', { name: 'Consultar Centros de Atendimento', exact: true })).toHaveAttribute('href', '/locais');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.setViewportSize({ width: 320, height: 800 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await nav.getByRole('button', { name: '2. Sinais percebidos', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(fill).toHaveAttribute('stroke-dasharray', '56 100');

    await page.reload();
    await page.getByRole('button', { name: 'Simular extremos', exact: true }).click();
    await expect(page.getByTestId('risk-gauge')).toHaveAttribute('data-animation-state', 'complete');
    await expect(fill).toHaveCount(0);
    await nav.getByRole('button', { name: '3. Histórico de saúde', exact: true }).click();
    await expect(fill).toHaveAttribute('stroke-dasharray', '100 100');
    await expect(fill).toHaveAttribute('data-angle', '180');
    await page.reload();
    await page.getByRole('button', { name: 'Simular percentual fracionário', exact: true }).click();
    await expect(page.getByText('13%', { exact: true })).toBeVisible();
    await expect(fill).toHaveAttribute('stroke-dasharray', '13 100');
    await page.reload();
    await page.getByRole('button', { name: 'Simular classificação antes de arredondar', exact: true }).click();
    await expect(page.getByTestId('gauge-value')).toHaveText('20%');
    await expect(page.getByTestId('result-interpretation')).toContainText('Risco médio');
    await expect(fill).toHaveAttribute('stroke', '#FFEE8D');
    await expect(fill).toHaveAttribute('stroke-dasharray', '20 100');
    await expect(page.getByText('>20–50%', { exact: true })).toBeVisible();
    await expect(page.getByText('A classificação considera', { exact: false })).toHaveCount(0);
    await page.reload();
    await page.getByRole('button', { name: 'Simular legado', exact: true }).click();
    await expect(page.getByText('23%', { exact: true })).toBeVisible();
    await expect(nav.getByRole('button')).toHaveCount(1);
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.getByRole('region', { name: 'Avaliação de teste', exact: true }).screenshot({ path: path.join(root, '.auth-test', 'results-rounded-23.png'), animations: 'disabled' });
    await page.reload();
    await page.getByRole('button', { name: 'Sem respostas', exact: true }).click();
    await expect(page.getByText('Não encontramos respostas', { exact: false })).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: 'Simular republicação', exact: true }).click();
    await expect(page.getByText('Este formulário foi atualizado após o cálculo.', { exact: false })).toBeVisible();
    await expect(fill).toHaveCount(0);
    await expect(nav).toHaveCount(0);
    await page.reload();
    await page.getByRole('button', { name: 'Simular cor personalizada', exact: true }).click();
    await expect(fill).toHaveAttribute('stroke', '#663399');
    await expect(page.getByTestId('band-color-swatch').first()).toHaveCSS('background-color', 'rgb(102, 51, 153)');
    await page.screenshot({ path: path.join(root, '.auth-test', 'results-custom-color.png'), fullPage: true });
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    await page.reload();
    await page.getByRole('button', { name: 'Simular resultado admin', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Concluir', exact: true })).toHaveAttribute('href', '/admin/formularios');

    await page.reload();
    await page.getByRole('button', { name: 'Simular pontuação', exact: true }).click();
    await expect(page.getByTestId('result-dashboard')).toHaveAttribute('data-result-display', 'score');
    await expect(page.getByTestId('score-value')).toHaveText('3/16');
    await expect(page.getByTestId('score-question-count')).toHaveText('8 perguntas neste domínio');
    await expect(page.getByTestId('risk-gauge')).toHaveCount(0);
    await expect(page.getByTestId('result-interpretation')).toHaveCount(0);
    await expect(page.getByTestId('result-bands')).toHaveCount(0);
    await page.screenshot({ path: path.join(root, '.auth-test', 'sol021-score-desktop.png'), fullPage: true });
    await page.getByRole('button', { name: 'Ver resultado de Função sexual', exact: true }).click();
    await expect(page.getByTestId('score-value')).toHaveText('-2/6');
    await expect(page.getByTestId('score-question-count')).toHaveText('3 perguntas neste domínio');
    await nav.getByRole('button', { name: '3. Suporte social', exact: true }).click();
    await expect(page.getByTestId('score-value')).toHaveText('0/0');
    await expect(page.getByTestId('score-question-count')).toHaveText('1 pergunta neste domínio');
    await expect(page.getByRole('link', { name: 'Concluir', exact: true })).toHaveAttribute('href', '/tela-avaliacao');
    await page.setViewportSize({ width: 390, height: 844 });
    await nav.getByRole('button', { name: '1. Sintomas', exact: true }).click();
    await page.screenshot({ path: path.join(root, '.auth-test', 'sol021-score-mobile.png'), fullPage: true });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.setViewportSize({ width: 320, height: 800 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.reload();
    await page.getByRole('button', { name: 'Simular pontuação admin', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Concluir', exact: true })).toHaveAttribute('href', '/admin/formularios');

    // Exercise the real editor with an isolated in-memory API, without external accounts or database.
    let stored = {
      id: 'color-form', catalogKey: 'cores', title: 'Teste de cores', description: '', status: 'unpublished', definitionState: 'incomplete',
      revision: 1, everPublished: false, createdAt: '2026-12-06T00:00:00Z', updatedAt: '2026-12-06T00:00:00Z',
      definition: {
        schemaVersion: 1, title: 'Teste de cores', description: '', authors: [], imageDataUrl: null, questions: [], resultBands: [] as FormResultBand[], resultDisplay: undefined as 'score' | 'interpretation' | undefined,
        dimensions: [{ id: 'color-domain', name: 'Domínio de teste', description: '', questions: [{ id: 'question', prompt: 'Pergunta de teste', type: 'two-options', alternatives: [{ id: 'a', label: 'Sim', score: 1 }, { id: 'b', label: 'Não', score: 0 }] }], resultBands: [] as Array<{ id: string; minScore: number; maxScore: number; risk: string; description: string; color?: string }> }],
      },
    };
    await page.route('**/api/auth/session', (route) => route.fulfill({ json: { user: { id: 'test-admin', username: 'Admin de teste', roles: ['admin'] }, mustChangePassword: false, csrfToken: 'test-token' } }));
    await page.route('**/api/formularios/color-form', async (route) => {
      if (route.request().method() === 'PATCH') {
        const payload = route.request().postDataJSON();
        stored = { ...stored, revision: stored.revision + 1, definition: payload.definition };
      }
      await route.fulfill({ json: stored });
    });
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.goto(`${base}/admin-editor`);
    const next = page.getByRole('button', { name: 'Próxima Etapa', exact: true });
    await next.click();
    await next.click();
    await next.click();
    await page.getByRole('button', { name: 'Preencher faixas padrão (Baixo/Médio/Alto)', exact: true }).click();
    const colors = page.locator('input[type="color"]');
    await expect(colors).toHaveCount(3);
    assert.deepEqual(await colors.evaluateAll((nodes) => nodes.map((node) => (node as HTMLInputElement).value)), ['#015d67', '#ffee8d', '#ff535b']);
    await colors.first().fill('#663399');
    await page.getByTestId('save-form').click();
    await expect(page.getByText('Alterações salvas.', { exact: true })).toBeVisible();
    assert.equal(stored.definition.dimensions[0].resultBands[0].color, '#663399');
    await page.screenshot({ path: path.join(root, '.auth-test', 'admin-result-colors-desktop.png'), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: path.join(root, '.auth-test', 'admin-result-colors-mobile.png'), fullPage: true });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.reload();
    await next.click(); await next.click(); await next.click();
    await expect(colors.first()).toHaveValue('#663399');
    // A native drag emits many input events before the user leaves the picker.
    await colors.first().focus();
    await colors.first().evaluate((input: HTMLInputElement) => {
      for (let i = 0; i < 500; i++) {
        input.value = `#${(0x100000 + i).toString(16)}`;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await expect(colors.first()).toHaveValue('#1001f3');
    await expect(page.getByText('#1001F3', { exact: true })).toBeVisible();
    assert.equal(await page.evaluate(() => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    }), true, 'pending picker value activates the unsaved-changes guard before blur');
    // Saving programmatically while still focused must use the last draft, not the old color.
    await page.getByTestId('save-form').evaluate((button: HTMLButtonElement) => button.click());
    await expect(page.getByText('Alterações salvas.', { exact: true })).toBeVisible();
    assert.equal(stored.definition.dimensions[0].resultBands[0].color, '#1001F3');
    await page.reload();
    await next.click(); await next.click(); await next.click();
    await expect(colors.first()).toHaveValue('#1001f3');
    const rows = page.getByTestId('result-band');
    const upper = (index: number) => rows.nth(index).getByRole('spinbutton', { name: 'Até (%)', exact: true });
    const lower = (index: number) => rows.nth(index).getByRole('spinbutton').first();
    await expect(lower(0)).toHaveValue('0');
    await expect(lower(0)).toBeDisabled();
    await expect(upper(2)).toHaveValue('100');
    await expect(upper(2)).toBeDisabled();
    await upper(0).fill('20.5');
    await expect(page.getByText('Use um número inteiro.', { exact: true }).first()).toBeVisible();
    await expect(page.getByTestId('publish-form')).toBeDisabled();
    await upper(0).fill('20');
    await upper(1).fill('50');
    await expect(lower(1)).toHaveValue('20');
    await expect(lower(2)).toHaveValue('50');
    await page.getByTestId('add-band').click();
    await expect(rows).toHaveCount(4);
    await expect(rows.nth(3).getByRole('textbox', { name: 'Resultado/Risco', exact: true })).toHaveValue('Risco Alto');
    await expect(upper(3)).toBeDisabled();
    await expect(upper(3)).toHaveValue('100');
    await rows.nth(2).getByRole('textbox', { name: 'Resultado/Risco', exact: true }).fill('Intermediário');
    await upper(2).fill('75');
    await expect(lower(3)).toHaveValue('75');
    await page.getByTestId('save-form').click();
    await expect(page.getByText('Alterações salvas.', { exact: true })).toBeVisible();
    assert.deepEqual(stored.definition.dimensions[0].resultBands.map(({ minScore, maxScore }) => [minScore, maxScore]), [[0, 20], [20, 50], [50, 75], [75, 100]]);
    // Removing middle and extreme rows keeps coverage; one row always spans 0..100.
    await page.getByRole('button', { name: 'Excluir faixa 3', exact: true }).click();
    await expect(rows).toHaveCount(3);
    await expect(lower(2)).toHaveValue('50');
    await page.getByRole('button', { name: 'Excluir faixa 1', exact: true }).click();
    await expect(lower(0)).toHaveValue('0');
    await page.getByRole('button', { name: 'Excluir faixa 2', exact: true }).click();
    await expect(rows).toHaveCount(1);
    await expect(lower(0)).toHaveValue('0');
    await expect(upper(0)).toHaveValue('100');
    await expect(upper(0)).toBeDisabled();
    await page.getByTestId('add-band').click();
    await expect(rows).toHaveCount(2);
    await expect(upper(0)).toHaveValue('');
    await expect(upper(1)).toHaveValue('100');
    await expect(upper(1)).toBeDisabled();
    await upper(0).fill('40');
    await rows.nth(1).getByRole('textbox', { name: 'Resultado/Risco', exact: true }).fill('Última');
    await page.getByTestId('add-band').click();
    await expect(rows).toHaveCount(3);
    await rows.nth(1).getByRole('textbox', { name: 'Resultado/Risco', exact: true }).fill('Meio');
    await upper(1).fill('70');
    await expect(lower(2)).toHaveValue('70');
    await page.getByTestId('save-form').click();
    await expect(page.getByText('Alterações salvas.', { exact: true })).toBeVisible();
    // Stored legacy bands are adapted on load without changing the record or creating a dirty form.
    stored.definition.dimensions[0].resultBands = stored.definition.dimensions[0].resultBands.map((band, index) => ({
      ...band, minScore: [0, 21, 51][index], maxScore: [20, 50, 100][index],
    }));
    await page.reload();
    await next.click(); await next.click(); await next.click();
    await expect(lower(1)).toHaveValue('20');
    await expect(lower(2)).toHaveValue('50');
    assert.equal(stored.definition.dimensions[0].resultBands[1].minScore, 21);
    assert.equal(await page.evaluate(() => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    }), false, 'legacy normalization alone does not activate the leave guard');
    await page.screenshot({ path: path.join(root, '.auth-test', 'admin-continuous-bands-mobile.png'), fullPage: true });
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.screenshot({ path: path.join(root, '.auth-test', 'admin-continuous-bands-desktop.png'), fullPage: true });
    // Score mode preserves inactive bands, hides their controls and persists.
    const mode = page.getByTestId('result-display-select').getByRole('combobox');
    const chooseMode = async (label: string) => { await mode.click(); await page.getByRole('option', { name: label, exact: true }).click(); };
    await chooseMode('Mostrar Pontuação');
    await expect(page.getByTestId('publish-form')).toBeEnabled();
    await expect(colors).toHaveCount(0);
    await expect(rows).toHaveCount(0);
    await expect(page.getByTestId('add-band')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Preencher faixas padrão (Baixo/Médio/Alto)', exact: true })).toHaveCount(0);
    await expect(page.getByRole('textbox', { name: 'Resultado/Risco', exact: true })).toHaveCount(0);
    assert.equal(await page.evaluate(() => { const event = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(event); return event.defaultPrevented; }), true);
    await page.getByTestId('save-form').click();
    await expect(page.getByText('Alterações salvas.', { exact: true })).toBeVisible();
    assert.equal(stored.definition.resultDisplay, 'score');
    assert.equal(stored.definition.dimensions[0].resultBands[1].risk, 'Meio');
    await page.reload();
    await next.click(); await next.click(); await next.click();
    await expect(mode).toHaveText('Mostrar Pontuação');
    await expect(rows).toHaveCount(0);
    await chooseMode('Mostrar faixa e intervalo de valores');
    await expect(upper(0)).toBeEnabled();
    await upper(0).fill('20.5');
    await expect(page.getByTestId('publish-form')).toBeDisabled();
    await chooseMode('Mostrar Pontuação');
    await expect(page.getByTestId('publish-form')).toBeEnabled();
    await page.getByTestId('save-form').click();
    await expect(page.getByText('Alterações salvas.', { exact: true })).toBeVisible();
    assert.equal(stored.definition.dimensions[0].resultBands[0].maxScore, 20.5);
    await page.screenshot({ path: path.join(root, '.auth-test', 'sol021-admin-score-desktop.png'), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.screenshot({ path: path.join(root, '.auth-test', 'sol021-admin-score-mobile.png'), fullPage: true });
    // A complete zero-weight question can advance before choosing score mode.
    stored.definition.resultDisplay = 'interpretation';
    stored.definition.dimensions[0].resultBands = [];
    stored.definition.dimensions[0].questions[0].alternatives.forEach((a) => { a.score = 0; });
    await page.reload();
    await next.click(); await next.click();
    await expect(next).toBeEnabled();
    await next.click();
    await expect(page.getByTestId('publish-form')).toBeDisabled();
    await chooseMode('Mostrar Pontuação');
    await expect(page.getByTestId('publish-form')).toBeEnabled();
    await page.getByTestId('save-form').click();
    await expect(page.getByText('Alterações salvas.', { exact: true })).toBeVisible();
    stored.definition.dimensions[0].resultBands = [{ id: 'readonly', minScore: 0, maxScore: 100, risk: 'Inativo', description: '', color: '#663399' }];
    // Inactive general bands from a legacy migration never create a fourth scope.
    stored.definition.resultBands = [{ id: 'archived', minScore: 0, maxScore: 100, risk: 'Geral legado', description: 'Preservado' }];
    const template = stored.definition.dimensions[0];
    stored.definition.dimensions = ['Sintomas', 'Função sexual', 'Suporte social'].map((name, index) => ({
      ...template, id: `migrated-${index}`, name,
      questions: Array.from({ length: [14, 6, 4][index] }, (_, n) => ({ ...template.questions[0], id: `q-${index}-${n}` })),
    }));
    await page.reload();
    await next.click();
    await expect(page.getByText('Questionário existente', { exact: true })).toHaveCount(0);
    await expect(page.getByTestId('dimension-card')).toHaveCount(3);
    await page.getByTestId('dimension-card').first().getByRole('button', { name: 'Renomear nome do domínio', exact: true }).click();
    await page.getByRole('textbox', { name: 'Nome do domínio', exact: true }).fill('Sintomas revisados');
    await page.getByRole('textbox', { name: 'Nome do domínio', exact: true }).press('Enter');
    await expect(next).toBeEnabled();
    await next.click(); await next.click();
    const scopeSelect = page.getByTestId('dimension-select').getByRole('combobox');
    await scopeSelect.click();
    await expect(page.getByRole('option')).toHaveCount(3);
    await page.getByRole('option', { name: 'Sintomas revisados', exact: true }).click();
    await page.getByTestId('save-form').click();
    await expect(page.getByText('Alterações salvas.', { exact: true })).toBeVisible();
    assert.deepEqual(stored.definition.dimensions.map((domain) => domain.questions.length), [14, 6, 4]);
    assert.equal(stored.definition.dimensions[0].name, 'Sintomas revisados');
    assert.equal(stored.definition.resultBands[0].description, 'Preservado');
    stored = { ...stored, status: 'published', definitionState: 'complete' };
    await page.reload();
    await next.click(); await next.click(); await next.click();
    await expect(colors).toHaveCount(0);
    await expect(mode).toBeDisabled();
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    if (server.pid && server.exitCode === null) {
      if (process.platform === 'win32') await promisify(execFile)('taskkill.exe', ['/PID', String(server.pid), '/T', '/F'], { windowsHide: true, timeout: 10_000 }).catch(() => server.kill());
      else server.kill('SIGTERM');
    }
    server.stdout?.destroy();
    server.stderr?.destroy();
    server.unref();
  }
});
