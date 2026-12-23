import React, { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { useSeason } from '../SeasonContext.jsx';
import { goTo } from '../router.js';
import { COLOR_R, PARAULA, coma, nomTram, ordinal, previa, quan } from '../portada.js';
import { Capcalera, Escut, Forma, H2, Ratlles, Tornar, equipPerNom } from './ui.jsx';
import LligaTabs from './LligaTabs.jsx';

export { Escut, equipPerNom };

// Resultat d'un partit vist des d'un equip
const vist = (p, slug) => { const m = p.a === slug ? p.ga : p.gb, s = p.a === slug ? p.gb : p.ga; return { m, s, r: m > s ? 'V' : m < s ? 'D' : 'E' }; };

export default function Rivals({ slug }) {
  const { db } = useSeason();
  const R = db.rivals;
  if (!R) return <div><LligaTabs on="rivals"/><Capcalera>Rivals</Capcalera><p className="py-10 text-sorra text-lg">D'aquesta temporada no hi ha dades dels rivals.</p></div>;
  return slug && R.equips.some(e => e.slug === slug) ? <Fitxa R={R} slug={slug} db={db}/> : <Llista R={R}/>;
}

function Llista({ R }) {
  const nos = R.equips.find(e => e.nosaltres);
  return (
    <div>
      <LligaTabs on="rivals"/>
      <Capcalera sub={`Tot el que diuen les actes fins a la jornada ${R.jornada}`}>Rivals</Capcalera>
      <ul className="grid md:grid-cols-2 md:gap-x-12">
        {R.equips.filter(e => !e.nosaltres).map(e => {
          const nostres = R.partits.filter(p => p.ga != null && [p.a, p.b].includes(e.slug) && [p.a, p.b].includes(nos.slug));
          return (
            <li key={e.slug}><button type="button" onClick={() => goTo('/rivals/' + e.slug)} className="group w-full min-h-[96px] py-3 border-t border-ratlla flex items-center gap-4 text-left hover:bg-ink-850 transition-colors">
              <Escut equip={e} size={60}/>
              <span className="flex-1 min-w-0"><b className="block font-display text-3xl leading-none truncate">{e.nom}</b><span className="block text-sorra mt-1">{ordinal(e.pos)}, {e.pts} punts <Forma forma={e.forma} className="ml-1.5"/></span></span>
              <span className="text-right leading-none">{nostres.map(p => { const x = vist(p, nos.slug); return <span key={p.id} className={`block font-display font-bold text-2xl tabular-nums ${COLOR_R[x.r]}`}>{x.m}–{x.s}</span>; })}{!nostres.length && <span className="text-pols">per jugar</span>}</span>
              <ChevronRight className="w-5 h-5 text-pols transition-transform group-hover:translate-x-0.5"/></button></li>);
        })}
      </ul>
      <p className="text-pols mt-5">Els marcadors de la dreta són els nostres partits contra ells.</p>
    </div>
  );
}

// La prèvia: el que l'acta diu d'ells, posat per preparar el partit
function Fitxa({ R, slug, db }) {
  const P = useMemo(() => previa(R, slug), [R, slug]), { eq, nos } = P;
  const next = (db.calendar || []).find(c => new Date(c.date) > new Date() && equipPerNom(R, c.opponent)?.slug === slug), q = next && quan(next.date);
  const pj = eq.pj || 1, G = eq.golejadors || [], perSlug = Object.fromEntries(R.equips.map(e => [e.slug, e]));
  const pc = (v, t) => Math.round((v / (t || 1)) * 100), maxT = Math.max(1, ...P.trams.flatMap(t => [t.fa, t.rep]));
  const claus = [
    P.tot.rep > 4 && <>Encaixen més entre el minut <b className="text-gold">{nomTram(P.fluix)}</b>: {pc(P.trams[P.fluix].rep, P.tot.rep)} de cada 100 gols els reben allà.</>,
    P.tot.fa > 4 && <>Quan més marquen: <b className="text-gold">{P.trams.map((t, i) => t.fa === P.trams[P.fort].fa ? nomTram(i) : null).filter(Boolean).join(' i ')}</b>.</>,
    G[0] && <><b className="text-gold">{G[0].nom}</b> fa {pc(G[0].gols, eq.gf)} de cada 100 gols seus{G[1] ? `; amb ${G[1].nom}, ${pc(G[0].gols + G[1].gols, eq.gf)}` : ''}.</>,
  ].filter(Boolean);
  return (
    <div>
      <Tornar to="/rivals">Rivals</Tornar>
      <section className="relative overflow-hidden -mx-4 md:mx-0 mt-2 md:rounded-2xl bg-ink-950 px-4 md:px-12 py-9 md:py-12">
        <Ratlles className="absolute inset-x-0 bottom-0 h-full md:[--w:44px]"/><div className="absolute inset-0 bg-ink-950/45"/>
        <div className="relative flex flex-col md:flex-row md:items-center gap-6 md:gap-12"><Escut equip={eq} size={130} className="md:!w-[190px] md:!h-[190px]"/>
          <div><p className="text-lg">{q ? <><b className="text-gold">{q.falta}</b>, {q.dia} {q.num} {q.mes} a les {q.hora}</> : `${ordinal(eq.pos)} de la lliga`}</p>
            <h1 className="font-display font-black uppercase text-[clamp(3.5rem,17vw,8rem)] md:text-8xl leading-[0.84] mt-2 text-balance">{eq.nom}</h1>
            <p className="mt-3 text-[17px]">{q && `${ordinal(eq.pos)}, `}{eq.pts} punts en {eq.pj} partits <Forma forma={eq.forma} className="ml-2 text-xl"/></p></div></div>
      </section>

      <div className="grid md:grid-cols-2 gap-x-14 gap-y-12 mt-10 items-start">
        {claus.length > 0 && <section><H2>Què sabem d'ells</H2><ul className="text-lg leading-snug">{claus.map((c, i) => <li key={i} className="py-3.5 border-t border-ratlla">{c}</li>)}</ul></section>}
        <section><H2>Contra nosaltres</H2>
          {P.cara.length ? <ul>{P.cara.map(p => { const x = vist(p, nos.slug), m = db.matches.find(y => y.jornada === `Jornada ${p.jornada}`); const T = m ? 'button' : 'div'; return (
            <li key={p.id}><T {...(m ? { type: 'button', onClick: () => goTo('/partit/' + m.id) } : {})} className="w-full py-3 border-t border-ratlla flex items-center gap-5 text-left"><span className={`font-display font-black text-6xl leading-none tabular-nums ${COLOR_R[x.r]}`}>{x.m}–{x.s}</span><span className="flex-1"><b>{PARAULA[x.r]}</b><span className="block text-sorra">Jornada {p.jornada}</span></span>{m && <ChevronRight className="w-5 h-5 text-pols"/>}</T></li>); })}</ul>
            : <p className="py-3.5 border-t border-ratlla text-sorra text-lg">Encara no hi hem jugat.</p>}</section>

        {P.tot.fa + P.tot.rep > 8 && <section className="md:col-span-2"><H2>Quan marquen i quan encaixen</H2>
          <div className="flex gap-5 text-sorra mb-5"><span className="flex items-center gap-2"><i className="w-3 h-3 bg-garnet rounded-sm"/>Marquen</span><span className="flex items-center gap-2"><i className="w-3 h-3 bg-gold rounded-sm"/>Encaixen</span></div>
          <div className="grid grid-cols-5 gap-2 md:gap-6">{P.trams.map((t, i) => <div key={i}>
            <div className="h-40 flex items-end gap-1 md:gap-2 border-b border-crema/30">{[['fa', 'bg-garnet'], ['rep', 'bg-gold']].map(([k, c]) => <div key={k} className="flex-1 flex flex-col justify-end text-center h-full"><span className="font-display font-bold text-xl tabular-nums leading-none mb-1">{t[k]}</span><span className={`${c} rounded-t-sm`} style={{ height: `${(t[k] / maxT) * 78}%` }}/></div>)}</div>
            <p className="text-center text-sm md:text-base text-sorra mt-2 tabular-nums">{nomTram(i)}'</p></div>)}</div></section>}

        <section><H2>Qui marca</H2>{G.length ? <ol>{G.map(g => (
          <li key={g.nom} className="grid grid-cols-[1fr_auto] items-center min-h-[52px] border-t border-ratlla"><span className="font-semibold text-[17px]">{g.nom}<span className="text-pols font-normal"> en {g.partits} {g.partits === 1 ? 'partit' : 'partits'}</span></span><b className="font-display text-3xl tabular-nums">{g.gols}</b></li>))}</ol> : <p className="text-sorra">Sense gols a les actes.</p>}
          <p className="text-sorra mt-4">Fan {coma(eq.gf / pj)} gols per partit i n'encaixen {coma(eq.gc / pj)}.</p></section>
        <section><H2>Els seus partits</H2><ul>{[...P.jugats].reverse().map(p => { const altre = perSlug[p.a === slug ? p.b : p.a], x = vist(p, slug); return (
          <li key={p.id}><button type="button" onClick={() => goTo(altre.nosaltres ? '/classificacio' : '/rivals/' + altre.slug)} className="w-full min-h-[52px] border-t border-ratlla grid grid-cols-[2.5rem_2rem_minmax(0,1fr)_auto] items-center gap-2 text-left hover:bg-ink-850">
            <span className="text-pols">J{p.jornada}</span><Escut equip={altre} size={26}/><span className={`truncate font-semibold ${altre.nosaltres ? 'text-gold' : ''}`}>{altre.nom}</span><b className={`font-display text-2xl tabular-nums ${x.r === 'D' ? 'text-pols' : ''}`}>{x.m}–{x.s}</b></button></li>); })}</ul></section>
      </div>
    </div>
  );
}
