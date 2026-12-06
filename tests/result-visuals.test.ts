import test from 'node:test';
import assert from 'node:assert/strict';
import { getBandAppearance, getGaugeValue } from '../src/modules/instrumentos/presentation/result-visuals';

test('getGaugeValue maps the semicircle endpoints and quarter points', () => {
  assert.deepEqual(getGaugeValue(0), { percentage: 0, angle: 0 });
  assert.deepEqual(getGaugeValue(25), { percentage: 25, angle: 45 });
  assert.deepEqual(getGaugeValue(50), { percentage: 50, angle: 90 });
  assert.deepEqual(getGaugeValue(100), { percentage: 100, angle: 180 });
});

test('getGaugeValue rounds and clamps finite values, and rejects nonfinite values', () => {
  const rounded = getGaugeValue(12.6);
  assert.equal(rounded.percentage, 13);
  assert.equal(rounded.angle, rounded.percentage * 1.8);
  assert.deepEqual(getGaugeValue(-20), { percentage: 0, angle: 0 });
  assert.deepEqual(getGaugeValue(120), { percentage: 100, angle: 180 });
  assert.deepEqual(getGaugeValue(Number.NaN), { percentage: 0, angle: 0 });
  assert.deepEqual(getGaugeValue(Number.POSITIVE_INFINITY), { percentage: 0, angle: 0 });
  assert.deepEqual(getGaugeValue(Number.NEGATIVE_INFINITY), { percentage: 0, angle: 0 });
});

test('getGaugeValue preserves the rounded percentage and derives its angle', () => {
  const threeOfThirteen = getGaugeValue((3 / 13) * 100);
  assert.equal(threeOfThirteen.percentage, 23);
  assert.equal(threeOfThirteen.angle, threeOfThirteen.percentage * 1.8);
  assert.deepEqual(getGaugeValue((13 / 13) * 100), { percentage: 100, angle: 180 });
});

test('getBandAppearance recognizes Portuguese band tokens regardless of accent and case', () => {
  assert.deepEqual(getBandAppearance('Risco baixo'), { fill: '#015D67', background: '#CAF0C1', border: '#87E4D8' });
  assert.deepEqual(getBandAppearance('FAIXA BAIXA'), { fill: '#015D67', background: '#CAF0C1', border: '#87E4D8' });
  assert.deepEqual(getBandAppearance('Risco MÉDIO'), { fill: '#FFEE8D', background: '#FFEE8D', border: '#B49B21' });
  assert.deepEqual(getBandAppearance('Faixa média'), { fill: '#FFEE8D', background: '#FFEE8D', border: '#B49B21' });
  assert.deepEqual(getBandAppearance('Risco ALTO'), { fill: '#FF535B', background: '#FF9496', border: '#D53B43' });
  assert.deepEqual(getBandAppearance('Faixa alta'), { fill: '#FF535B', background: '#FF9496', border: '#D53B43' });
});

test('getBandAppearance uses neutral colors for unknown or custom labels', () => {
  const neutral = { fill: '#667085', background: '#F1F4F5', border: '#D9E1E3' };

  assert.deepEqual(getBandAppearance('Risco crítico'), neutral);
  assert.deepEqual(getBandAppearance('custom'), neutral);
  assert.deepEqual(getBandAppearance('alto risco'), { fill: '#FF535B', background: '#FF9496', border: '#D53B43' });
});

test('configured color overrides the label and keeps the interpretation background pale', () => {
  const custom = getBandAppearance('Risco alto', '#663399');
  assert.equal(custom.fill, '#663399');
  assert.equal(custom.border, '#663399');
  assert.equal(custom.background, '#e8e0f0');
  assert.equal(getBandAppearance('Rótulo personalizado', '#ffee8d').fill, '#FFEE8D');
  assert.deepEqual(getBandAppearance('Risco baixo', 'red'), getBandAppearance('Risco baixo'));
});
