// Direcció C · el vestidor: la gent primer. L'equip formant com a la foto, i cada número té cara
import React from 'react';
import { ChevronRight } from 'lucide-react';
import { goTo } from '../../router.js';
import { Escut, Foto, H2, Ratlles, Resultat } from '../ui.jsx';
import { golejadorsDe, marcador, COLOR_R, jn } from '../../portada.js';

export default function Vestidor({ d }) {
  const { next, q, rival, last, sn, top, ass, gk, db, T, F } = d;
  const trio = [ass[0], top[0], gk].filter(Boolean);
  return <div>
    <section className="relative -mx-4 md:mx-0 bg-black overflow-hidden md:rounded-2xl isolate">
      <Ratlles className="absolute inset-x-0 bottom-0 h-2/3 opacity-60"/>
      <div className="relative grid grid-cols-3 pt-6">{trio.map(([p, v, l], i) => (
        <button key={p.name} onClick={() => goTo('/plantilla/' + encodeURIComponent(p.name))} className={`relative text-left ${i === 1 ? 'z-10' : 'pt-10'}`}>
          <Foto p={p} eager className={`w-full ${i === 1 ? 'h-[340px] md:h-[520px] scale-110' : 'h-[300px] md:h-[470px]'}`} pos="center 20%"/>
          <span className="absolute inset-x-0 bottom-0 px-3 pb-4 pt-16 bg-gradient-to-t from-black via-black/70 to-transparent"><b className={`font-display font-black leading-none block ${i === 1 ? 'text-7xl text-gold' : 'text-5xl'}`}>{v}</b><span className="font-display font-bold text-xl leading-none block truncate">{p.shirtName}</span><span className="text-sm text-sorra">{l}</span></span>
        </button>))}</div>
    </section>
    <div className="grid md:grid-cols-2 md:gap-10">
      <button onClick={() => goTo('/rivals/' + rival.slug)} className="flex items-center gap-4 py-6 border-b border-ratlla text-left"><Escut equip={rival} size={64}/><span className="flex-1"><b className="font-display text-4xl leading-none block">{next.opponent}</b><span className="text-sorra">{q.dia} {q.num} {q.mes}, {q.hora}</span></span><ChevronRight className="text-pols"/></button>
      <button onClick={() => goTo('/partit/' + last.id)} className="flex items-center gap-4 py-6 border-b border-ratlla text-left"><Resultat m={last} className="text-5xl leading-none"/><span className="flex-1"><b className="block text-lg">{last.opponent}</b><span className="text-sorra">{golejadorsDe(last).map(([n, c]) => sn(n) + (c > 1 ? ` ${c}` : '')).join(', ')}</span></span><ChevronRight className="text-pols"/></button>
    </div>
    <H2 className="mt-10">A tocar</H2>
    <ul>{F.slice(0, 4).map(f => <li key={f.p.name + f.k} className="py-3 border-t border-ratlla flex justify-between"><span className="font-display font-bold text-2xl">{f.p.shirtName}</span><span className="text-sorra">a {f.falten} de {f.next} {f.k}</span></li>)}</ul>
    <H2 className="mt-10">{T.v} victòries, {T.e} empat, {T.d} derrotes</H2>
    <div className="flex flex-wrap gap-x-5 gap-y-3">{db.matches.map(m => { const x = marcador(m); return <span key={m.id} className={`font-display font-bold text-3xl ${COLOR_R[x.r]}`}>{x.gf}–{x.ga}<small className="block text-sm font-normal text-pols">J{jn(m)}</small></span>; })}</div>
  </div>;
}
