import React, { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { useSeason } from '../../SeasonContext.jsx';
import { goTo } from '../../router.js';
import { teamForm } from '../../forma.js';
import { Escut, equipPerNom } from '../Rivals.jsx';
import FormChart from '../FormChart.jsx';
import { CARD, TON, Res, res, marcador, curt, nota, pendents, gols } from './peces.jsx';

const obre = m => goTo('/partit/' + encodeURIComponent(m.id));
const falta = d => { const h = Math.max(0, Math.floor((new Date(d) - new Date()) / 3600000)); return h >= 24 ? [Math.floor(h / 24), h >= 48 ? 'dies' : 'dia'] : [h, 'hores']; };
const lloc = c => (c.isHome ? 'Local' : 'Visitant');

function Xifres({ db }) {
  const R = db.rivals?.equips.find(e => e.nosaltres);
  const c = { V: 0, E: 0, D: 0 }; let gf = 0, ga = 0;
  db.matches.forEach(m => { c[res(m)]++; const [f, a] = gols(m); gf += f; ga += a; });
  const cel = [[c.V, 'guanyats', TON.V], [c.E, c.E === 1 ? 'empatat' : 'empatats', TON.E], [c.D, 'perduts', TON.D], [gf, 'a favor', '#E5C07B'], [ga, 'en contra', '#9ca3af']];
  return (
    <div className={`${CARD} flex divide-x divide-white/5 py-2.5`}>
      {R && <button onClick={() => goTo('/classificacio')} className="flex-1 text-center"><b className="block text-lg font-black leading-none text-white">{R.pos}è</b><span className="text-[10px] text-gray-400">{R.pts} punts</span></button>}
      {cel.map(([v, l, col]) => <div key={l} className="flex-1 text-center"><b className="block text-lg font-black font-mono leading-none" style={{ color: col }}>{v}</b><span className="text-[10px] text-gray-400">{l}</span></div>)}
    </div>
  );
}

function Proper({ c, db }) {
  const riv = equipPerNom(db.rivals, c.opponent), [n, u] = falta(c.date);
  return (
    <button onClick={() => riv && goTo('/rivals/' + riv.slug)} className="w-full flex items-center gap-3 p-4 text-left">
      {riv && <Escut equip={riv} size={48}/>}
      <span className="flex-1 min-w-0">
        <span className="block text-[11px] font-bold text-[#E5C07B]">Pròxim partit · {curt(c.jornada)}</span>
        <span className="block text-xl font-black text-white leading-tight truncate">{c.opponent}</span>
        <span className="block text-xs text-gray-400">{c.dateLabel} · {lloc(c)}</span>
      </span>
      <span className="text-center shrink-0 bg-black/30 rounded-xl px-3 py-1.5"><b className="block text-2xl font-black font-mono text-white leading-none">{n}</b><span className="text-[10px] text-gray-400">{u}</span></span>
    </button>
  );
}
function Ultim({ m, db }) {
  const r = nota(m);
  return (
    <button onClick={() => obre(m)} className="w-full flex items-center gap-3 px-4 py-3 text-left border-t border-white/5">
      <Res m={m} gran/>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-bold text-white truncate">{m.opponent}</span>
        <span className="block text-xs text-gray-400">{curt(m.jornada)} · nota <b style={{ color: r.color }}>{r.nota.toFixed(1)}</b> · {r.label}</span>
      </span>
      <ChevronRight className="w-4 h-4 text-gray-500"/>
    </button>
  );
}
function LligaMini({ db }) {
  const E = db.rivals?.equips; if (!E) return null;
  const i = E.findIndex(e => e.nosaltres), ini = Math.max(0, Math.min(i - 1, E.length - 3));
  return (
    <button onClick={() => goTo('/classificacio')} className={`${CARD} w-full px-4 py-1 text-left divide-y divide-white/5`}>
      {E.slice(ini, ini + 3).map(e => (
        <span key={e.slug} className={`flex items-center gap-3 h-9 text-sm ${e.nosaltres ? 'text-[#E5C07B] font-black' : 'text-gray-200 font-semibold'}`}>
          <span className="w-4 text-gray-500 font-black">{e.pos}</span><Escut equip={e} size={20}/><span className="flex-1 truncate">{e.nom}</span><span className="font-black">{e.pts}</span>
        </span>
      ))}
    </button>
  );
}

export default function IniciMobil() {
  const { db, season } = useSeason();
  const prox = pendents(db), ult = db.matches[db.matches.length - 1];
  const rows = useMemo(() => teamForm(db).map(r => ({ ...r, valor: r.nota, tag: marcador(r.match), color: { V: '#1FA971', E: '#B8960C', D: '#CF4436' }[r.res], label: r.nota.toFixed(1) })), [db]);
  return (
    <div className="space-y-3">
      <div className={`${CARD} overflow-hidden`}>{prox[0] && <Proper c={prox[0]} db={db}/>}{ult && <Ultim m={ult} db={db}/>}</div>
      <Xifres db={db}/>
      <div className={`${CARD} p-4 [&_span.block]:text-[9px] [&_span.block]:tracking-tighter`}>
        <h3 className="text-sm font-black text-white mb-3">La temporada <span className="font-normal text-gray-500">· nota de cada partit</span></h3>
        <FormChart key={season.id} rows={rows} max={10} line={rows.map(r => r.mitjana)} height={104} onOpen={obre} ariaLabel="Nota per jornada"
          detail={r => <>nota <b className="text-white">{r.nota.toFixed(1)}</b> · {nota(r.match).label}</>}/>
      </div>
      <LligaMini db={db}/>
    </div>
  );
}
