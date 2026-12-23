import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, ChevronDown, Play } from 'lucide-react';
import { calcGlobalStats } from '../utils.js';
import { useSeason } from '../SeasonContext.jsx';
import { goTo } from '../router.js';
import { buildRatings } from '../rating.js';
import { calcRating, ratingStats } from './playerRating.js';
import { PLURAL, ROLS, rolDe, val } from './plantilla/dades.js';
import { BASE, Boto, Capcalera, Cara, Pestanyes } from './ui.jsx';
import Fitxa from './plantilla/Fitxa.jsx';

let abans = 0; // on érem de la plantilla en obrir una fitxa

export default function Squad({ openPlayer }) {
  const { db, format } = useSeason();
  const stats = useMemo(() => ratingStats(calcGlobalStats(db, format)), [db, format]);
  const tots = useMemo(() => db.roster.map(p => rolDe(p, db)), [db]);
  const obert = openPlayer && tots.find(p => p.name === openPlayer);
  useEffect(() => { window.scrollTo(0, obert ? 0 : abans); }, [obert?.name]);
  if (obert) return <Fitxa key={obert.name} player={obert} stats={stats} db={db} format={format}/>;
  return <Llista db={db} stats={stats} tots={tots}/>;
}

function Llista({ db, stats, tots }) {
  const [rol, setRol] = useState('tots'), [ordre, setOrdre] = useState('dorsal');
  const actius = tots.filter(p => p.status !== 'baixa'), passat = tots.filter(p => p.status === 'baixa');
  const nota = useMemo(() => Object.fromEntries(actius.map(p => [p.name, calcRating(p, stats, db)])), [db, stats]);
  const llista = actius.filter(p => rol === 'tots' || p.position === rol).sort((a, b) => ordre === 'nota' ? (nota[b.name] ?? 0) - (nota[a.name] ?? 0) : (a.number ?? 999) - (b.number ?? 999));
  const obre = (p) => { abans = window.scrollY; goTo('/plantilla/' + encodeURIComponent(p.name)); };
  const maxG = Math.max(0, ...stats.topScorers.map(([, v]) => v));
  return (
    <div>
      <Capcalera sub={`${actius.length} jugadors`}>L'equip</Capcalera>
      <div className="flex gap-3 mb-6"><Boto tone="quiet" className="flex-1 sm:flex-none" onClick={() => goTo('/jugades/Equip')}><Play className="w-[18px] h-[18px]"/>Jugades</Boto><Boto tone="quiet" className="flex-1 sm:flex-none" onClick={() => goTo('/cara-a-cara')}><ArrowLeftRight className="w-[18px] h-[18px]"/>Comparar</Boto></div>
      <Pestanyes label="Posició" value={rol} onChange={setRol} items={[['tots', 'Tots'], ...ROLS.filter(r => actius.some(p => p.position === r)).map(r => [r, PLURAL[r]])]}/>
      <label className="flex items-center justify-end gap-1 text-sorra">Per <select value={ordre} onChange={e => setOrdre(e.target.value)} className="min-h-[48px] bg-transparent text-crema font-semibold text-[16px]"><option value="dorsal" className="bg-ink-850">dorsal</option><option value="nota" className="bg-ink-850">nota</option></select></label>
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-px bg-ink-900 -mx-4 md:mx-0 md:rounded-2xl overflow-hidden">
        {llista.map((p, i) => <li key={p.name}><Jugador p={p} nota={nota[p.name]} stats={stats} onClick={() => obre(p)} pitxitxi={maxG > 0 && val(stats.topScorers, p.name) === maxG} eager={i < 4}/></li>)}
      </ul>
      <ComCalcula db={db}/>
      {passat.length > 0 && <details className="group border-t border-ratlla"><summary className="min-h-[60px] flex items-center justify-between cursor-pointer list-none font-display font-bold text-2xl">Han passat per l'equip<ChevronDown className="w-5 h-5 text-pols transition-transform group-open:rotate-180"/></summary>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 pb-6">{passat.map(p => <li key={p.name}><button type="button" onClick={() => obre(p)} className="w-full min-h-[64px] flex items-center gap-3 text-left"><Cara p={p} size={44} className="grayscale"/><span className="leading-tight"><b className="font-display text-xl">{p.shirtName || p.name}</b><span className="block text-pols">{p.note || p.position}</span></span></button></li>)}</ul></details>}
    </div>
  );
}

function Jugador({ p, nota, stats, onClick, pitxitxi, eager }) {
  const gk = p.position === 'Porter', g = val(stats.topScorers, p.name), a = val(stats.topAssists, p.name), s = val(stats.saves, p.name), n = (v, un, molts) => `${v} ${v === 1 ? un : molts}`;
  const linia = p.status === 'lesionat' ? 'Lesionat' : gk ? n(s, 'aturada', 'aturades') : g || a ? [g && n(g, 'gol', 'gols'), a && n(a, 'assist.', 'assist.')].filter(Boolean).join(', ') : `${Math.round(val(stats.totalMinutes, p.name) / 60)} minuts`;
  return (
    <button type="button" onClick={onClick} aria-label={`${p.name}, ${p.position}, nota ${nota ?? 'sense nota'}`} className={`group relative block w-full aspect-[4/5] bg-black overflow-hidden text-left ${p.status === 'lesionat' ? 'grayscale' : ''}`}>
      {p.photo ? <><img src={BASE + p.photo} alt="" loading={eager ? 'eager' : 'lazy'} className={`absolute inset-0 w-full h-full object-cover object-top transition-[transform,opacity] duration-500 ease-out group-hover:scale-[1.03] ${p.photoCel ? 'md:group-hover:opacity-0' : ''}`}/>
        {p.photoCel && <img src={BASE + p.photoCel} alt="" loading="lazy" className="hidden md:block absolute inset-0 w-full h-full object-cover object-top opacity-0 transition-opacity duration-500 group-hover:opacity-100"/>}</>
        : <span className="absolute inset-0 flex items-center justify-center font-display font-black text-[9rem] text-ink-800 pb-14">{p.number ?? p.name[0]}</span>}
      <span className="absolute inset-x-0 bottom-0 pt-24 px-3 md:px-4 pb-3 md:pb-4 bg-gradient-to-t from-black via-black/75 to-transparent flex items-end justify-between gap-2">
        <span className="min-w-0"><b className="block font-display font-extrabold text-[1.7rem] md:text-3xl leading-[0.95] break-words">{p.shirtName || p.name}</b><span className="block text-sm text-sorra mt-1">{pitxitxi ? <span className="text-gold">Màxim golejador, {g}</span> : linia}</span></span>
        <b className={`font-display font-extrabold text-3xl md:text-4xl leading-none tabular-nums ${nota >= 85 ? 'text-gold' : 'text-crema'}`}>{nota ?? '–'}</b></span>
    </button>
  );
}

function ComCalcula({ db }) {
  const meta = buildRatings(db)._meta;
  return (
    <details className="group border-t border-ratlla mt-8">
      <summary className="min-h-[60px] flex items-center justify-between cursor-pointer list-none font-display font-bold text-2xl">Com es calcula la nota<ChevronDown className="w-5 h-5 text-pols transition-transform group-open:rotate-180"/></summary>
      <div className="pb-7 text-sorra leading-relaxed space-y-3 max-w-prose [&_b]:text-crema">
        <p>Diu si ho fas millor o pitjor que la resta de l'equip. <b>70 és el jugador mitjà</b>. A la fitxa de cadascú hi ha d'on surt la seva.</p>
        <p>Hi ha <b>dues notes</b>, atac i defensa, i a la plantilla surt la més alta. Cada acció val uns gols equivalents: gol 1, assistència 0,6, xut a porta o al pal 0,35, xut fora 0,1, passa clau 0,15; salvada de gol 0,9, salvada 0,45, robatori 0,2, recuperació 0,1, tall i pressió 0,05. Un 25 % de cada nota és d'equip: gols a favor menys en contra mentre jugues.</p>
        <p>El <b>rol</b> surt de les notes: davanter o defensa segons la més alta, i polivalent si totes dues són de 70 o més.</p>
        <p>Tot va per 50 minuts, així no guanya qui juga més. Amb menys de 60 minuts no hi ha nota. Els regats i les pèrdues perilloses no compten. El porter té una fórmula a part.</p>
        <p>La defensa està apuntada a <b>{meta.partitsDefensa} de {meta.partits} partits</b>{meta.pendents.length > 0 && ` (falten ${meta.pendents.join(', ')})`}. Qui no hi era compta com la mitjana.</p>
      </div>
    </details>
  );
}
