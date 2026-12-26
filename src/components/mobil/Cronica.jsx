import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { BASE, CARD, dorsal } from './peces.jsx';

const min = t => `${parseInt(t, 10)}'`;
const net = s => (s || '').replace(/\.\s*$/, '');
const guio = s => s.replace('-', '–');
const VERD = '#34d399', VERM = '#e0574a';

function GolNostre({ i, db, jump }) {
  const p = db.roster.find(r => r.name === i.scorer);
  return (
    <button onClick={() => jump(i.time)} className={`w-full flex items-stretch rounded-xl overflow-hidden text-left border min-h-[84px]`}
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
function Clip({ i }) {
  const [obert, setObert] = useState(false);
  if (!i.localVideoUrl) return null;
  return <div className="pb-1"><button onClick={() => setObert(!obert)} aria-expanded={obert} className="w-full h-11 rounded-xl text-xs font-bold text-[#E5C07B] bg-[#E5C07B]/10 border border-[#E5C07B]/25">{obert ? 'Tancar el clip' : 'Veure el clip del gol'}</button>
    {obert && <video src={BASE + i.localVideoUrl} controls autoPlay playsInline className="mt-1 w-full rounded-xl"/>}</div>;
}
const Foto = ({ i }) => <img src={BASE + i.photo} alt="" loading="lazy" className="mt-2 w-full rounded-lg object-cover" style={{ aspectRatio: '16/9' }}/>;
const Moment = ({ i, jump }) => (
  <button onClick={() => jump(i.time)} className="w-full flex gap-3 px-3 py-2 text-left min-h-[40px]">
    <span className="w-7 shrink-0 text-xs font-mono text-gray-500 pt-px">{min(i.time)}</span><span className="flex-1 text-[13px] leading-snug text-gray-300">{i.text}{i.photo && <Foto i={i}/>}</span>
  </button>
);
const Pausa = ({ i }) => <p className="px-3 py-1 text-[11px] text-gray-500">{min(i.time)} joc aturat</p>;

function Linies({ items, db, jump }) {
  return <div className="p-2 space-y-1">{items.map((i, k) => i.kind === 'goal_favor' ? <React.Fragment key={k}><GolNostre i={i} db={db} jump={jump}/><Clip i={i}/></React.Fragment>
    : i.kind === 'goal_contra' ? (
      <button key={k} onClick={() => jump(i.time)} className="w-full flex items-center gap-3 px-3 min-h-[44px] rounded-lg text-left border-l-[3px]" style={{ background: 'rgba(192,57,43,.09)', borderColor: VERM }}>
        <span className="w-7 text-xs font-mono text-gray-400">{min(i.time)}</span><b className="w-12 font-black font-mono" style={{ color: VERM }}>{guio(i.score)}</b>
        <span className="flex-1 min-w-0 text-[13px] text-gray-300 leading-snug py-1">{net(i.notes)}</span><Play className="w-3.5 h-3.5 text-gray-500 shrink-0"/>
      </button>) : i.kind === 'pause' ? <Pausa key={k} i={i}/> : <Moment key={k} i={i} jump={jump}/>)}</div>;
}
export default function CronicaMobil({ items, db, jump }) {
  return <div className={`${CARD} overflow-hidden`}><h3 className="px-4 pt-3 text-sm font-black text-white">Crònica <span className="font-normal text-gray-500">· toca per veure-ho al vídeo</span></h3><Linies items={items} db={db} jump={jump}/></div>;
}
