import test from 'node:test';
import assert from 'node:assert/strict';
import { applyBandColorDrafts } from '../src/modules/formularios/presentation/band-color-drafts';
import type { FormDefinition } from '../src/modules/formularios/domain/types';

const band = { id: 'same-id', minScore: 0, maxScore: 100, risk: 'Faixa', description: '', color: '#015D67' };
function form(): FormDefinition {
  return { schemaVersion: 1, title: 'Exemplo', description: '', imageDataUrl: null, authors: [], questions: [], resultBands: [{ ...band }], dimensions: ['d1', 'd2'].map((id) => ({ id, name: id, description: '', questions: [], resultBands: [{ ...band }] })) };
}

test('saving picker drafts applies the latest color to its own scope without changing scores or other domains', () => {
  const original = form();
  const changed = applyBandColorDrafts(original, [{ scopeId: 'd2', bandId: band.id, color: '#663399' }, { scopeId: '', bandId: band.id, color: '#1001F3' }]);
  assert.equal(changed.dimensions![1].resultBands[0].color, '#663399');
  assert.equal(changed.resultBands[0].color, '#1001F3');
  assert.equal(changed.dimensions![0], original.dimensions![0]);
  assert.equal(changed.dimensions![1].questions, original.dimensions![1].questions);
  assert.equal(original.resultBands[0].color, '#015D67');
  assert.equal(original.dimensions![1].resultBands[0].color, '#015D67');
});

test('duplicate picker commits preserve the definition reference', () => {
  const original = form();
  assert.equal(applyBandColorDrafts(original, [{ scopeId: 'd1', bandId: band.id, color: '#015D67' }]), original);
});

test('stale picker drafts cannot recreate deleted scopes or bands', () => {
  const original = form();
  assert.equal(applyBandColorDrafts(original, [{ scopeId: 'deleted-domain', bandId: band.id, color: '#663399' }, { scopeId: 'd1', bandId: 'deleted-band', color: '#663399' }]), original);
});
