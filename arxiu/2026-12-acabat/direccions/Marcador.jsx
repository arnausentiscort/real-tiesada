// Direcció B · el marcador: només xifres; tota la temporada és una llista de resultats enormes
import React from 'react';
import { goTo } from '../../router.js';
import { golejadorsDe, jn, marcador, COLOR_R } from '../../portada.js';

export default function Marcador({ d }) {
  const { next, q, last, sn, db, T } = d, L = marcador(last), rows = [...db.matches].reverse().slice(1);
  return <div>
    <button onClick={() => goTo('/partit/' + last.id)} className="block w-full text-left pt-2">
      <p className="text-lg text-sorra">Últim partit, contra {last.opponent}</p>
      <p className={`font-display font-black tabular-nums leading-[0.78] text-[clamp(9rem,47vw,22rem)] tracking-tight -ml-1 mt-4 ${COLOR_R[L.r]}`}>{L.gf}–{L.ga}</p>
      <p className="mt-6 text-xl">{golejadorsDe(last).map(([n, c]) => sn(n) + (c > 1 ? ` ${c}` : '')).join(', ')}</p>
    </button>
    <button onClick={() => goTo('/calendari')} className="w-full mt-8 bg-gold text-ink-950 text-left px-4 py-4 -mx-4 md:mx-0 box-content md:box-border">
      <span className="font-display font-black text-5xl leading-none block">{next.opponent}</span><span className="text-lg font-semibold">{q.falta}, {q.dia} {q.num} {q.mes}, {q.hora}</span>
    </button>
    <p className="mt-10 text-sorra text-lg">{T.v} victòries, {T.e} empat, {T.d} derrotes. {T.gf} gols a favor i {T.ga} en contra.</p>
    <ul className="mt-4">{rows.map(m => { const x = marcador(m); return <li key={m.id}><button onClick={() => goTo('/partit/' + m.id)} className="w-full grid grid-cols-[3rem_1fr_auto] items-center border-t border-ratlla py-2 text-left"><span className="text-pols">J{jn(m)}</span><span className="text-xl font-semibold">{m.opponent}</span><span className={`font-display font-black text-7xl leading-none tabular-nums ${COLOR_R[x.r]}`}>{x.gf}–{x.ga}</span></button></li>; })}</ul>
  </div>;
}
