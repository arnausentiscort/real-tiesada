// Una fila per jugador amb tot el que va fer; obrir-la ensenya cada acció amb el seu minut
import React, { useMemo } from 'react';
import { ChevronDown } from 'lucide-react';
import { DEFENSE_TYPES, defenseType } from '../../defensa.js';
import { Cara } from '../ui.jsx';

const COLS = 'grid grid-cols-[minmax(0,1fr)_2.6rem_2.9rem_2.3rem_2.3rem_1rem] md:grid-cols-[minmax(0,1fr)_5rem_5rem_5rem_5rem_5rem_1.5rem] gap-1.5 md:gap-3 items-center';

export default function Jugadors({ match, db, onJump, totals }) {
  const rows = useMemo(() => {
    const R = {}, r = (n) => (R[n] ||= { n, gf: 0, ga: 0, camp: false, xuts: [], kp: [], dr: [], def: [], gols: 0 });
    (match.goals || match.events?.goals || []).forEach(g => { (g.onPitch || []).forEach(n => { const x = r(n); x.camp = true; x[g.type === 'favor' ? 'gf' : 'ga']++; }); if (g.type === 'favor' && g.scorer) r(g.scorer).gols++; });
    for (const [k, src] of [['xuts', match.shots], ['kp', match.keyPasses], ['dr', match.dribbles], ['def', match.defense]]) Object.entries(src || {}).forEach(([n, l]) => { r(n)[k] = l; });
    return Object.values(R).map(x => ({ ...x, dif: x.gf - x.ga, bones: x.def.filter(e => e.type !== 'perdua').length })).sort((a, b) => b.dif - a.dif || b.gf - a.gf);
  }, [match]);
  if (!rows.length) return <p className="text-sorra text-lg">Encara no hi ha accions apuntades d'aquest partit.</p>;
  const defTot = DEFENSE_TYPES.map(t => [t.short.toLowerCase(), rows.reduce((a, r) => a + r.def.filter(e => e.type === t.key).length, 0)]).filter(([, n]) => n);
  const hiHa = (k) => rows.some(r => r[k].length);
  const N = ({ v, c = '', cls = '' }) => <span className={`text-right font-display text-2xl font-bold tabular-nums ${v ? c : 'text-ink-600'} ${cls}`}>{v ?? '–'}</span>;
  return (
    <div>
      <p className="text-sorra max-w-prose mb-4">«Dif.» són els gols a favor menys els gols en contra amb ell al camp. Toca un jugador per veure cada acció{onJump ? ' i saltar al vídeo' : ''}.</p>
      <div className={`${COLS} text-sm text-pols pb-1`}><span>Jugador</span><span className="text-right">Dif.</span><span className="text-right">Xuts</span><span className="text-right">Clau</span><span className="hidden md:block text-right">Regats</span><span className="text-right">Def.</span></div>
      {rows.map(r => { const p = db.roster.find(x => x.name === r.n), on = r.xuts.filter(s => s.onTarget).length, pal = r.xuts.filter(s => s.post).length; return (
        <details key={r.n} className="group border-t border-ratlla">
          <summary className={`${COLS} min-h-[56px] cursor-pointer list-none`}>
            <span className="flex items-center gap-2.5 min-w-0"><Cara p={p || { name: r.n }} size={34} className="hidden min-[380px]:block"/><b className="font-display text-xl truncate">{p?.shirtName || r.n}</b></span>
            <span className={`text-right font-display text-2xl font-extrabold tabular-nums ${r.dif > 0 ? 'text-gold' : r.dif < 0 ? 'text-garnet-clar' : ''}`}>{r.camp ? `${r.dif > 0 ? '+' : r.dif < 0 ? '−' : ''}${Math.abs(r.dif)}` : '–'}</span>
            <span className={`text-right font-display text-2xl font-bold tabular-nums ${r.xuts.length ? '' : 'text-ink-600'}`}>{r.xuts.length ? `${on}/${r.xuts.length}` : hiHa('xuts') ? 0 : '–'}</span>
            <N v={hiHa('kp') ? r.kp.length : null}/><N v={hiHa('dr') ? r.dr.length : null} cls="hidden md:block"/><N v={hiHa('def') ? r.bones : null}/><ChevronDown className="w-4 h-4 text-pols justify-self-end transition-transform group-open:rotate-180"/></summary>
          <div className="pb-5 space-y-3">
            {r.camp && <p className="text-sorra">{r.gf} gols a favor i {r.ga} en contra amb ell al camp{totals?.[r.n] ? `, en ${Math.round(totals[r.n] / 60)} minuts` : ''}.</p>}
            <Accions t={`Xuts, ${on} a porta${pal ? `, ${pal} al pal` : ''}`} l={r.xuts} nom={e => e.post ? 'pal' : e.onTarget ? 'a porta' : 'fora'} fort={e => e.post || e.onTarget} onJump={onJump}/>
            <Accions t="Passes clau" l={r.kp} onJump={onJump}/><Accions t="Regats" l={r.dr} onJump={onJump}/>
            <Accions t="Defensa" l={r.def} nom={e => defenseType(e.type)?.short.toLowerCase()} fort={e => ['salvadaGol', 'salvada', 'recAccio'].includes(e.type)} mal={e => e.type === 'perdua'} onJump={onJump}/>
          </div>
        </details>); })}
      {defTot.length > 0 && <p className="text-sorra mt-5">Defensa de tot l'equip: {defTot.map(([l, n]) => `${n} ${l}`).join(', ')}.</p>}
      <p className="text-pols mt-2">Xuts: a porta de tots els fets. Clau: passes clau. Def.: accions defensives. Un guió vol dir que no es va apuntar.</p>
    </div>
  );
}

const Accions = ({ t, l, nom, fort, mal, onJump }) => l.length > 0 && (
  <div><p className="font-semibold mb-1.5">{t}</p><div className="flex flex-wrap gap-1.5">{l.map((e, i) => { const T = onJump ? 'button' : 'span'; return (
    <T key={i} {...(onJump ? { type: 'button', onClick: () => onJump(e.time) } : {})} className={`min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-lg bg-ink-800 tabular-nums ${onJump ? 'hover:bg-ink-700' : ''}`}><b className={mal?.(e) ? 'text-garnet-clar' : fort?.(e) ? 'text-gold' : ''}>{e.time}</b>{nom && <span className="text-sorra">{nom(e)}</span>}</T>); })}</div></div>
);
