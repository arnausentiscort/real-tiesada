import React from 'react';
import { useSeason } from '../../SeasonContext.jsx';
import { goTo } from '../../router.js';
import { Escut, equipPerNom } from '../Rivals.jsx';
import Clasificacion from '../Clasificacion.jsx';
import { CARD, TON, Punts, pendents } from './peces.jsx';

const dg = e => { const d = e.gf - e.gc; return (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d); };
const Xip = ({ r }) => <span className="inline-block text-[11px] font-black font-mono px-1.5 py-0.5 rounded whitespace-nowrap" style={{ color: TON[r.r], background: TON[r.r] + '1a' }}>{r.n}–{r.e}</span>;

export default function LligaMobil() {
  const { db } = useSeason(), R = db.rivals;
  if (!R) return <Clasificacion/>;
  const prox = equipPerNom(R, pendents(db)[0]?.opponent);
  const nos = R.equips.find(e => e.nosaltres).slug;
  const contra = s => R.partits.filter(p => [p.a, p.b].includes(s) && [p.a, p.b].includes(nos)).sort((a, b) => a.jornada - b.jornada)
    .map(p => { const n = p.a === nos ? p.ga : p.gb, e = p.a === nos ? p.gb : p.ga; return { n, e, j: p.jornada, r: n > e ? 'V' : n < e ? 'D' : 'E' }; });
  const obre = e => !e.nosaltres && goTo('/rivals/' + e.slug);
  const to = e => (e.nosaltres ? 'text-[#E5C07B]' : 'text-white');
  const Avis = () => <p className="text-[11px] text-gray-500 text-center">Baixen el 8è i el 9è{prox && <> · <span className="text-[#E5C07B]">pròxim rival: {prox.nom}</span></>}</p>;
  const G1 = 'grid grid-cols-[14px_minmax(0,1fr)_24px_28px_52px_42px] gap-x-1 items-center px-2.5';

  return (
    <div className="space-y-3"><div className={`${CARD} overflow-hidden`}>
      <div className={`${G1} h-8 text-[11px] text-gray-500 border-b border-white/5`}><span/><span>Equip</span><span className="text-center">Pts</span><span className="text-center">Dif.</span><span className="text-center">Últims</span><span className="text-center">Contra</span></div>
      {R.equips.map(e => <button key={e.slug} onClick={() => obre(e)} className={`${G1} w-full h-[52px] text-left border-b border-white/5 last:border-0 ${e.nosaltres ? 'bg-[#E5C07B]/5' : ''}`}>
        <b className="text-sm font-black text-gray-500">{e.pos}</b><span className={`flex items-center gap-1.5 min-w-0 text-[13px] font-semibold tracking-tight ${to(e)}`}><Escut equip={e} size={22}/><span className="truncate">{e.nom}</span></span>
        <b className={`text-center text-sm font-black ${to(e)}`}>{e.pts}</b><span className="text-center text-xs text-gray-400">{dg(e)}</span><span className="flex justify-center"><Punts forma={e.forma}/></span>
        <span className="flex flex-col items-center gap-0.5">{contra(e.slug).map(r => !e.nosaltres && <Xip key={r.j} r={r}/>)}</span></button>)}
    </div><Avis/></div>);
}
