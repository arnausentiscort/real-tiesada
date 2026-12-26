import React, { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { formatTime, parseTime, pausedSecs } from '../../utils.js';
import { BASE, Pestanyes } from '../ui.jsx';

// Els mateixos mots de sempre: si l'aturada és nostra, l'ocasió era seva
const esAturada = (t) => /atura|parad|para |vola|santo|paradon|miracle/i.test(t || '');

const items = (match) => {
  const l = [
    ...(match.goals || match.events?.goals || []).map(g => ({ ...g, k: 'gol' })),
    ...(match.retransmissio || match.events?.retransmissio || []).map(r => ({ ...r, k: 'moment' })),
    ...(match.pauses || []).map(p => ({ time: p.from, k: 'pausa', secs: Math.max(0, parseTime(p.to) - parseTime(p.from)) })),
  ].sort((a, b) => parseTime(a.time) - parseTime(b.time));
  let a = 0, b = 0;
  return l.map(x => { if (x.k === 'gol') x.type === 'favor' ? a++ : b++; return { ...x, a, b }; });
};

export default function Cronica({ match, db, onJump }) {
  const tot = useMemo(() => items(match), [match]), gols = tot.filter(x => x.k === 'gol'), moments = tot.filter(x => x.k !== 'pausa').length;
  const [que, setQue] = useState('tot');
  if (!tot.length) return <p className="text-sorra text-[15px]">Encara no hi ha crònica d'aquest partit.</p>;
  return (
    <div>
      {gols.length > 0 && moments > gols.length && <Pestanyes label="Què es veu" value={que} onChange={setQue} items={[['tot', `Tot (${moments})`], ['gols', `Gols (${gols.length})`]]} className="mb-2"/>}
      <ol className="[&>li:first-child]:border-t-0">{(que === 'gols' ? gols : tot).map((x, i) => x.k === 'pausa' ? <li key={i} className="py-2 text-pols text-sm flex items-center gap-3"><span className="tabular-nums">{x.time}</span>Joc aturat, {formatTime(x.secs)}</li>
        : x.k === 'gol' ? <Gol key={i} g={x} db={db} onJump={onJump}/> : <Moment key={i} x={x} db={db} onJump={onJump}/>)}</ol>
      {match.pauses?.length > 0 && <p className="text-pols mt-5">{match.pauses.length} aturades. Es descompten {formatTime(pausedSecs(match))} dels minuts, perquè el partit és de 50.</p>}
    </div>
  );
}

const Veure = ({ time, onJump }) => onJump && <button type="button" onClick={() => onJump(time)} aria-label={`Veure el minut ${time} al vídeo`} className="w-11 h-11 -mr-2 shrink-0 flex items-center justify-center rounded-lg text-gold hover:bg-ink-800"><Play className="w-5 h-5" fill="currentColor"/></button>;

function Gol({ g, db, onJump }) {
  const nostre = g.type === 'favor', p = db.roster.find(r => r.name === g.scorer), as = db.roster.find(r => r.name === g.assist), [clip, setClip] = useState(false);
  return (
    <li className={`relative overflow-hidden border-t border-ratlla min-h-[62px] md:min-h-[104px] py-2 md:py-4 grid grid-cols-[5.5rem_minmax(0,1fr)_auto] md:grid-cols-[8rem_minmax(0,1fr)_auto] gap-3 items-center ${nostre && p?.photo ? 'pr-24 md:pr-36' : ''}`}>
      {nostre && p?.photo && <img src={BASE + (p.photoCel || p.photo)} alt="" loading="lazy" className="absolute right-6 md:right-8 inset-y-0 h-full w-28 md:w-36 object-cover object-top mix-blend-lighten pointer-events-none"/>}
      <span className="leading-none"><b className={`block font-display font-black text-[2rem] md:text-6xl leading-[0.85] tabular-nums whitespace-nowrap ${nostre ? 'text-verd' : 'text-garnet-clar'}`}>{g.a}–{g.b}</b><span className="block text-pols mt-2 tabular-nums">{g.time}</span></span>
      <div className="min-w-0"><b className="font-display text-xl md:text-3xl leading-none">{nostre ? p?.shirtName || g.scorer || 'Gol' : 'Gol seu'}</b>
        {g.assist && <span className="block text-sorra">Assistència de {as?.shirtName || g.assist}</span>}{g.notes && <p className="text-sorra leading-snug mt-1">{g.notes}</p>}
        {g.localVideoUrl && <button type="button" onClick={() => setClip(!clip)} className="min-h-[44px] text-gold font-semibold">{clip ? 'Tancar el clip' : 'Veure el clip'}</button>}
        {clip && <video src={BASE + g.localVideoUrl} controls autoPlay className="w-full rounded-lg"/>}</div>
      <span className={nostre && p?.photo ? 'absolute right-2 top-1/2 -translate-y-1/2' : ''}><Veure time={g.time} onJump={onJump}/></span>
    </li>
  );
}

function Moment({ x, db, onJump }) {
  const [hover, setHover] = useState(false);
  return (
    <li className="border-t border-ratlla py-2 grid grid-cols-[3.25rem_minmax(0,1fr)_auto] md:grid-cols-[8rem_minmax(0,1fr)_auto] gap-3 items-start">
      <span className="text-pols tabular-nums leading-snug">{x.time}</span>
      <div className="min-w-0 max-w-prose"><p className="text-[15px] leading-snug">{esAturada(x.text) && <span className="text-garnet-clar font-semibold">Ocasió seva. </span>}{x.text}</p>
        {x.players?.length > 0 && <p className="text-sm text-pols mt-0.5">{x.players.map(n => db.roster.find(r => r.name === n)?.shirtName || n).join(', ')}</p>}
        {x.photo && <img src={BASE + (hover && x.photoHover ? x.photoHover : x.photo)} alt={x.text} loading="lazy" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onClick={() => setHover(!hover)} className="mt-2 rounded-lg w-full aspect-video object-cover"/>}</div>
      <Veure time={x.time} onJump={onJump}/>
    </li>
  );
}
