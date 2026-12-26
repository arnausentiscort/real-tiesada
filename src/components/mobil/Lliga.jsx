import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useSeason } from '../../SeasonContext.jsx';
import { goTo } from '../../router.js';
import { Escut, equipPerNom } from '../Rivals.jsx';
import { P } from '../../proposta.js';
import { CARD, TON, Punts, pendents } from './peces.jsx';

const dg = e => { const d = e.gf - e.gc; return (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d); };
const Xip = ({ r, j }) => <span className="inline-block text-[11px] font-black font-mono px-1.5 py-0.5 rounded whitespace-nowrap" style={{ color: TON[r.r], background: TON[r.r] + '1a' }}>{j && <span className="font-normal opacity-70">J{r.j} </span>}{r.n}–{r.e}</span>;

export default function LligaMobil() {
  const { db } = useSeason(), R = db.rivals;
  const prox = equipPerNom(R, pendents(db)[0]?.opponent);
  const [obert, setObert] = useState(prox?.slug);
  const nos = R.equips.find(e => e.nosaltres).slug;
  const contra = s => R.partits.filter(p => [p.a, p.b].includes(s) && [p.a, p.b].includes(nos)).sort((a, b) => a.jornada - b.jornada)
    .map(p => { const n = p.a === nos ? p.ga : p.gb, e = p.a === nos ? p.gb : p.ga; return { n, e, j: p.jornada, r: n > e ? 'V' : n < e ? 'D' : 'E' }; });
  const obre = e => !e.nosaltres && goTo('/rivals/' + e.slug);
  const to = e => (e.nosaltres ? 'text-[#E5C07B]' : 'text-white');
  const Avis = () => <p className="text-[11px] text-gray-500 text-center">Baixen el 8è i el 9è{prox && <> · <span className="text-[#E5C07B]">pròxim rival: {prox.nom}</span></>}</p>;
  const G1 = 'grid grid-cols-[14px_minmax(0,1fr)_24px_28px_52px_42px] gap-x-1 items-center px-2.5';

  if (P.lliga === 1) return (
    <div className="space-y-3"><div className={`${CARD} overflow-hidden`}>
      <div className={`${G1} h-8 text-[11px] text-gray-500 border-b border-white/5`}><span/><span>Equip</span><span className="text-center">Pts</span><span className="text-center">Dif.</span><span className="text-center">Últims</span><span className="text-center">Contra</span></div>
      {R.equips.map(e => <button key={e.slug} onClick={() => obre(e)} className={`${G1} w-full h-[52px] text-left border-b border-white/5 last:border-0 ${e.nosaltres ? 'bg-[#E5C07B]/5' : ''}`}>
        <b className="text-sm font-black text-gray-500">{e.pos}</b><span className={`flex items-center gap-1.5 min-w-0 text-[13px] font-semibold tracking-tight ${to(e)}`}><Escut equip={e} size={22}/><span className="truncate">{e.nom}</span></span>
        <b className={`text-center text-sm font-black ${to(e)}`}>{e.pts}</b><span className="text-center text-xs text-gray-400">{dg(e)}</span><span className="flex justify-center"><Punts forma={e.forma}/></span>
        <span className="flex flex-col items-center gap-0.5">{contra(e.slug).map(r => !e.nosaltres && <Xip key={r.j} r={r}/>)}</span></button>)}
    </div><Avis/></div>);

  if (P.lliga === 2) return (
    <div className="space-y-3"><div className={`${CARD} overflow-hidden`}>
      {R.equips.map(e => { const o = obert === e.slug && !e.nosaltres; return (
        <div key={e.slug} className={`border-b border-white/5 last:border-0 ${e.nosaltres ? 'bg-[#E5C07B]/5' : o ? 'bg-white/[0.03]' : ''}`}>
          <button onClick={() => setObert(o ? null : e.slug)} aria-expanded={o} className="w-full h-11 px-3 flex items-center gap-2.5 text-left">
            <b className="w-4 text-sm font-black text-gray-500">{e.pos}</b><Escut equip={e} size={24}/><span className={`flex-1 truncate text-sm font-semibold ${to(e)}`}>{e.nom}</span>
            <Punts forma={e.forma}/><b className={`w-7 text-right text-sm font-black ${to(e)}`}>{e.pts}</b><ChevronDown className={`w-4 h-4 text-gray-500 ${o ? 'rotate-180' : ''} ${e.nosaltres ? 'invisible' : ''}`}/></button>
          {o && <div className="px-3 pb-3 space-y-2">
            <div className="grid grid-cols-3 gap-1.5 text-center">{[[(e.gf / e.pj).toFixed(1), 'gols fan'], [(e.gc / e.pj).toFixed(1), 'gols reben'], [`${e.pg}-${e.pe}-${e.pp}`, 'V-E-D']].map(([v, l]) => <span key={l} className="bg-black/30 rounded-lg py-1.5"><b className="block text-sm font-black text-white">{v}</b><span className="text-[10px] text-gray-400">{l}</span></span>)}</div>
            <div className="flex items-center gap-2 text-xs text-gray-400"><span>Contra nosaltres</span>{contra(e.slug).map(r => <Xip key={r.j} r={r} j/>)}</div>
            {e.golejadors?.length > 0 && <p className="text-xs text-gray-400">Vigileu: <span className="text-gray-200">{e.golejadors.slice(0, 2).map(g => `${g.nom} (${g.gols})`).join(' i ')}</span></p>}
            <button onClick={() => obre(e)} className="w-full h-11 rounded-xl text-xs font-bold text-[#E5C07B] bg-[#E5C07B]/10 border border-[#E5C07B]/25">Veure tots els seus partits</button></div>}
        </div>); })}
    </div><Avis/></div>);

  return (
    <div className="space-y-1.5">{R.equips.map(e => (
      <button key={e.slug} onClick={() => obre(e)} className={`${CARD} !rounded-xl w-full flex items-center gap-3 px-3 py-2 text-left ${e.nosaltres ? '!border-[#E5C07B]/40' : ''}`}>
        <b className="w-4 text-center text-base font-black text-gray-500">{e.pos}</b><Escut equip={e} size={36}/>
        <span className="flex-1 min-w-0"><b className={`block text-sm font-bold truncate ${to(e)}`}>{e.nom}</b><span className="flex items-center gap-2 mt-1 h-[18px]"><Punts forma={e.forma}/>{!e.nosaltres && contra(e.slug).map(r => <Xip key={r.j} r={r} j/>)}</span></span>
        <span className="text-right"><b className={`block text-xl font-black leading-none ${to(e)}`}>{e.pts}</b><span className="text-[10px] text-gray-400">{dg(e)}</span></span>
      </button>))}<Avis/></div>);
}
