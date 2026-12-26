import React, { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { useSeason } from '../../SeasonContext.jsx';
import { goTo } from '../../router.js';
import { teamForm } from '../../forma.js';
import { Escut, equipPerNom } from '../Rivals.jsx';
import FormChart from '../FormChart.jsx';
import { P } from '../../proposta.js';
import { CARD, TON, Res, res, marcador, curt, nota, pendents, dorsal, gols } from './peces.jsx';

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

function Compacta({ db, prox, ult }) {
  const rows = useMemo(() => teamForm(db).map(r => ({ ...r, valor: r.nota, tag: marcador(r.match), color: { V: '#1FA971', E: '#B8960C', D: '#CF4436' }[r.res], label: r.nota.toFixed(1) })), [db]);
  return (
    <div className="space-y-3">
      <div className={`${CARD} overflow-hidden`}>{prox[0] && <Proper c={prox[0]} db={db}/>}{ult && <Ultim m={ult} db={db}/>}</div>
      <Xifres db={db}/>
      <div className={`${CARD} p-4 [&_span.block]:text-[9px] [&_span.block]:tracking-tighter`}>
        <h3 className="text-sm font-black text-white mb-3">La temporada <span className="font-normal text-gray-500">· nota de cada partit</span></h3>
        <FormChart rows={rows} max={10} line={rows.map(r => r.mitjana)} height={104} onOpen={obre} ariaLabel="Nota per jornada"
          detail={r => <>nota <b className="text-white">{r.nota.toFixed(1)}</b> · {nota(r.match).label}</>}/>
      </div>
      <LligaMini db={db}/>
    </div>
  );
}

function CaraACara({ db, prox, ult }) {
  const c = prox[0], rc = c && equipPerNom(db.rivals, c.opponent), ru = ult && equipPerNom(db.rivals, ult.opponent);
  const [n, u] = c ? falta(c.date) : [];
  const Mig = ({ on, dalt, riv, nom, centre, baix }) => (
    <button onClick={on} className={`${CARD} p-3 text-center min-w-0`}>
      <span className="block text-[11px] font-bold text-gray-400">{dalt}</span>
      <span className="flex justify-center my-2">{riv && <Escut equip={riv} size={52}/>}</span>
      <span className="block text-sm font-black text-white truncate">{nom}</span>
      <span className="block my-1.5">{centre}</span>
      <span className="block text-[11px] text-gray-400 leading-snug">{baix}</span>
    </button>
  );
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {ult && <Mig on={() => obre(ult)} dalt={`Últim · ${curt(ult.jornada)}`} riv={ru} nom={ult.opponent} centre={<Res m={ult} gran/>} baix={<>nota <b style={{ color: nota(ult).color }}>{nota(ult).nota.toFixed(1)}</b><br/>{nota(ult).label}</>}/>}
        {c && <Mig on={() => rc && goTo('/rivals/' + rc.slug)} dalt={<span className="text-[#E5C07B]">Pròxim · {curt(c.jornada)}</span>} riv={rc} nom={c.opponent} centre={<b className="inline-block text-2xl px-3 py-1 rounded-lg bg-black/30 font-black font-mono text-white">{n} <span className="text-xs font-sans font-bold text-gray-400">{u}</span></b>} baix={<>{c.dateLabel}<br/>{lloc(c)}</>}/>}
      </div>
      <Xifres db={db}/>
      <div className={`${CARD} divide-y divide-white/5`}>
        {[...db.matches].reverse().slice(1, 6).map(m => {
          const g = {}; (m.events?.goals || []).filter(x => x.type === 'favor' && x.scorer).forEach(x => { g[x.scorer] = (g[x.scorer] || 0) + 1; });
          return (
            <button key={m.id} onClick={() => obre(m)} className="w-full flex items-center gap-3 px-3 py-2 text-left">
              <Res m={m}/>
              <span className="flex-1 min-w-0"><span className="block text-sm font-bold text-white truncate">{m.opponent}</span>
                <span className="block text-[11px] text-gray-400 truncate">{Object.entries(g).map(([n, k]) => dorsal(db, n) + (k > 1 ? ` ×${k}` : '')).join(' · ') || curt(m.jornada)}</span></span>
              <b className="font-mono text-sm" style={{ color: nota(m).color }}>{nota(m).nota.toFixed(1)}</b>
            </button>
          );
        })}
        <button onClick={() => goTo('/calendari')} className="w-full h-11 text-xs font-bold text-[#E5C07B]">Tots els partits</button>
      </div>
    </div>
  );
}

function Temporada({ db, prox, ult }) {
  const tot = [...db.matches.map(m => ({ j: +m.jornada.match(/\d+/)[0], m })), ...prox.map(c => ({ j: +c.jornada.match(/\d+/)[0], c }))].sort((a, b) => a.j - b.j);
  return (
    <div className="space-y-3">
      <div className={`${CARD} overflow-hidden`}>{prox[0] && <Proper c={prox[0]} db={db}/>}</div>
      <Xifres db={db}/>
      <div className="grid grid-cols-4 gap-1.5">
        {tot.map(({ j, m, c }) => {
          const riv = equipPerNom(db.rivals, (m || c).opponent), t = m && TON[res(m)], seg = c && c === prox[0];
          return (
            <button key={j} onClick={() => (m ? obre(m) : riv && goTo('/rivals/' + riv.slug))} aria-label={`${(m || c).jornada}, ${(m || c).opponent}${m ? ', ' + marcador(m) : ''}`}
              className={`rounded-xl p-2 flex flex-col items-center gap-1 border ${m ? '' : 'border-dashed'}`}
              style={m ? { background: t + '14', borderColor: t + (m === ult ? 'cc' : '3a') } : { borderColor: seg ? '#E5C07B' : 'rgba(255,255,255,.15)' }}>
              <span className="w-full flex justify-between text-[10px] leading-none text-gray-400"><span>J{j}</span>{m && <b style={{ color: nota(m).color }}>{nota(m).nota.toFixed(1)}</b>}</span>
              <Escut equip={riv} size={30} className={m ? '' : 'opacity-60'}/>
              {m ? <b className="text-base font-black font-mono leading-none" style={{ color: t }}>{marcador(m)}</b>
                : <b className={`text-[11px] leading-4 ${seg ? 'text-[#E5C07B]' : 'text-gray-400'}`}>{c.dateLabel.split(' · ')[0]}</b>}
            </button>
          );
        })}
      </div>
      <LligaMini db={db}/>
    </div>
  );
}

export default function IniciMobil() {
  const { db } = useSeason();
  const C = { 1: Compacta, 2: CaraACara, 3: Temporada }[P.inici] || Compacta;
  return <C db={db} prox={pendents(db)} ult={db.matches[db.matches.length - 1]}/>;
}
