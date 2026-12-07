import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

test('Imported subject cards and legacy cards have speech buttons on both sides', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { default: Flashcards } = await server.ssrLoadModule('/src/study/Flashcards.jsx');
    for (const card of [
      { id: 'law', kind: 'study', term: 'Что такое умысел?', translation: 'Форма вины' },
      { id: 'english', kind: 'study', term: 'reliable', translation: 'надёжный' },
      { id: 'legacy', term: 'give up', translation: 'сдаваться' },
    ]) {
      const html = renderToStaticMarkup(React.createElement(Flashcards, { deck: [card], study: card.kind === 'study' }));
      assert.equal((html.match(/aria-label="Произнести"/g) || []).length, 2, card.id);
    }
  } finally { await server.close(); }
});

test('Speech controls cannot submit the edit form or activate with empty text', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { SayButton } = await server.ssrLoadModule('/src/components/ui.jsx');
    const html = renderToStaticMarkup(React.createElement('form', null, React.createElement(SayButton, { text: 'Текст' })));
    assert.match(html, /type="button"/);
    const empty = renderToStaticMarkup(React.createElement(SayButton, { text: '   ' }));
    assert.match(empty, /disabled=""/);
  } finally { await server.close(); }
});
