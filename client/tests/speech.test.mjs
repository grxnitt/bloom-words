import test from 'node:test';
import assert from 'node:assert/strict';
import { speak } from '../src/lib/util.js';

function setGlobal(t, name, value) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  t.after(() => previous ? Object.defineProperty(globalThis, name, previous) : delete globalThis[name]);
}

test('Speech follows the text language across consecutive English and Russian cards', (t) => {
  const spoken = [];
  const english = { name: 'Samantha', lang: 'en-US' };
  const russian = { name: 'Milena', lang: 'ru-RU' };
  setGlobal(t, 'window', { speechSynthesis: {
    getVoices: () => [english, russian], cancel() {}, speak: (u) => spoken.push(u),
  } });
  setGlobal(t, 'SpeechSynthesisUtterance', class { constructor(text) { this.text = text; } });
  speak('reliable');
  speak('Что такое прямой умысел?');
  speak('give up');
  assert.deepEqual(spoken.map((u) => [u.text, u.lang, u.voice]), [
    ['reliable', 'en-US', english],
    ['Что такое прямой умысел?', 'ru-RU', russian],
    ['give up', 'en-US', english],
  ]);
});

test('Speech uses the requested language before voices load and refreshes voices on the next click', (t) => {
  const spoken = [];
  let voices = [];
  setGlobal(t, 'window', { speechSynthesis: {
    getVoices: () => voices, cancel() {}, speak: (u) => spoken.push(u),
  } });
  setGlobal(t, 'SpeechSynthesisUtterance', class { constructor(text) { this.text = text; } });
  speak('Ответ на вопрос');
  voices = [{ name: 'Russian', lang: 'ru-RU' }];
  speak('Ещё один ответ');
  assert.equal(spoken[0].lang, 'ru-RU');
  assert.equal(spoken[0].voice, undefined);
  assert.equal(spoken[1].voice, voices[0]);
});

test('Empty text and browsers without speech support are safe', (t) => {
  setGlobal(t, 'window', {});
  assert.doesNotThrow(() => speak('Текст'));
  setGlobal(t, 'window', { speechSynthesis: { cancel() { throw new Error('Empty text must not interrupt speech'); } } });
  assert.doesNotThrow(() => speak('   '));
});
