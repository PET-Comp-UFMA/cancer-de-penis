import './admin-env';
import { closePool, getPool } from '../src/modules/auth/infrastructure/db';
import { definitionState, upgradeQualipenDefinition, isQualipenDomainDefinition } from './qualipen-dominios';
import { validateFormDefinition } from '../src/modules/formularios/application/service';
import type { FormDefinition } from '../src/modules/formularios/domain/types';
import { normalizeStoredFormResultBands } from '../src/modules/formularios/domain/normalize-result-bands';
import { scoreScaleRange } from '../src/shared/lib/score-scale';
import { isDeepStrictEqual } from 'node:util';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

type QualipenRow = {
  id: string; catalog_key: string; title: string; description: string; status: 'published' | 'unpublished';
  definition: FormDefinition; published_definition: FormDefinition | null; revision: string | number; published_revision: string | number | null;
};

function parseArgs() {
  const args = process.argv.slice(2);
  if (args.some((argument) => argument !== '--apply')) throw new Error('QUALIPEN_INVALID_ARGUMENT');
  return { apply: args.includes('--apply') };
}

function publicReport(row: QualipenRow, definition: FormDefinition, action: string, conflicts: unknown[] = []) {
  return {
    id: row.id,
    catalogKey: row.catalog_key,
    status: row.status,
    revision: Number(row.revision),
    action,
    domains: (definition.dimensions ?? []).map((domain) => {
      const range = scoreScaleRange(domain.questions.map((question) => question.alternatives.map((alternative) => alternative.score)));
      return { id: domain.id, name: domain.name, count: domain.questions.length, minScore: range.min, maxScore: range.max };
    }),
    conflicts,
  };
}

async function main() {
  const { apply } = parseArgs();
  const client = await getPool().connect();
  try {
    await client.query('begin');
    const found = await client.query<QualipenRow>(
      `select id, catalog_key, title, description, status, definition, published_definition, revision, published_revision
         from app_private.admin_forms where upper(catalog_key) = 'QUALIPEN' for update`,
    );
    if (found.rowCount !== 1) throw new Error(found.rowCount === 0 ? 'QUALIPEN_NOT_FOUND' : 'QUALIPEN_NOT_UNIQUE');
    const row = found.rows[0];
    if (!Number.isSafeInteger(Number(row.revision))) throw new Error('QUALIPEN_INVALID_REVISION');
    const draft = validateFormDefinition(normalizeStoredFormResultBands(row.definition));
    const plan = upgradeQualipenDefinition(draft);
    const publishedDiffersFromDraft = row.status === 'published' && row.published_definition !== null
      && !isDeepStrictEqual(row.published_definition, row.definition);
    if (publishedDiffersFromDraft) plan.conflicts.push({ code: 'PUBLISHED_DRAFT_CONFLICT', detail: 'O snapshot publicado difere do rascunho atual.' });
    const alreadyCurrent = isQualipenDomainDefinition(draft);
    const action = plan.conflicts.length ? 'conflict' : (alreadyCurrent ? 'no-op' : 'updated');
    if (action === 'updated' && apply) {
      const nextRevision = Number(row.revision) + 1;
      const state = definitionState(plan.definition);
      if (state !== 'complete') throw new Error('QUALIPEN_INCOMPLETE_DEFINITION');
      const backupDirectory = path.join(process.cwd(), '.auth-test');
      await mkdir(backupDirectory, { recursive: true });
      await writeFile(path.join(backupDirectory, `qualipen-before-sol021-${row.id}-${row.revision}.json`), JSON.stringify(row), { flag: 'wx' }).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'EEXIST') throw error;
      });
      let affected: number | null;
      if (row.status === 'published') {
        const updated = await client.query(
          `update app_private.admin_forms
              set definition = $2::jsonb, definition_state = $3, revision = $4,
                  published_definition = $2::jsonb, published_revision = $4, published_at = now(), updated_at = now()
            where id = $1 and revision = $5`,
          [row.id, JSON.stringify(plan.definition), state, nextRevision, row.revision],
        );
        affected = updated.rowCount;
      } else {
        const updated = await client.query(
          `update app_private.admin_forms
              set definition = $2::jsonb, definition_state = $3, revision = $4, updated_at = now()
            where id = $1 and revision = $5`,
          [row.id, JSON.stringify(plan.definition), state, nextRevision, row.revision],
        );
        affected = updated.rowCount;
      }
      if (affected !== 1) throw new Error('QUALIPEN_REVISION_CONFLICT');
      row.revision = nextRevision;
    }
    await client.query('commit');
    console.log(JSON.stringify(publicReport(row, action === 'updated' ? plan.definition : draft, apply ? action : `${action}-dry-run`, plan.conflicts)));
    if (action === 'conflict') process.exitCode = 2;
  } catch (error) {
    await client.query('rollback').catch(() => undefined);
    console.error(error instanceof Error && /^(?:QUALIPEN_|FORM_INVALID_)/.test(error.message) ? error.message : 'QUALIPEN_UPGRADE_FAILED');
    process.exitCode = 1;
  } finally {
    client.release();
    await closePool().catch(() => undefined);
  }
}

if (process.argv[1]?.endsWith('db-qualipen-dominios.ts')) void main().catch(() => {
  console.error('QUALIPEN_CONNECTION_FAILED'); process.exitCode = 1;
}).finally(() => closePool().catch(() => undefined));
