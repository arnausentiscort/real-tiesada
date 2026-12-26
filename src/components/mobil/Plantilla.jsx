import React, { useState } from 'react';
import { P } from '../../proposta.js';
import { BASE, CARD, Cara, Tria } from './peces.jsx';

const OPS = [['nota', 'Nota'], ['gols', 'Gols'], ['ass', 'Assist.'], ['min', 'Minuts']];
const UNIT = { gols: ['gol', 'gols'], ass: ['assistència', 'assistències'], min: ['minut', 'minuts'] };
const to = r => (r == null ? null : r >= 85 ? '#FFD700' : r >= 75 ? '#C8CCD2' : r >= 65 ? '#CD7F32' : null);
const num = (x, k) => (k === 'nota' ? x.nota ?? '—' : k === 'min' ? `${x.min}'` : x[k]);

function Cromo({ x, k, obre, gran }) {
  const c = to(x.nota);
  return (
    <button onClick={() => obre(x.p)} className="relative rounded-xl overflow-hidden bg-[#0a0a0a] text-left" style={{ aspectRatio: gran ? '3/4' : '4/5', boxShadow: `0 0 0 1.5px ${c || 'rgba(255,255,255,.1)'}` }}>
      <span className={`absolute inset-0 bg-gradient-to-b ${x.pos.gradient} opacity-40`}/>
      {x.p.photo && <img src={BASE + x.p.photo} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-top"/>}
      <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black via-black/80 to-transparent"/>
      <span className="absolute top-1.5 left-2 leading-none"><b className="block text-lg font-black leading-none" style={{ color: k === 'nota' ? c || '#9ca3af' : '#E5C07B' }}>{num(x, k)}</b><span className="text-[10px] font-bold" style={{ color: x.pos.accent }}>{x.pos.badge}</span></span>
      <span className="absolute inset-x-2 bottom-1.5"><b className="block text-[13px] font-black leading-tight truncate" style={{ color: x.pos.accent }}>{x.nom}</b><span className="block text-[10px] text-gray-300 truncate">{x.gk ? `${x.par} aturades` : `${x.gols} G · ${x.ass} A`}</span></span>
    </button>
  );
}
const Fila = ({ x, i, k, obre, max }) => (
  <button onClick={() => obre(x.p)} className="w-full flex items-center gap-2.5 px-3 h-[50px] text-left">
    <span className="w-4 text-right text-xs font-mono text-gray-500">{i + 1}</span><Cara p={x.p} size={38}/>
    <span className="flex-1 min-w-0"><span className="flex items-baseline gap-1.5"><b className="text-sm font-black text-white truncate">{x.nom}</b><span className="text-[10px] font-bold" style={{ color: x.pos.accent }}>{x.pos.badge}</span></span>
      <span className="block mt-1 h-1 rounded-full bg-white/5"><span className="block h-full rounded-full" style={{ width: `${Math.max(0, (x[k] || 0) / max) * 100}%`, background: k === 'nota' ? to(x.nota) || '#6b7280' : '#E5C07B' }}/></span></span>
    <b className="w-11 text-right text-lg font-black font-mono" style={{ color: k === 'nota' ? to(x.nota) || '#9ca3af' : '#fff' }}>{num(x, k)}</b>
  </button>
);

export default function PlantillaMobil({ rows, obre }) {
  const [k, setK] = useState(new URLSearchParams(location.search).get('ordre') || 'nota');
  const ord = [...rows].sort((a, b) => (b[k] ?? -1) - (a[k] ?? -1) || (b.nota ?? 0) - (a.nota ?? 0));
  const max = Math.max(1, ...ord.map(x => x[k] || 0));
  return (
    <div className="space-y-3">
      <Tria ops={OPS} val={k} on={setK}/>
      {P.plantilla === 1 && <div className="grid grid-cols-3 gap-2">{ord.map(x => <Cromo key={x.p.name} x={x} k={k} obre={obre}/>)}</div>}
      {P.plantilla === 2 && <div className={`${CARD} divide-y divide-white/5 overflow-hidden`}>{ord.map((x, i) => <Fila key={x.p.name} x={x} i={i} k={k} obre={obre} max={max}/>)}</div>}
      {P.plantilla === 3 && <>
        <div className="grid grid-cols-3 gap-2">{ord.slice(0, 3).map(x => <Cromo key={x.p.name} x={x} k={k} obre={obre} gran/>)}</div>
        <div className="grid grid-cols-2 gap-1.5">{ord.slice(3).map(x => (
          <button key={x.p.name} onClick={() => obre(x.p)} className={`${CARD} !rounded-xl flex items-center gap-2 p-1.5 pr-2.5 text-left min-w-0`}>
            <Cara p={x.p} size={40}/><span className="flex-1 min-w-0"><b className="block text-[13px] font-black text-white truncate">{x.nom}</b><span className="text-[10px] font-bold" style={{ color: x.pos.accent }}>{x.pos.badge}</span></span>
            <b className="font-black font-mono" style={{ color: k === 'nota' ? to(x.nota) || '#9ca3af' : '#E5C07B' }}>{num(x, k)}</b>
          </button>))}</div></>}
    </div>
  );
}
