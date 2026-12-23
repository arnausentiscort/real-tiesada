import React, { useMemo, useState } from 'react';
import { useSeason } from '../../SeasonContext.jsx';
import { calcLineupStats } from '../../junts.js';
import { coma } from '../../portada.js';
import { Cara, H2, Pestanyes } from '../ui.jsx';

const ORD = {
  gols:    ['Més gols junts', (a, b) => b.goalsFor - a.goalsFor || a.goalsAgainst - b.goalsAgainst, 'total'],
  rebuts:  ['Més gols encaixats junts', (a, b) => b.goalsAgainst - a.goalsAgainst || a.secs - b.secs, 'total'],
  net:     ['Millor diferència', (a, b) => b.net - a.net],
  atac:    ['Més gols a favor', (a, b) => b.gf - a.gf],
  defensa: ['Menys gols en contra', (a, b) => a.gc - b.gc],
  contra:  ['Més gols en contra', (a, b) => b.gc - a.gc],
  pitjor:  ['Pitjor diferència', (a, b) => a.net - b.net],
};

export default function Junts() {
  const { db, format } = useSeason();
  const L = useMemo(() => calcLineupStats(db.matches), [db]), M = format.totalMinutes || 50;
  const [qui, setQui] = useState('parelles'), [ord, setOrd] = useState('net');
  const min = qui === 'parelles' ? 40 : 30, [, fn, mode] = ORD[ord];
  const rows = useMemo(() => (qui === 'parelles' ? L.allPairs : L.allTrios)
    .map(r => { const k = r.secs ? M * 60 / r.secs : 0, gf = r.goalsFor * k, gc = r.goalsAgainst * k; return { ...r, gf, gc, net: gf - gc }; })
    .filter(r => mode === 'total' ? (ord === 'gols' ? r.goalsFor : r.goalsAgainst) > 0 : r.secs >= min * 60).sort(fn).slice(0, 10), [L, qui, ord, M, min, fn, mode]);
  const sn = (n) => db.roster.find(p => p.name === n)?.shirtName || n, tot = mode === 'total';
  return (
    <section>
      <H2>Qui funciona junt</H2>
      <p className="text-sorra max-w-prose">{tot ? 'Gols de tota la temporada mentre coincidien al camp.' : `Gols per ${M} minuts junts. Només qui ha coincidit ${min} minuts o més.`}</p>
      <Pestanyes label="Quants junts" value={qui} onChange={setQui} items={[['parelles', 'Parelles'], ['trios', 'Trios']]} className="mt-4"/>
      <label className="flex items-center gap-3 my-4"><span className="text-sorra">Ordre</span>
        <select value={ord} onChange={e => setOrd(e.target.value)} className="flex-1 sm:flex-none min-h-[48px] bg-ink-800 rounded-lg px-3 text-[16px] font-semibold">
          <optgroup label={`Per ${M} minuts`}>{Object.entries(ORD).filter(([, o]) => !o[2]).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</optgroup>
          <optgroup label="Tota la temporada">{Object.entries(ORD).filter(([, o]) => o[2]).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</optgroup></select></label>
      {!rows.length && <p className="text-sorra py-3">Encara no hi ha prou minuts junts.</p>}
      <ol className="lg:columns-2 lg:gap-14">{rows.map(r => (
        <li key={r.players.join()} className="break-inside-avoid min-h-[76px] py-2 border-t border-ratlla grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
          <span className="flex">{r.players.map((n, j) => <Cara key={n} p={db.roster.find(p => p.name === n)} size={qui === 'parelles' ? 44 : 38} className={`ring-2 ring-ink-900 ${j ? '-ml-3' : ''}`}/>)}</span>
          <span className="min-w-0 leading-tight"><span className="block font-display font-bold text-xl">{r.players.map(sn).join(', ')}</span><span className="text-sm text-pols">{Math.round(r.secs / 60)} minuts junts</span></span>
          <span className="text-right leading-none">{tot
            ? <><b className={`font-display text-4xl tabular-nums ${ord === 'gols' ? 'text-gold' : 'text-garnet-clar'}`}>{ord === 'gols' ? r.goalsFor : r.goalsAgainst}</b><span className="block text-sm text-pols mt-1">{ord === 'gols' ? `${r.goalsAgainst} en contra` : `${r.goalsFor} a favor`}</span></>
            : <><b className={`font-display text-4xl tabular-nums ${r.net > 0.05 ? 'text-gold' : r.net < -0.05 ? 'text-garnet-clar' : ''}`}>{r.net > 0 ? '+' : ''}{coma(r.net)}</b><span className="block text-sm text-pols mt-1 tabular-nums">{coma(r.gf)} a {coma(r.gc)}</span></>}</span>
        </li>))}</ol>
    </section>
  );
}
