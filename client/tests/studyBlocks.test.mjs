import test from 'node:test';
import assert from 'node:assert/strict';
import { selectStudyBlock, studyPath, setBlockPath } from '../src/lib/studyBlocks.js';

const cards = Array.from({ length: 150 }, (_, i) => ({ id: `c${i}`, createdAt: i, term: `word ${i}`, box: 0 }));

test('A 150-card set opens as six blocks of 25; the second contains only cards 26–50', () => {
  const first = selectStudyBlock(cards);
  assert.equal(first.blocks.length, 6);
  assert.equal(first.cards.length, 25);
  assert.equal(first.cards[0].id, 'c0');
  const second = selectStudyBlock(cards, 1);
  assert.equal(second.cards[0].id, 'c25');
  assert.equal(second.cards.at(-1).id, 'c49');
  assert.equal(second.label, 'Блок 2 · 26–50');
  assert.equal(new Set(first.blocks.flat().map((c) => c.id)).size, 150);
});

test('Custom block sizes, partial final blocks, and explicit whole-set study work', () => {
  assert.equal(selectStudyBlock(cards, 0, 50).blocks.length, 3);
  const last = selectStudyBlock([...cards, { id: 'last', createdAt: 151 }], 6);
  assert.deepEqual(last.cards.map((c) => c.id), ['last']);
  assert.equal(selectStudyBlock(cards, 'all').cards.length, 150);
  assert.equal(selectStudyBlock([], 0).cards.length, 0);
});

test('Blocks stay stable across sync order, grading, and appending new cards without changing data', () => {
  const original = cards.map((c) => ({ ...c, createdAt: Math.floor(c.createdAt / 3) }));
  const before = structuredClone(original);
  const expected = selectStudyBlock(original, 1).cards.map((c) => c.id);
  const afterSync = original.toReversed().map((c) => ({ ...c, updatedAt: 900, box: 4 }));
  afterSync.push({ id: 'new', createdAt: 1000 });
  assert.deepEqual(selectStudyBlock(afterSync, 1).cards.map((c) => c.id), expected);
  assert.deepEqual(original, before);
});

test('Invalid sizes fall back to 25 and stale block numbers stay within the set', () => {
  for (const size of [0, -1, 'abc', Infinity, 2.5]) assert.equal(selectStudyBlock(cards, 0, size).size, 25);
  assert.equal(selectStudyBlock(cards, 999).index, 5);
  assert.equal(selectStudyBlock(cards, -1).index, 0);
});

test('Mode switches and returning to the set carry the selected block and its size', () => {
  assert.equal(studyPath('set1', 'quiz', 2, 50), '/set/set1/study/quiz/block/2/50');
  assert.equal(setBlockPath('set1', 2, 50), '/set/set1/block/2/50');
  assert.equal(studyPath('set1', 'cards', 'all', 25), '/set/set1/study/cards/block/all/25');
});
