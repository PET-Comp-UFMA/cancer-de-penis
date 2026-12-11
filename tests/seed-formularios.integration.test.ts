import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { FormDefinition } from '../src/modules/formularios/domain/types';
import { applyOfficialInstruments, officialInstruments } from '../scripts/instrumentos-oficiais';
import { startPostgres } from './helpers/postgres';

let db: Awaited<ReturnType<typeof startPostgres>>;
const exec = promisify(execFile);

before(async () => {
  db = await startPostgres();
  await db.query('create extension if not exists pgcrypto');
  await db.query(`
    create schema app_private;
    create table app_private.admin_users (
      id uuid primary key, username_normalized text not null unique
    );
    create table app_private.admin_forms (
      id uuid primary key default gen_random_uuid(), owner_id uuid not null,
      catalog_key text not null, title text not null, description text not null default '',
      status text not null, definition_state text not null, definition jsonb not null default '{}'::jsonb,
      revision bigint not null default 0, published_definition jsonb,
      published_revision bigint, published_at timestamptz, updated_at timestamptz not null default now()
    )
  `);
  await db.query(`insert into app_private.admin_users (id, username_normalized)
    values ('00000000-0000-0000-0000-000000000001', 'admin01')`);
}, { timeout: 60_000 });

after(async () => { await db?.stop(); });

test('instala instrumentos, preserva edição/domínios/snapshot e mantém despublicação na segunda execução', async () => {
  const ownerId = '00000000-0000-0000-0000-000000000001';
  const client = await db.pool.connect();
  try {
    await client.query('begin');
    await applyOfficialInstruments(client, ownerId);
    await client.query('commit');

    const original = await db.pool.query<{ definition: FormDefinition; published_definition: FormDefinition }>(
      `select definition, published_definition from app_private.admin_forms where catalog_key = 'QUALIPEN'`,
    );
    const edited = {
      ...original.rows[0].definition,
      description: 'Edição editorial preservada',
      dimensions: original.rows[0].definition.dimensions?.map((domain, index) => ({
        ...domain, description: `Domínio editado ${index + 1}`, questions: index === 0 ? [] : domain.questions,
      })),
    };
    const snapshot = { ...original.rows[0].published_definition, description: 'Snapshot preservado' };
    await db.pool.query(
      `update app_private.admin_forms set definition = $1, status = 'unpublished',
        published_definition = $2, revision = 7, published_revision = 3 where catalog_key = 'QUALIPEN'`,
      [edited, snapshot],
    );

    await client.query('begin');
    await applyOfficialInstruments(client, ownerId);
    await client.query('commit');

    const preserved = await db.pool.query<{ definition: FormDefinition; published_definition: FormDefinition; status: string; revision: number }>(
      `select definition, published_definition, status, revision from app_private.admin_forms where catalog_key = 'QUALIPEN'`,
    );
    assert.deepEqual(preserved.rows[0]?.definition, edited);
    assert.deepEqual(preserved.rows[0]?.published_definition, snapshot);
    assert.equal(preserved.rows[0]?.status, 'unpublished');
    assert.equal(Number(preserved.rows[0]?.revision), 7);
  } finally {
    await client.release();
  }
});

test('CLI reverte oficiais quando a inserção sintética falha e não republica sintético despublicado', async () => {
  await db.query('delete from app_private.admin_forms');
  await db.query(`alter table app_private.admin_forms
    add constraint seed_test_block check (catalog_key <> 'TESTE-E2E')`);
  const runSeed = async () => exec(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'scripts/seed-formularios.ts'], {
    cwd: process.cwd(), windowsHide: true,
    env: { ...process.env, DATABASE_URL: db.url, DATABASE_ADMIN_URL: db.url, DATABASE_SSL: 'false' },
  });
  const failed = await runSeed().then(() => undefined, (error: { stdout?: string; stderr?: string }) => error);
  assert.ok(failed);
  assert.doesNotMatch(failed.stdout ?? '', /Formulário sintético|Formulários iniciais verificados/);
  const failedRows = await db.query<{ catalog_key: string }>(
    `select catalog_key from app_private.admin_forms where catalog_key in ('PENRISK', 'QUALIPEN', 'TESTE-E2E')`,
  );
  assert.deepEqual(failedRows.rows, []);
  await db.query('alter table app_private.admin_forms drop constraint seed_test_block');

  const installed = await runSeed();
  assert.match(installed.stdout, /Formulários iniciais verificados/);
  const installedRows = await db.query<{ catalog_key: string; status: string }>(
    `select catalog_key, status from app_private.admin_forms
      where catalog_key in ('PENRISK', 'QUALIPEN', 'TESTE-E2E') order by catalog_key`,
  );
  assert.deepEqual(installedRows.rows, [
    { catalog_key: 'PENRISK', status: 'published' },
    { catalog_key: 'QUALIPEN', status: 'published' },
    { catalog_key: 'TESTE-E2E', status: 'published' },
  ]);
  await db.query(`update app_private.admin_forms set status = 'unpublished' where catalog_key = 'TESTE-E2E'`);
  const second = await runSeed();
  assert.match(second.stdout, /Formulários iniciais verificados/);
  const synthetic = await db.query<{ status: string }>(
    `select status from app_private.admin_forms where catalog_key = 'TESTE-E2E'`,
  );
  assert.equal(synthetic.rows[0]?.status, 'unpublished');
});

test('recupera o snapshot publicado somente quando ele é o stub exato da migração 006', async () => {
  const ownerId = '00000000-0000-0000-0000-000000000003';
  const official = officialInstruments().find(({ catalogKey }) => catalogKey === 'PENRISK')!;
  const client = await db.pool.connect();
  try {
    await db.query(`delete from app_private.admin_forms where catalog_key = 'PENRISK'`);
    await db.query(`insert into app_private.admin_forms
      (owner_id, catalog_key, title, description, status, definition_state, definition,
       revision, published_definition, published_revision, published_at)
      values ($1, 'PENRISK', $2::text, $3::text, 'published', 'complete', '{}'::jsonb, 4,
        jsonb_build_object('schemaVersion', 1, 'title', $2::text, 'description', $3::text,
          'imageDataUrl', null, 'authors', '[]'::jsonb, 'questions', '[]'::jsonb,
          'resultBands', '[]'::jsonb), 4, now())`,
      [ownerId, official.definition.title, official.definition.description]);
    await client.query('begin');
    await applyOfficialInstruments(client, ownerId);
    await client.query('commit');
    const row = await db.query<{ definition: FormDefinition; published_definition: FormDefinition; status: string }>(
      `select definition, published_definition, status from app_private.admin_forms where catalog_key = 'PENRISK'`,
    );
    assert.equal(row.rows[0]?.definition.questions.length, 13);
    assert.equal(row.rows[0]?.published_definition.questions.length, 13);
    assert.equal(row.rows[0]?.status, 'published');
  } finally {
    await client.release();
  }
});
