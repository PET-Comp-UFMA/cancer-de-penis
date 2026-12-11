import './admin-env';
import { closePool, getPool } from '../src/modules/auth/infrastructure/db';
import { validateFormDefinition, definitionState } from '../src/modules/formularios/application/service';
import { applyOfficialInstruments } from './instrumentos-oficiais';
import { TEST_CATALOG_KEY, testFormDefinition } from './seed-formularios-pure';

async function main() {
  const client = await getPool().connect();
  try {
    await client.query('begin');
    const owner = await client.query<{ id: string }>(
      'select id from app_private.admin_users where username_normalized = $1',
      ['admin01'],
    );
    if (!owner.rowCount) throw new Error('ADMIN_NOT_FOUND');
    const ownerId = owner.rows[0].id;
    const report = await applyOfficialInstruments(client, ownerId);
    const existingTestForm = await client.query(
      `select id from app_private.admin_forms
        where owner_id = $1 and catalog_key = $2 for update`,
      [ownerId, TEST_CATALOG_KEY],
    );
    if (!existingTestForm.rowCount) {
      const definition = validateFormDefinition(testFormDefinition());
      const state = definitionState(definition);
      await client.query(
        `insert into app_private.admin_forms
          (owner_id, catalog_key, title, description, status, definition_state, definition,
           revision, published_definition, published_revision, published_at)
         values ($1, $2, $3, $4, 'published', $5, $6::jsonb, 0, $6::jsonb, 0, now())`,
        [ownerId, TEST_CATALOG_KEY, definition.title, definition.description, state, JSON.stringify(definition)],
      );
      report.push('Formulário sintético de teste (TESTE-E2E) criado e publicado.');
    } else {
      report.push('Formulário sintético de teste (TESTE-E2E) mantido: nenhum dado foi sobrescrito.');
    }

    await client.query('commit');
    for (const line of report) console.log(line);
    console.log('Formulários iniciais verificados para admin01.');
  } catch (error) {
    await client.query('rollback').catch(() => undefined);
    if (error instanceof Error && error.message === 'ADMIN_NOT_FOUND') {
      console.error('Não foi possível semear formulários: o usuário admin01 não existe. Nenhuma alteração foi feita.');
    } else {
      console.error('Não foi possível concluir o seed dos formulários: a transação foi revertida; nenhum dado foi sobrescrito. Execute novamente para retomar com segurança.');
    }
    process.exitCode = 1;
  } finally {
    client.release();
  }
}

main().finally(() => closePool().catch(() => undefined));
