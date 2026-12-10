export const DEFAULT_BLOCK_SIZE = 25;

export function selectStudyBlock(cards, block = 0, blockSize = DEFAULT_BLOCK_SIZE) {
  const requestedSize = Number(blockSize);
  const size = Number.isSafeInteger(requestedSize) && requestedSize > 0 ? requestedSize : DEFAULT_BLOCK_SIZE;
  // Grading and sync must not move cards between blocks. New cards go at the end.
  const ordered = cards.slice().sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0) || String(a.id).localeCompare(String(b.id)));
  const blocks = [];
  for (let i = 0; i < ordered.length; i += size) blocks.push(ordered.slice(i, i + size));
  const all = block === 'all';
  const index = Math.max(0, Math.min(Math.floor(Number(block)) || 0, blocks.length - 1));
  const chosen = all ? ordered : blocks[index] || [];
  const start = chosen.length ? (all ? 1 : index * size + 1) : 0;
  const end = start ? start + chosen.length - 1 : 0;
  return { cards: chosen, blocks, index, size, all, start, end,
    label: all ? 'Весь набор' : `Блок ${index + 1} · ${start}–${end}` };
}

export const setBlockPath = (setId, block = 0, size = DEFAULT_BLOCK_SIZE) => `/set/${encodeURIComponent(setId)}/block/${block}/${size}`;
export const studyPath = (setId, mode, block = 0, size = DEFAULT_BLOCK_SIZE) => `/set/${encodeURIComponent(setId)}/study/${mode}/block/${block}/${size}`;
