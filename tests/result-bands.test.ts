import { test } from 'node:test';
import assert from 'node:assert/strict';
import { continuousResultBands, resultBandBoundsComplete } from '../src/shared/lib/result-bands';

const band = (id: string, minScore: number | null, maxScore: number | null) => ({
  id, minScore, maxScore, risk: id, description: id, color: `#${id}`,
});

test('converts only a complete legacy integer partition and preserves maxima and metadata', () => {
  const source = [band('low', 0, 20), band('medium', 21, 50), band('high', 51, 100)];
  const result = continuousResultBands(source);
  assert.deepEqual(result.map(({ id, minScore, maxScore, color }) => ({ id, minScore, maxScore, color })), [
    { id: 'low', minScore: 0, maxScore: 20, color: '#low' },
    { id: 'medium', minScore: 20, maxScore: 50, color: '#medium' },
    { id: 'high', minScore: 50, maxScore: 100, color: '#high' },
  ]);
  assert.notEqual(result, source);
});

test('converts a legacy exact-zero point before the remaining interval', () => {
  const source = [band('none', 0, 0), band('positive', 1, 100)];
  const result = continuousResultBands(source);
  assert.deepEqual(result.map(({ id, minScore, maxScore }) => ({ id, minScore, maxScore })), [
    { id: 'none', minScore: 0, maxScore: 0 },
    { id: 'positive', minScore: 0, maxScore: 100 },
  ]);
  assert.equal(resultBandBoundsComplete(result), true);
});

test('does not correct gaps, overlaps, decimal cuts, or incomplete bounds', () => {
  const cases = [
    [band('a', 0, 20), band('b', 22, 100)],
    [band('a', 0, 50), band('b', 40, 100)],
    [band('a', 0.5, 20), band('b', 21, 100)],
    [band('a', 0, null), band('b', 21, 100)],
  ];
  for (const source of cases) assert.deepEqual(continuousResultBands(source), source);
});

test('validates continuous complete bounds regardless of input order', () => {
  assert.equal(resultBandBoundsComplete([band('high', 50, 100), band('low', 0, 20), band('medium', 20, 50)]), true);
  assert.equal(resultBandBoundsComplete([band('low', 0, 20), band('high', 21, 100)]), false);
  assert.equal(resultBandBoundsComplete([band('low', 0.1, 20), band('high', 20, 100)]), false);
  assert.equal(resultBandBoundsComplete([band('low', 0, 20), band('high', 19, 100)]), false);
  assert.equal(resultBandBoundsComplete([band('none', 0, 0)]), false);
  assert.equal(resultBandBoundsComplete([band('none', 0, 0), band('positive', 0, 100)]), true);
});

test('keeps legacy single-point bands and zero bands valid even when stored in reverse order', () => {
  const reversed = [band('positive', 1, 100), band('zero', 0, 0)];
  const normalized = continuousResultBands(reversed);
  assert.equal(resultBandBoundsComplete(normalized), true);
  assert.deepEqual(normalized.map(({ id, minScore, maxScore }) => [id, minScore, maxScore]), [
    ['positive', 0, 100], ['zero', 0, 0],
  ]);
  assert.deepEqual(continuousResultBands([band('a', 0, 20), band('single', 21, 21), band('b', 22, 100)])
    .map(({ minScore, maxScore }) => [minScore, maxScore]), [[0, 20], [20, 21], [21, 100]]);
});
