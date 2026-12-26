import React, { useState } from 'react';
import { BASE, Tria } from './peces.jsx';

const OPS = [['nota', 'Nota'], ['gols', 'Gols'], ['ass', 'Assist.'], ['min', 'Minuts']];
const to = r => (r == null ? null : r >= 85 ? '#FFD700' : r >= 75 ? '#C8CCD2' : r >= 65 ? '#CD7F32' : null);
const num = (x, k) => (k === 'nota' ? x.nota ?? '—' : k === 'min' ? `${x.min}'` : x[k]);

function Cromo({ x, k, obre }) {
  const c = to(x.nota);
  return (
    <button onClick={() => obre(x.p)} className="relative rounded-xl overflow-hidden bg-[#0a0a0a] text-left" style={{ aspectRatio: '4/5', boxShadow: `0 0 0 1.5px ${c || 'rgba(255,255,255,.1)'}` }}>
      <span className={`absolute inset-0 bg-gradient-to-b ${x.pos.gradient} opacity-40`}/>
      {x.p.photo && <img src={BASE + x.p.photo} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-top"/>}
      <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black via-black/80 to-transparent"/>
      <span className="absolute top-1.5 left-2 leading-none"><b className="block text-lg font-black leading-none" style={{ color: k === 'nota' ? c || '#9ca3af' : '#E5C07B' }}>{num(x, k)}</b><span className="text-[10px] font-bold" style={{ color: x.pos.accent }}>{x.pos.badge}</span></span>
      <span className="absolute inset-x-2 bottom-1.5"><b className="block text-[13px] font-black leading-tight truncate" style={{ color: x.pos.accent }}>{x.nom}</b><span className="block text-[10px] text-gray-300 truncate">{x.gk ? `${x.par} aturades` : `${x.gols} G · ${x.ass} A`}</span></span>
    </button>
  );
}
export default function PlantillaMobil({ rows, obre }) {
  const [k, setK] = useState('nota');
  const ord = [...rows].sort((a, b) => (b[k] ?? -1) - (a[k] ?? -1) || (b.nota ?? 0) - (a.nota ?? 0));
  return (
    <div className="space-y-3">
      <Tria ops={OPS} val={k} on={setK}/>
      <div className="grid grid-cols-3 gap-2">{ord.map(x => <Cromo key={x.p.name} x={x} k={k} obre={obre}/>)}</div>
    </div>
  );
}
