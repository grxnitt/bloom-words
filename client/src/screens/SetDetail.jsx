import { useState } from 'react';
import { ArrowLeft, Pencil, Trash2, Plus, ListPlus, Play, GalleryHorizontalEnd, ListChecks, Keyboard, Shapes } from 'lucide-react';
import { useStore, remove } from '../lib/store.js';
import { setProgress, cardsOf, status } from '../lib/srs.js';
import { words, go, back, fmtTime } from '../lib/util.js';
import { ProgressBar, Notch, toast } from '../components/ui.jsx';
import { NewSetSheet } from './Sets.jsx';
import WordSheet from './WordSheet.jsx';
import { subjectOf, NO_SUBJECT } from '../lib/subjects.js';
import { selectStudyBlock, studyPath, setBlockPath } from '../lib/studyBlocks.js';

export const MODES = [
  { id: 'cards', title: 'Карточки', sub: 'листай и вспоминай', icon: GalleryHorizontalEnd },
  { id: 'quiz', title: 'Тест', sub: 'выбери ответ', icon: ListChecks },
  { id: 'write', title: 'Написание', sub: 'вспоминай ответ', icon: Keyboard },
  { id: 'match', title: 'Подбор', sub: 'пары на время', icon: Shapes },
];

export default function SetDetail({ id, block, blockSize }) {
  const data = useStore((s) => s.data);
  const [rename, setRename] = useState(false);
  const [editing, setEditing] = useState(null); // null | 'new' | card
  const set = data.sets[id];

  if (!set || set.deleted) {
    return (
      <div className="empty">
        <div className="display h-md">Набор не найден</div>
        <a className="btn sm mt-sm" href="#/">К наборам</a>
      </div>
    );
  }

  const cards = cardsOf(id, data);
  const p = setProgress(cards);
  const selection = selectStudyBlock(cards, block, blockSize);
  const selectedBlock = selection.all ? 'all' : selection.index;
  const startStudy = (mode) => go(studyPath(id, mode, selectedBlock, selection.size));

  const del = () => {
    if (!confirm(`Удалить набор «${set.title}» и все карточки в нём?`)) return;
    cards.forEach((c) => remove('cards', c.id));
    remove('sets', id);
    toast('Набор удалён');
    go('/');
  };

  return (
    <div>
      <div className="page-head">
        <button className="icon-btn" aria-label="Назад" onClick={() => back('/')}><ArrowLeft size={20} /></button>
        <div className="spacer" />
        <button className="icon-btn" aria-label="Изменить набор" onClick={() => setRename(true)}><Pencil size={17} /></button>
        <button className="icon-btn" aria-label="Удалить набор" onClick={del}><Trash2 size={17} /></button>
      </div>

      <section className="block enter">
        {p.total > 0 && (
          <Notch>
            <button className="notch-btn" aria-label="Учить карточками" onClick={() => startStudy('cards')}><Play size={20} /></button>
          </Notch>
        )}
        <div className="eyebrow">{subjectOf(set) || NO_SUBJECT} · {words(p.total)}</div>
        <h1 className="display h-lg" style={{ margin: '10px 0 22px', paddingRight: 56 }}>{set.title}</h1>
        <ProgressBar p={p} />
        <div className="legend" style={{ marginTop: 12 }}>
          <span><i style={{ background: 'var(--rose-deep)' }} />выучено {p.learned}</span>
          <span><i style={{ background: 'var(--petal)' }} />изучаю {p.learning}</span>
          <span><i style={{ background: 'rgba(155,63,94,.15)' }} />новые {p.new}</span>
        </div>
      </section>

      {cards.length === 0 ? (
        <div className="empty mt-sm enter-2">
          <div className="display h-md">Добавь <em>карточки</em></div>
          <p className="small">Добавляй вопрос и ответ по одному или импортируй список из файла. Английские наборы поддерживают перевод и транскрипцию.</p>
          <div className="add-row" style={{ maxWidth: 420, margin: '18px auto 0' }}>
            <button className="btn" onClick={() => setEditing('new')}><Plus size={18} /> Карточка</button>
            <button className="btn soft" onClick={() => go(`/import/${id}`)}><ListPlus size={18} /> Списком</button>
          </div>
        </div>
      ) : (
        <>
          <div className="section-head">
            <h2 className="display h-md">Учить</h2>
            <span className="muted small">{selection.label}</span>
          </div>
          <section className="study-blocks" aria-label="Блоки карточек">
            <div className="block-settings">
              <div><b>Учи небольшими блоками</b><p className="small muted">Выбери блок, затем режим обучения</p></div>
              <label className="block-size">Карточек в блоке
                <select className="input" aria-label="Карточек в блоке" value={selection.size}
                  onChange={(e) => go(setBlockPath(id, 0, Number(e.target.value)))}>
                  {[...new Set([10, 25, 50, 100, selection.size])].sort((a, b) => a - b).map((size) => <option key={size} value={size}>{size}</option>)}
                </select>
              </label>
            </div>
            <div className="block-grid">
              {selection.blocks.map((part, i) => {
                const progress = setProgress(part);
                return <button key={i} className={`block-choice ${!selection.all && selection.index === i ? 'on' : ''}`}
                  aria-pressed={!selection.all && selection.index === i} onClick={() => go(setBlockPath(id, i, selection.size))}>
                  <b>Блок {i + 1}</b><span>{i * selection.size + 1}–{i * selection.size + part.length} · {words(part.length)}</span>
                  <span className="small">Выучено {progress.learned} из {part.length}</span>
                </button>;
              })}
            </div>
            <button className={`btn ghost sm ${selection.all ? 'selected-all' : ''}`} aria-pressed={selection.all}
              onClick={() => go(setBlockPath(id, 'all', selection.size))}>Учить весь набор · {words(p.total)}</button>
          </section>
          <div className="modes enter-2" style={{ marginTop: 0 }}>
            {MODES.map((m, i) => {
              const tooFew = (m.id === 'match' || m.id === 'quiz') && selection.cards.length < 2;
              return (
                <button key={m.id} className={`mode ${i === 0 ? 'hl' : ''}`} disabled={tooFew} style={tooFew ? { opacity: .5 } : null}
                  onClick={() => startStudy(m.id)}>
                  <span className="ic"><m.icon size={20} /></span>
                  <div>
                    <b>{m.title}</b>
                    <span>{m.id === 'match' && set.bestMatch ? `рекорд ${fmtTime(set.bestMatch)}` : m.sub}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="section-head">
            <h2 className="display h-md">{selection.all ? 'Карточки' : `Карточки блока ${selection.index + 1}`} <span className="muted small" style={{ fontFamily: 'var(--sans)' }}>{selection.cards.length}</span></h2>
          </div>
          <div className="add-row" style={{ marginBottom: 12 }}>
            <button className="btn sm" onClick={() => setEditing('new')}><Plus size={16} /> Карточка</button>
            <button className="btn soft sm" onClick={() => go(`/import/${id}`)}><ListPlus size={16} /> Списком / файл</button>
          </div>
          <div className="word-list enter-3">
            {selection.cards.map((c) => (
              <button key={c.id} className="word" onClick={() => setEditing(c)}>
                <span className={`dot ${status(c)}`} />
                <span>
                  <span className="t">{c.term}</span>
                  {c.transcription && <span className="ts">{c.transcription}</span>}
                  <div className="tr">{c.translation}</div>
                </span>
                <Pencil size={15} color="var(--muted)" />
              </button>
            ))}
          </div>
        </>
      )}

      <WordSheet open={!!editing} onClose={() => setEditing(null)} setId={id} card={editing === 'new' ? null : editing} />
      <NewSetSheet open={rename} onClose={() => setRename(false)} set={set} />
    </div>
  );
}
