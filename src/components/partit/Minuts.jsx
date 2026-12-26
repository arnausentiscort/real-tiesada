// Qui era al camp a cada moment. Cap sencer al mòbil: res de lliscar de costat
import React from 'react';
import { cutBonus, formatTime, parseTime } from '../../utils.js';
import { Cara } from '../ui.jsx';

export default function Minuts({ match, db, st }) {
  const subs = match.substitutions || match.events?.substitutions || [], fi = st.finalTime || 1, ideal = st.idealSec ?? (match.idealMinutesPerPlayer || 0) * 60;
  const gk = {}, buits = [];
  for (let i = 0; i < subs.length - 1; i++) {
    const a = parseTime(subs[i].time), b = parseTime(subs[i + 1].time);
    if (!(subs[i].onPitch || []).length) { buits.push([a, b]); continue; }
  }
  let prev = subs[0]?.goalkeeper, t0 = parseTime(subs[0]?.time);
  const tanca = (fin) => { if (prev) (gk[prev] ||= []).push({ start: t0, end: fin, bonus: cutBonus(match, t0, fin) }); };
  subs.slice(1).forEach(s => { const t = parseTime(s.time); if (s.goalkeeper !== undefined && s.goalkeeper !== prev) { tanca(t); prev = s.goalkeeper; t0 = t; } });
  tanca(fi);
  const suma = (l) => l.reduce((a, s) => a + s.end - s.start + (s.bonus || 0), 0), de = (n) => st.stints.filter(s => s.player === n);
  const noms = [...new Set([...st.playerStats.map(p => p.player), ...Object.keys(gk)])].map(n => ({ n, camp: suma(de(n)), por: suma(gk[n] || []) })).sort((a, b) => b.camp - a.camp);
  const gols = match.goals || match.events?.goals || [], x = (s) => `${(s / fi) * 100}%`, marques = [];
  for (let m = 10; m < fi / 60; m += 10) marques.push(m);
  return (
    <div>
      <p className="text-sorra max-w-prose mb-5">{ideal > 0 && <>Repartit igual, tocarien {formatTime(ideal)} a cadascú. </>}Les ratlles verticals són els gols.</p>
      <div className="grid grid-cols-[5.5rem_minmax(0,1fr)_3.4rem] md:grid-cols-[11rem_minmax(0,1fr)_7rem] gap-x-3">
        <span/><div className="relative h-6 text-sm text-pols">{marques.map(m => <span key={m} className="absolute -translate-x-1/2 tabular-nums" style={{ left: x(m * 60) }}>{m}'</span>)}</div><span/>
        {noms.map(({ n, camp, por }) => { const p = db.roster.find(r => r.name === n), dev = Math.round((camp - ideal) / 60); return (
          <React.Fragment key={n}>
            <span className="flex items-center gap-2.5 min-w-0 min-h-[46px]"><Cara p={p || { name: n }} size={34} className="hidden md:block"/><b className="font-display text-[1.1rem] leading-none truncate">{p?.shirtName || n}</b></span>
            <div className="relative self-center h-[22px] bg-ink-850 rounded-sm overflow-hidden">
              {(gk[n] || []).map((s, i) => <i key={`g${i}`} className="absolute inset-y-0 bg-blau" style={{ left: x(s.start), width: x(s.end - s.start) }}/>)}
              {de(n).map((s, i) => <i key={i} className="absolute inset-y-0 bg-sorra border-r border-ink-900" style={{ left: x(s.start), width: x(s.end - s.start) }}/>)}
              {buits.map(([a, b], i) => <i key={`b${i}`} className="absolute inset-y-0 bg-ink-850" style={{ left: x(a), width: x(b - a) }}/>)}
              {gols.map((g, i) => <i key={`x${i}`} className={`absolute inset-y-0 w-[2px] -ml-px ${g.type === 'favor' ? 'bg-verd' : 'bg-garnet'}`} style={{ left: x(parseTime(g.time)) }}/>)}
            </div>
            <span className="self-center text-right leading-none md:flex md:items-baseline md:justify-end md:gap-2"><b className="font-display text-[1.1rem] tabular-nums">{camp || !por ? formatTime(camp) : formatTime(por)}</b>
              <span className="block text-sm text-pols tabular-nums mt-0.5">{camp > 0 && ideal > 0 ? (dev ? `${dev > 0 ? '+' : '−'}${Math.abs(dev)}'` : 'just') : ''}{camp > 0 && por > 0 && <span className="text-blau"> +{Math.round(por / 60)}'</span>}</span></span>
          </React.Fragment>); })}
      </div>
      <p className="flex flex-wrap gap-x-5 gap-y-1 text-sorra mt-5">{[['bg-sorra', 'Al camp'], ['bg-blau', 'De porter'], ['bg-verd', 'Gol nostre'], ['bg-garnet', 'Gol seu']].map(([c, l]) => <span key={l} className="flex items-center gap-2"><i className={`w-3 h-3 rounded-sm ${c}`}/>{l}</span>)}</p>
    </div>
  );
}
