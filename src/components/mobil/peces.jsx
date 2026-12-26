import React from 'react';
import { calcMatchRating } from '../../utils.js';

export const BASE = import.meta.env.BASE_URL;
export const CARD = 'bg-[#1a1a1a] rounded-2xl border border-white/5';
export const TON = { V: '#34d399', E: '#facc15', D: '#e0574a' };
export const gols = m => m.result.split('-').map(s => parseInt(s.trim(), 10));
export const res = m => { const [f, a] = gols(m); return f > a ? 'V' : f < a ? 'D' : 'E'; };
export const marcador = m => gols(m).join('–');
export const curt = j => j.replace('Jornada ', 'J');
export const nota = m => calcMatchRating(m);
export const dorsal = (db, n) => db.roster.find(p => p.name === n)?.shirtName || (n || '').split(' ')[0].toUpperCase();
export const pendents = db => (db.calendar || []).filter(c => new Date(c.date) > new Date() && !db.matches.some(m => m.jornada === c.jornada)).sort((a, b) => new Date(a.date) - new Date(b.date));

export const Res = ({ m, gran }) => (
  <span className={`font-black font-mono tabular-nums rounded-lg text-center shrink-0 whitespace-nowrap ${gran ? 'text-2xl px-3 py-1' : 'text-sm px-1.5 py-1 min-w-[48px]'}`}
    style={{ color: TON[res(m)], background: TON[res(m)] + '1a' }}>{marcador(m)}</span>
);
export const Cara = ({ p, size = 40, className = '' }) => (
  <span className={`relative shrink-0 rounded-lg overflow-hidden bg-black ${className}`} style={{ width: size, height: size }}>
    {p?.photo ? <img src={BASE + p.photo} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" style={{ objectPosition: '50% 4%', transform: 'scale(1.7)', transformOrigin: '50% 10%' }}/>
      : <span className="absolute inset-0 flex items-center justify-center font-black text-gray-500">{(p?.shirtName || p?.name || '?')[0]}</span>}
  </span>
);
export const Punts = ({ forma }) => <span className="flex gap-[3px]">{(forma || []).map((r, i) => <span key={i} className="w-2 h-2 rounded-full" style={{ background: TON[r] }}/>)}</span>;
export const Tria = ({ ops, val, on, className = '' }) => (
  <div className={`flex rounded-xl bg-black/40 border border-white/5 p-1 ${className}`} role="group">
    {ops.map(([k, l]) => (
      <button key={k} onClick={() => on(k)} aria-pressed={val === k}
        className={`flex-1 h-9 rounded-lg text-xs font-bold ${val === k ? 'bg-[#E5C07B] text-black' : 'text-gray-400'}`}>{l}</button>
    ))}
  </div>
);
