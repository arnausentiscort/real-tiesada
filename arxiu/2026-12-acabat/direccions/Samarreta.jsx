// Direcció A · la samarreta: el pròxim partit com un cartell, amb les ratlles granes
import React from 'react';
import { ChevronRight } from 'lucide-react';
import { goTo } from '../../router.js';
import { Boto, Escut, Foto, NOSALTRES, Ratlles, Resultat, H2 } from '../ui.jsx';
import { golejadorsDe, jn, marcador, previa, COLOR_R } from '../../portada.js';

export default function Samarreta({ d }) {
  const { next, q, rival, last, sn, top, db, T } = d, P = rival && previa(db.rivals, rival.slug);
  return <div>
    <section className="relative -mx-4 md:mx-0 md:rounded-2xl overflow-hidden bg-ink-950 px-4 md:px-10 pt-8 pb-10">
      <Ratlles className="absolute inset-x-0 bottom-0 h-3/4 opacity-80"/>
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink-950/80 to-transparent"/>
      <div className="relative">
        <p className="text-lg text-sorra">{q.falta}, {q.dia} {q.num} {q.mes}</p>
        <div className="flex items-center justify-center gap-6 my-10"><Escut equip={NOSALTRES} size={130}/><Escut equip={rival} size={130}/></div>
        <h1 className="font-display font-black uppercase leading-[0.82] text-[clamp(4.5rem,24vw,11rem)] text-crema">{next.opponent}</h1>
        <p className="font-display font-bold text-4xl text-gold mt-3">{q.hora} <span className="text-crema font-semibold">Velòdrom</span></p>
        {P && <p className="text-crema/85 mt-4 max-w-md">Van {P.eq.pos}ns i fan {(P.eq.gf / P.eq.pj).toFixed(1).replace('.', ',')} gols per partit. {P.cara.length ? `L'última vegada vam quedar ${P.cara.at(-1).n}–${P.cara.at(-1).e}.` : ''}</p>}
        <Boto className="mt-6" onClick={() => goTo('/rivals/' + rival.slug)}>Preparar el partit</Boto>
      </div>
    </section>
    <button onClick={() => goTo('/partit/' + last.id)} className="w-full flex items-center gap-4 py-6 border-b border-ratlla text-left">
      <Resultat m={last} className="text-6xl leading-none"/><span className="flex-1"><b className="block text-xl">{last.opponent}</b><span className="text-sorra">{golejadorsDe(last).map(([n, c]) => sn(n) + (c > 1 ? ` ${c}` : '')).join(', ')}</span></span><ChevronRight className="text-pols"/>
    </button>
    <H2 className="mt-10">Golejadors</H2>
    <div className="grid grid-cols-3 gap-2">{top.slice(0, 3).map(([p, v]) => <div key={p.name} className="relative h-56 overflow-hidden"><Foto p={p} className="absolute inset-0 w-full h-full"/><span className="absolute bottom-1 left-1 font-display font-black text-5xl text-gold">{v}</span></div>)}</div>
    <H2 className="mt-10">La temporada</H2>
    <p className="text-sorra">{T.v} victòries, {T.e} empat i {T.d} derrotes</p>
    <div className="flex flex-wrap gap-x-5 gap-y-3 mt-4">{db.matches.map(m => { const { gf, ga, r } = marcador(m); return <span key={m.id} className={`font-display font-bold text-3xl ${COLOR_R[r]}`}>{gf}–{ga}<small className="block text-sm font-normal text-pols">J{jn(m)}</small></span>; })}</div>
  </div>;
}
