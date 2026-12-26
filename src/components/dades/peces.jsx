import React, { useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { useSeason } from '../../SeasonContext.jsx';
import { goTo } from '../../router.js';
import { Cara } from '../ui.jsx';

const fitxa = (n) => goTo('/plantilla/' + encodeURIComponent(n));
export const TONS = { gold: 'bg-gold', verd: 'bg-verd', garnet: 'bg-garnet', crema: 'bg-sorra' };

// Llista de jugadors amb barra. `rows`: [{ name, v: [valors], text }]; una barra per valor
export function Barres({ rows, tons = ['gold'], fmt = String, quants = 8, dret }) {
  const { db } = useSeason();
  const [tot, setTot] = useState(false);
  const max = Math.max(1e-6, ...rows.flatMap(r => r.v));
  if (!rows.length) return <p className="text-sorra py-3">Encara no n'hi ha.</p>;
  return (
    <div>
      <ol>{(tot ? rows : rows.slice(0, quants)).map((r, i) => { const p = db.roster.find(x => x.name === r.name); return (
        <li key={r.name}><button type="button" onClick={() => p && fitxa(p.name)} className="group w-full min-h-[44px] py-1.5 border-t border-ratlla grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3 text-left">
          <Cara p={p || r} size={40}/>
          <span className="min-w-0"><span className="block font-display font-bold text-[1.1rem] leading-tight truncate group-hover:text-gold transition-colors">{p?.shirtName || r.name}</span>
            {r.v.map((v, k) => <span key={k} className="block h-[5px] mt-1 rounded-full bg-ink-800 overflow-hidden"><span className={`block h-full rounded-full ${TONS[tons[k]]}`} style={{ width: `${(v / max) * 100}%` }}/></span>)}</span>
          <span className="text-right font-display font-extrabold tabular-nums leading-none">{dret ? dret(r) : <span className={`text-[1.45rem] ${i === 0 ? 'text-gold' : ''}`}>{fmt(r.v[0])}</span>}</span></button></li>); })}</ol>
      {rows.length > quants && <button type="button" onClick={() => setTot(!tot)} className="min-h-[44px] mt-1 text-gold font-semibold">{tot ? 'Menys' : `Els ${rows.length}`}</button>}
    </div>
  );
}

// Taula que s'ordena tocant la columna; sense `inicial`, en l'ordre que arriba. `cols`: [{ k, l, title, fmt, or }]
export function Taula({ rows, cols, inicial }) {
  const { db } = useSeason();
  const [per, setPer] = useState(inicial);
  const ord = per ? [...rows].sort((a, b) => b[per] - a[per]) : rows;
  return (
    <div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
      <table className="w-full border-collapse text-right tabular-nums">
        <thead><tr className="text-sm align-bottom">
          <th scope="col" className="sticky left-0 z-10 bg-ink-850 text-left font-normal text-pols pb-2">Jugador</th>
          {cols.map(c => <th key={c.k} scope="col" aria-sort={per === c.k ? 'descending' : 'none'} className="p-0 font-normal"><button type="button" title={c.title} onClick={() => setPer(c.k)} className={`min-h-[44px] w-full pl-3 pb-2 inline-flex items-end justify-end gap-0.5 whitespace-nowrap ${per === c.k ? 'text-gold font-semibold' : 'text-pols hover:text-crema'}`}>{per === c.k && <ArrowDown className="w-3.5 h-3.5 mb-0.5"/>}{c.l}</button></th>)}
        </tr></thead>
        <tbody>{ord.map(r => { const p = db.roster.find(x => x.name === r.name); return (
          <tr key={r.name} className="border-t border-ratlla">
            <th scope="row" className="sticky left-0 z-10 bg-ink-850 text-left p-0 pr-2"><button type="button" onClick={() => p && fitxa(p.name)} className="min-h-[44px] flex items-center gap-2.5 hover:text-gold transition-colors"><Cara p={p || r} size={34} className="hidden sm:block"/><span className="font-display font-bold text-[1.1rem] leading-none max-w-[7.5rem] truncate">{p?.shirtName || r.name}</span></button></th>
            {cols.map(c => <td key={c.k} className={`pl-3 font-display text-xl ${per === c.k ? 'font-extrabold text-crema' : 'font-semibold text-sorra'} ${r[c.k] ? '' : '!text-pols'}`}>{c.fmt ? c.fmt(r[c.k]) : r[c.k]}</td>)}
          </tr>); })}</tbody>
      </table>
    </div>
  );
}

// Núvol de cares: cada jugador al seu lloc. Tocar-ne una n'explica els números a sota
export function Nuvol({ data, x, y, ex, ey, mx, my, racons, detall }) {
  const { db } = useSeason();
  const [sel, setSel] = useState(() => [...data].sort((a, b) => (b[x] / mx + b[y] / my) - (a[x] / mx + a[y] / my))[0]?.name);
  if (!data.length) return <p className="text-sorra">Encara no hi ha prou dades.</p>;
  const X = Math.max(...data.map(d => d[x]), mx * 1.6) * 1.12 || 1, Y = Math.max(...data.map(d => d[y]), my * 1.6) * 1.16 || 1;
  const px = v => 5 + (v / X) * 92, py = v => 94 - (v / Y) * 90, s = data.find(d => d.name === sel), P = (n) => db.roster.find(p => p.name === n);
  return (
    <div>
      <p className="text-sm text-sorra mb-2">{ey} (cap amunt)</p>
      <div className="relative aspect-[4/5] sm:aspect-[16/9] bg-ink-900 rounded-lg overflow-hidden">
        <i className="absolute inset-y-0 w-px bg-crema/20" style={{ left: `${px(mx)}%` }}/><i className="absolute inset-x-0 h-px bg-crema/20" style={{ top: `${py(my)}%` }}/>
        {racons.map((t, i) => <span key={t} className={`absolute text-sm text-pols ${['left-3 top-2.5', 'right-3 top-2.5', 'right-3 bottom-2.5'][i]}`}>{t}</span>)}
        {[...data].sort((a, b) => (a.name === sel) - (b.name === sel)).map(d => (
          <button key={d.name} type="button" onClick={() => setSel(d.name)} onMouseEnter={() => setSel(d.name)} aria-label={P(d.name)?.shirtName} aria-pressed={sel === d.name}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center" style={{ left: `${px(d[x])}%`, top: `${py(d[y])}%` }}>
            <Cara p={P(d.name)} size={sel === d.name ? 44 : 34} className={`transition-all duration-200 ${sel === d.name ? 'ring-2 ring-gold' : 'ring-1 ring-ink-600'}`}/></button>))}
      </div>
      <p className="text-sm text-sorra mt-2 text-right">{ex} (cap a la dreta)</p>
      {s && <div className="mt-3 min-h-[76px]"><b className="font-display text-xl text-gold">{P(s.name)?.shirtName}</b><p className="text-[15px]">{detall(s)}</p></div>}
    </div>
  );
}
