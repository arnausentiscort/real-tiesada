import React from 'react';
import { Play } from 'lucide-react';
import { P } from '../../proposta.js';
import { BASE, CARD, Cara, dorsal } from './peces.jsx';

const min = t => `${parseInt(t, 10)}'`;
const net = s => (s || '').replace(/\.\s*$/, '');
const guio = s => s.replace('-', '–');
const VERD = '#34d399', VERM = '#e0574a';

function GolNostre({ i, db, jump, baix }) {
  const p = db.roster.find(r => r.name === i.scorer);
  return (
    <button onClick={() => jump(i.time)} className={`w-full flex items-stretch rounded-xl overflow-hidden text-left border ${baix ? 'min-h-[64px]' : 'min-h-[84px]'}`}
      style={{ background: 'rgba(39,174,96,.10)', borderColor: 'rgba(39,174,96,.35)' }}>
      <span className="flex-1 min-w-0 px-3 py-2.5 self-center">
        <span className="flex items-baseline gap-2"><span className="text-xs font-mono text-gray-400">{min(i.time)}</span><b className="text-xl font-black font-mono leading-none" style={{ color: VERD }}>{guio(i.score)}</b>
          <b className="text-base font-black text-white truncate">{dorsal(db, i.scorer)}</b></span>
        {(i.assist || i.notes) && <span className="block mt-1 text-xs text-gray-400">{i.assist && <>assistència de <b className="text-gray-200">{dorsal(db, i.assist)}</b></>}{i.assist && i.notes && ' · '}{net(i.notes)}</span>}
      </span>
      {(p?.photoCel || p?.photo) && <img src={BASE + (p.photoCel || p.photo)} alt="" className="w-[72px] object-cover object-top" style={{ mixBlendMode: 'lighten' }}/>}
    </button>
  );
}
const Foto = ({ i }) => <img src={BASE + i.photo} alt="" loading="lazy" className="mt-2 w-full rounded-lg object-cover" style={{ aspectRatio: '16/9' }}/>;
const Moment = ({ i, jump }) => (
  <button onClick={() => jump(i.time)} className="w-full flex gap-3 px-3 py-2 text-left min-h-[40px]">
    <span className="w-7 shrink-0 text-xs font-mono text-gray-500 pt-px">{min(i.time)}</span><span className="flex-1 text-[13px] leading-snug text-gray-300">{i.text}{i.photo && <Foto i={i}/>}</span>
  </button>
);
const Pausa = ({ i }) => <p className="px-3 py-1 text-[11px] text-gray-500">{min(i.time)} joc aturat</p>;

function Linies({ items, db, jump }) {
  return <div className="p-2 space-y-1">{items.map((i, k) => i.kind === 'goal_favor' ? <GolNostre key={k} i={i} db={db} jump={jump}/>
    : i.kind === 'goal_contra' ? (
      <button key={k} onClick={() => jump(i.time)} className="w-full flex items-center gap-3 px-3 min-h-[44px] rounded-lg text-left border-l-[3px]" style={{ background: 'rgba(192,57,43,.09)', borderColor: VERM }}>
        <span className="w-7 text-xs font-mono text-gray-400">{min(i.time)}</span><b className="w-12 font-black font-mono" style={{ color: VERM }}>{guio(i.score)}</b>
        <span className="flex-1 min-w-0 text-[13px] text-gray-300 leading-snug py-1">{net(i.notes)}</span><Play className="w-3.5 h-3.5 text-gray-500 shrink-0"/>
      </button>) : i.kind === 'pause' ? <Pausa key={k} i={i}/> : <Moment key={k} i={i} jump={jump}/>)}</div>;
}
function Costats({ items, db, jump }) {
  return (
    <div className="px-2 py-3">
      <div className="grid grid-cols-[1fr_52px_1fr] text-xs font-black mb-2"><span className="text-right pr-2 text-white">Real Tiesada</span><span/><span className="pl-2 text-gray-400">Ells</span></div>
      <div className="relative">
        <span className="absolute left-1/2 top-0 bottom-0 w-px bg-white/10"/>
        {items.map((i, k) => {
          if (i.kind === 'pause') return null;
          if (i.kind === 'moment') return <button key={k} onClick={() => jump(i.time)} className="relative w-full my-1.5 px-3 py-2 rounded-lg bg-[#202020] text-[12px] leading-snug text-gray-300 text-center"><b className="font-mono text-gray-500 font-normal">{min(i.time)}</b> {i.text}{i.photo && <Foto i={i}/>}</button>;
          const n = i.kind === 'goal_favor';
          return (
            <button key={k} onClick={() => jump(i.time)} className="relative w-full grid grid-cols-[1fr_52px_1fr] items-center min-h-[44px]">
              <span className="flex items-center justify-end gap-2 pr-2 text-right min-w-0">{n && <><span className="min-w-0"><b className="block text-sm font-black text-white leading-tight truncate">{dorsal(db, i.scorer)}</b>{i.assist && <span className="block text-[11px] text-gray-400 truncate">de {dorsal(db, i.assist)}</span>}</span><Cara p={db.roster.find(r => r.name === i.scorer) || { name: i.scorer }} size={40}/></>}</span>
              <span className="mx-auto w-[50px] rounded-lg py-1 text-center bg-[#1a1a1a] border" style={{ borderColor: (n ? VERD : VERM) + '66' }}><b className="block text-[13px] font-black font-mono leading-none" style={{ color: n ? VERD : VERM }}>{guio(i.score)}</b><span className="text-[10px] font-mono text-gray-400 leading-none">{min(i.time)}</span></span>
              <span className="pl-2 text-left text-[12px] leading-tight text-gray-300 line-clamp-2">{!n && net(i.notes)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
function Ratxes({ items, db, jump }) {
  const blocs = [];
  items.forEach(i => { const u = blocs[blocs.length - 1]; if (i.kind === 'goal_contra' && u?.r) u.r.push(i); else blocs.push(i.kind === 'goal_contra' ? { r: [i] } : { i }); });
  return <div className="p-2 space-y-2">{blocs.map((b, k) => {
    if (!b.r) return b.i.kind === 'goal_favor' ? <GolNostre key={k} i={b.i} db={db} jump={jump}/> : b.i.kind === 'pause' ? <Pausa key={k} i={b.i}/> : <Moment key={k} i={b.i} jump={jump}/>;
    const noms = {}; b.r.forEach(x => { const n = net(x.notes); if (n) noms[n] = (noms[n] || 0) + 1; });
    return (
      <div key={k} className="rounded-xl px-3 py-2.5 border" style={{ background: 'rgba(192,57,43,.09)', borderColor: 'rgba(192,57,43,.3)' }}>
        <div className="flex items-baseline gap-2"><b className="text-xl font-black font-mono leading-none" style={{ color: VERM }}>{guio(b.r[b.r.length - 1].score)}</b><b className="text-sm text-gray-200">{b.r.length === 1 ? 'Gol d’ells' : `${b.r.length} gols seguits d’ells`}</b></div>
        <div className="flex flex-wrap gap-1.5 mt-2">{b.r.map((x, n) => <button key={n} onClick={() => jump(x.time)} aria-label={`Veure el gol del minut ${parseInt(x.time, 10)}`} className="h-11 min-w-[46px] px-2 rounded-lg bg-black/30 text-sm font-mono font-bold text-gray-200">{min(x.time)}</button>)}</div>
        {Object.keys(noms).length > 0 && <p className="mt-2 text-xs text-gray-400 leading-snug">{Object.entries(noms).map(([n, c]) => n + (c > 1 ? ` ×${c}` : '')).join(' · ')}</p>}
      </div>
    );
  })}</div>;
}

export default function CronicaMobil({ items, db, jump }) {
  const C = { 1: Linies, 2: Costats, 3: Ratxes }[P.cronica] || Linies;
  return <div className={`${CARD} overflow-hidden`}><h3 className="px-4 pt-3 text-sm font-black text-white">Crònica <span className="font-normal text-gray-500">· toca per veure-ho al vídeo</span></h3><C items={items} db={db} jump={jump}/></div>;
}
