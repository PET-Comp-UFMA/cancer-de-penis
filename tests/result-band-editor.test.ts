import assert from "node:assert/strict";
import test from "node:test";
import { addResultBand, removeResultBand, synchronizeResultBandLimits, updateResultBandMax } from "../src/modules/formularios/presentation/result-band-editor";
import type { FormResultBand } from "../src/modules/formularios/domain/types";

const band = (id: string, maxScore: number | null, risk = id): FormResultBand => ({
  id, minScore: null, maxScore, risk, description: `${id} description`, color: `#${id.repeat(6).slice(0, 6)}`,
});
const fresh = (id: string): FormResultBand => band(id, 100, id);

test("adds the first band as 0..100", () => {
  assert.deepEqual(addResultBand([], () => fresh("a")), [{ ...fresh("a"), minScore: 0, maxScore: 100 }]);
});

test("turns one band into two with a pending internal cut", () => {
  const result = addResultBand([band("a", 100)], () => fresh("b"));
  assert.deepEqual(result.map(({ id, minScore, maxScore }) => ({ id, minScore, maxScore })), [
    { id: "a", minScore: 0, maxScore: null },
    { id: "b", minScore: null, maxScore: 100 },
  ]);
});

test("inserts before the last band and preserves existing bands", () => {
  const result = addResultBand([band("a", 33), band("b", 66), band("c", 100)], () => fresh("new"));
  assert.deepEqual(result.map(({ id, minScore, maxScore }) => ({ id, minScore, maxScore })), [
    { id: "a", minScore: 0, maxScore: 33 },
    { id: "b", minScore: 33, maxScore: 66 },
    { id: "new", minScore: 66, maxScore: null },
    { id: "c", minScore: null, maxScore: 100 },
  ]);
});

test("updates an internal maximum and derives the next minimum", () => {
  const result = updateResultBandMax([band("a", 33), band("b", 66), band("c", 100)], "b", 72);
  assert.deepEqual(result.map(({ minScore, maxScore }) => ({ minScore, maxScore })), [
    { minScore: 0, maxScore: 33 }, { minScore: 33, maxScore: 72 }, { minScore: 72, maxScore: 100 },
  ]);
});

test("removes a band and recomposes the endpoints and derived minima", () => {
  const result = removeResultBand([band("a", 33), band("b", 66), band("c", 100)], "b");
  assert.deepEqual(result.map(({ id, minScore, maxScore }) => ({ id, minScore, maxScore })), [
    { id: "a", minScore: 0, maxScore: 33 }, { id: "c", minScore: 33, maxScore: 100 },
  ]);
  assert.deepEqual(synchronizeResultBandLimits([]), []);
});
