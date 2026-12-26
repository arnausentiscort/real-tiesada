import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, ChevronDown, Play } from 'lucide-react';
import { calcGlobalStats } from '../utils.js';
import { useSeason } from '../SeasonContext.jsx';
import { goTo } from '../router.js';
import { buildRatings } from '../rating.js';
import { calcRating, ratingStats } from './playerRating.js';
import { PLURAL, POS, ROLS, nivell, rolDe, val } from './plantilla/dades.js';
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
      <Capcalera sub={`${actius.length} jugadors`}>La plantilla</Capcalera>
      <div className="flex gap-2 mb-1"><Boto tone="quiet" className="flex-1 sm:flex-none" onClick={() => goTo('/jugades/Equip')}><Play className="w-[18px] h-[18px]"/>Jugades</Boto><Boto tone="quiet" className="flex-1 sm:flex-none" onClick={() => goTo('/cara-a-cara')}><ArrowLeftRight className="w-[18px] h-[18px]"/>Comparar</Boto></div>
      <Pestanyes label="Posició" value={rol} onChange={setRol} items={[['tots', 'Tots'], ...ROLS.filter(r => actius.some(p => p.position === r)).map(r => [r, PLURAL[r]])]}/>
      <label className="flex items-center justify-end gap-1 text-sorra">Per <select value={ordre} onChange={e => setOrdre(e.target.value)} className="min-h-[44px] bg-transparent text-crema font-semibold text-[16px]"><option value="dorsal" className="bg-ink-850">dorsal</option><option value="nota" className="bg-ink-850">nota</option></select></label>
      <ul className="grid grid-cols-3 lg:grid-cols-5 gap-2 md:gap-4 mt-1 mb-6">
        {llista.map((p, i) => <li key={p.name}><Jugador p={p} nota={nota[p.name]} stats={stats} onClick={() => obre(p)} pitxitxi={maxG > 0 && val(stats.topScorers, p.name) === maxG} eager={i < 9}/></li>)}
      </ul>
      <ComCalcula db={db}/>
      {passat.length > 0 && <details className="group targeta !py-0 mt-2.5"><summary className="min-h-[46px] flex items-center justify-between cursor-pointer list-none font-display font-bold text-xl">Han passat per l'equip<ChevronDown className="w-5 h-5 text-pols transition-transform group-open:rotate-180"/></summary>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 pb-6">{passat.map(p => <li key={p.name}><button type="button" onClick={() => obre(p)} className="w-full min-h-[46px] flex items-center gap-3 text-left"><Cara p={p} size={44} className="grayscale"/><span className="leading-tight"><b className="font-display text-[1.1rem]">{p.shirtName || p.name}</b><span className="block text-pols">{p.note || p.position}</span></span></button></li>)}</ul></details>}
    </div>
  );
}

// El cromo: marc i nota d'or, plata o bronze; el nom, del color de la posició
function Jugador({ p, nota, stats, onClick, pitxitxi, eager }) {
  const gk = p.position === 'Porter', v = (l) => val(l, p.name), T = nivell(nota), [curt, color] = POS[p.position] || ['', '#F4EDE3'], mal = p.status === 'lesionat';
  const peu = [...(gk ? [[v(stats.saves), 'atur.'], [v(stats.goalsAgainstGK), 'encaix.']] : [[v(stats.topScorers), 'gols'], [v(stats.topAssists), 'assist.']]), [`${Math.round(v(stats.totalMinutes) / 60)}'`, 'min']];
  return (
    <button type="button" onClick={onClick} aria-label={`${p.name}, ${p.position}, nota ${nota ?? 'sense nota'}${T ? `, nivell ${T.nom}` : ''}${mal ? ', lesionat' : ''}`} style={{ boxShadow: T ? `0 0 0 2px ${T.color}, 0 3px 10px -4px rgba(0,0,0,.5)` : '0 0 0 1px rgba(244,237,227,0.14)' }}
      className={`group relative block w-full aspect-[5/7.6] md:aspect-[5/7] rounded-xl fosc bg-black overflow-hidden text-left transition-transform duration-300 ease-out hover:-translate-y-1 active:scale-[0.98] ${mal ? 'saturate-[.35]' : ''}`}>
      {p.photo ? <><img src={BASE + p.photo} alt="" loading={eager ? 'eager' : 'lazy'} className={`absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-500 ${p.photoCel ? 'md:group-hover:opacity-0' : ''}`}/>
        {p.photoCel && <img src={BASE + p.photoCel} alt="" loading="lazy" className="hidden md:block absolute inset-0 w-full h-full object-cover object-top opacity-0 transition-opacity duration-500 group-hover:opacity-100"/>}</>
        : <span className="absolute inset-0 flex items-center justify-center font-display font-black text-[8rem] text-ink-800 pb-14">{p.number ?? p.name[0]}</span>}
      {T?.nom === 'or' && <span aria-hidden className="absolute inset-0 animate-llustre"/>}
      <span className="absolute top-1.5 left-2 md:top-2.5 md:left-3 leading-none text-center" style={{ textShadow: '0 1px 6px #000' }}><b className="block font-display font-black text-[1.9rem] md:text-5xl leading-[0.85] tabular-nums" style={{ color: T?.color || '#B5AB9F' }}>{nota ?? '–'}</b><span className="block mt-0.5 text-[12px] md:text-sm font-bold" style={{ color }}>{curt}</span></span>
      {p.number != null && <span className="absolute top-2 right-2 md:top-3 md:right-3 font-display font-bold text-xl leading-none text-sorra tabular-nums" style={{ textShadow: '0 1px 6px #000' }}>{p.number}</span>}
      <span className="absolute inset-x-0 bottom-0 pt-14 px-1.5 pb-1.5 md:pt-20 md:px-3 md:pb-3 bg-gradient-to-t from-black via-black/85 to-transparent">
        {(pitxitxi || mal) && <span className={`block text-[12px] md:text-sm font-semibold mb-0.5 ${mal ? 'text-garnet-clar' : 'text-gold'}`}>{mal ? 'Lesionat' : 'Pitxitxi'}</span>}
        <b className="block font-display font-extrabold text-[1.2rem] md:text-3xl leading-[0.95] truncate" style={{ color }}>{p.shirtName || p.name}</b>
        <span className="mt-1 pt-1 md:mt-2 md:pt-2 border-t border-crema/15 grid grid-cols-3 text-center">{peu.map(([x, l]) => <span key={l} className="leading-none"><b className="block font-display text-[1.05rem] md:text-2xl tabular-nums leading-none">{x}</b><span className="text-[11px] md:text-[13px] text-sorra">{l}</span></span>)}</span>
      </span>
    </button>
  );
}

function ComCalcula({ db }) {
  const meta = buildRatings(db)._meta;
  return (
    <details className="group targeta !py-0 mt-2.5">
      <summary className="min-h-[46px] flex items-center justify-between cursor-pointer list-none font-display font-bold text-xl">Com es calcula la nota<ChevronDown className="w-5 h-5 text-pols transition-transform group-open:rotate-180"/></summary>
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
