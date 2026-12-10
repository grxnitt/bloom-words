import { createContext, useContext, useMemo, useState } from 'react';
import { X, RotateCcw } from 'lucide-react';
import { useStore, list } from '../lib/store.js';
import { reviewQueue, cardsOf } from '../lib/srs.js';
import { shuffle, back, go, plural } from '../lib/util.js';
import { selectStudyBlock, studyPath, setBlockPath } from '../lib/studyBlocks.js';
import { Ring } from '../components/ui.jsx';
import Flashcards from './Flashcards.jsx';
import Quiz from './Quiz.jsx';
import Write from './Write.jsx';
import Match from './Match.jsx';
import { MODES } from '../screens/SetDetail.jsx';

const SwitchCtx = createContext(null);

export function StudyTop({ done, total, right }) {
  const sw = useContext(SwitchCtx);
  return (
    <>
    <div className="study-top">
      <button className="icon-btn" aria-label="Закрыть" onClick={() => sw ? go(sw.detailPath) : back('/')}><X size={20} /></button>
      <div className="progress"><span style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
      {right ?? <span className="counter tnum">{Math.min(done + 1, total)}/{total}</span>}
    </div>
    {sw && <div className="study-block-label small muted">{sw.label}</div>}
    {sw && (
      <nav className="mode-switch" aria-label="Режим">
        {MODES.map((m) => (
          <a key={m.id} className={sw.mode === m.id ? 'on' : ''} href={`#${studyPath(sw.setId, m.id, sw.block, sw.size)}`}
            aria-disabled={(m.id === 'quiz' || m.id === 'match') && sw.count < 2}
            onClick={(e) => { e.preventDefault(); if ((m.id === 'quiz' || m.id === 'match') && sw.count < 2) return; location.replace(`#${studyPath(sw.setId, m.id, sw.block, sw.size)}`); }}>
            <m.icon size={15} /> {m.title}
          </a>
        ))}
      </nav>
    )}
    </>
  );
}

export function Done({ right, total, title, onAgain, extra }) {
  const sw = useContext(SwitchCtx);
  const pct = total ? Math.round((right / total) * 100) : 0;
  const msg = pct === 100 ? 'Идеально!' : pct >= 80 ? 'Отлично!' : pct >= 50 ? 'Хороший прогресс' : 'Повторим ещё';
  return (
    <div className="result enter">
      <Ring value={right} total={total} label={`${pct}%`} />
      <div>
        <h1 className="display h-lg">{title || msg}</h1>
        <p className="muted" style={{ marginTop: 10 }}>
          {right} из {total} {plural(total, 'ответа', 'ответов', 'ответов')} верно
        </p>
      </div>
      {extra}
      {sw?.nextPath && <a className="btn" href={`#${sw.nextPath}`}>Следующий блок</a>}
      <div className="row" style={{ width: '100%', maxWidth: 400 }}>
        {onAgain && <button className="btn soft" style={{ flex: 1 }} onClick={onAgain}><RotateCcw size={17} /> Ещё раз</button>}
        <button className="btn" style={{ flex: 1 }} onClick={() => sw ? go(sw.detailPath) : back('/')}>{sw ? 'К блокам' : 'Готово'}</button>
      </div>
    </div>
  );
}

export default function Study({ mode, setId, block, blockSize }) {
  const data = useStore((s) => s.data);
  const [round, setRound] = useState(0);

  // Freeze the deck when a session starts so grading doesn't reshuffle it mid-way.
  const session = useMemo(() => {
    if (mode === 'review') return { deck: reviewQueue(list('cards', data)) };
    const selection = selectStudyBlock(cardsOf(setId, data), block, blockSize);
    return { ...selection, deck: shuffle(selection.cards) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, setId, block, blockSize, round]);
  const { deck } = session;
  const pool = useMemo(() => mode === 'review' ? list('cards', data) : deck, [mode, deck]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = setId ? data.sets[setId] : null;
  const again = () => setRound((r) => r + 1);

  if (!deck.length) {
    return (
      <>
        <StudyTop done={0} total={0} right={<span />} />
        <div className="result">
          <h1 className="display h-lg">{mode === 'review' ? <>Всё <em>повторено</em></> : 'Здесь пока нет карточек'}</h1>
          <p className="muted">{mode === 'review' ? 'Новые карточки для повторения появятся позже.' : 'Добавь карточки в набор.'}</p>
          <button className="btn" onClick={() => back('/')}>Назад</button>
        </div>
      </>
    );
  }

  const study = set?.type === 'study' || deck.every((c) => c.kind === 'study');
  const props = { deck, pool: study ? deck : pool.filter((c) => c.kind !== 'study'), set, study, onAgain: again };
  let view;
  if (mode === 'quiz') view = <Quiz key={`q${round}`} {...props} />;
  else if (mode === 'write') view = <Write key={`w${round}`} {...props} />;
  else if (mode === 'match') view = <Match key={`m${round}`} {...props} />;
  else view = <Flashcards key={`c${round}`} {...props} review={mode === 'review'} />;
  const selectedBlock = session.all ? 'all' : session.index;
  const sw = setId ? { mode, setId, block: selectedBlock, size: session.size, count: deck.length, label: session.label,
    detailPath: setBlockPath(setId, selectedBlock, session.size),
    nextPath: !session.all && session.index + 1 < session.blocks.length ? studyPath(setId, mode, session.index + 1, session.size) : null } : null;
  if ((mode === 'quiz' || mode === 'match') && deck.length < 2) view = <><StudyTop done={0} total={deck.length} /><div className="empty"><p>Для этого режима нужны хотя бы две карточки в блоке</p><a className="btn" href={`#${studyPath(setId, 'cards', selectedBlock, session.size)}`}>Учить карточками</a></div></>;
  return <SwitchCtx.Provider value={sw}>{view}</SwitchCtx.Provider>;
}
