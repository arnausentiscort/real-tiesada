import React, { useState } from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { useSeason } from '../SeasonContext.jsx';
import { goTo } from '../router.js';
import { coma, jn, ordinal, proper, quan } from '../portada.js';
import { Boto, Capcalera, Escut, H2, Pestanyes, Ratlles, Resultat, equipPerNom } from './ui.jsx';
import LligaTabs from './LligaTabs.jsx';

const MESOS = ['Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny', 'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'];
// Setmanes sense partit conegudes de la 1a Lliga Velòdrom F7
const LLIURES = ['2026-10-06', '2026-12-08', '2026-12-15', '2026-12-29', '2027-01-05'];
const DIA = ['dg', 'dl', 'dt', 'dc', 'dj', 'dv', 'ds'];

function Fila({ c, m, rival }) {
  const d = new Date(c.date), q = quan(c.date);
  return (
    <li><button type="button" onClick={() => m ? goTo('/partit/' + encodeURIComponent(m.id)) : rival && goTo('/rivals/' + rival.slug)}
      className="group w-full min-h-[72px] grid grid-cols-[3rem_2.5rem_minmax(0,1fr)_auto_1.25rem] items-center gap-3 border-t border-ratlla text-left hover:bg-ink-850 transition-colors">
      <span className="leading-none"><b className="font-display font-extrabold text-3xl tabular-nums">{d.getDate()}</b><span className="block text-sm text-pols mt-0.5">{DIA[d.getDay()]}</span></span>
      <Escut equip={rival || { nom: c.opponent }} size={36}/>
      <span className="min-w-0"><span className="block font-semibold text-[17px] truncate">{c.opponent}</span><span className="block text-pols truncate">J{jn(c)}, {c.isHome ? 'local' : 'visitant'}{!m && rival ? `, van ${ordinal(rival.pos, true)}` : ''}</span></span>
      {m ? <Resultat m={m} className="text-4xl leading-none"/> : <span className="font-display font-bold text-2xl tabular-nums">{q.hora}</span>}
      <ChevronRight className="w-5 h-5 text-pols transition-transform group-hover:translate-x-0.5"/></button></li>
  );
}

function Proper({ c, rival }) {
  const q = quan(c.date);
  return (
    <section className="relative overflow-hidden -mx-4 md:mx-0 md:rounded-2xl bg-ink-950 px-4 md:px-10 py-8 mb-12">
      <Ratlles className="absolute inset-x-0 bottom-0 h-full"/><div className="absolute inset-0 bg-ink-950/45"/>
      <div className="relative flex items-center gap-5 md:gap-8"><Escut equip={rival || { nom: c.opponent }} size={92}/>
        <div className="min-w-0"><p><b className="text-gold">{q.falta}</b>, {q.dia} {q.num} {q.mes}</p><h2 className="font-display font-black text-5xl md:text-7xl leading-[0.9] mt-1">{c.opponent}</h2>
          <p className="font-display font-bold text-2xl mt-1.5"><span className="text-gold">{q.hora}</span>, {c.isHome ? 'local' : 'visitant'}</p></div></div>
      {rival && <div className="relative mt-6 flex flex-wrap items-center justify-between gap-4">
        {rival.golejadors?.length > 0 && <p className="text-[17px]">Vigileu {rival.golejadors.slice(0, 2).map(g => `${g.nom} (${g.gols})`).join(' i ')}. Encaixen {coma(rival.gc / (rival.pj || 1))} gols per partit.</p>}
        <Boto className="w-full sm:w-auto" onClick={() => goTo('/rivals/' + rival.slug)}>Preparar el partit <ArrowRight className="w-[18px] h-[18px]"/></Boto></div>}
    </section>
  );
}

export default function Calendari() {
  const { db, season } = useSeason();
  const R = db.rivals, cal = db.calendar || [], next = proper(db), jugat = (c) => db.matches.find(m => m.jornada === c.jornada);
  const passat = (c) => !!jugat(c) || new Date(c.date) < new Date(Date.now() - 3 * 3600000);
  const queden = cal.filter(c => !passat(c)), jugats = cal.filter(passat).reverse();
  const [veure, setVeure] = useState(queden.length ? 'queden' : 'jugats');
  const llista = veure === 'queden' ? [...queden.filter(c => c !== next), ...(season.id === 's3' ? LLIURES.map(d => ({ lliure: true, date: `${d}T12:00:00` })).filter(x => new Date(x.date) > new Date()) : [])].sort((a, b) => new Date(a.date) - new Date(b.date)) : jugats;
  const mesos = llista.reduce((a, c) => { const k = MESOS[new Date(c.date).getMonth()]; (a.at(-1)?.k === k ? a.at(-1).l : (a.push({ k, l: [] }), a.at(-1).l)).push(c); return a; }, []);
  return (
    <div>
      <LligaTabs on="calendari"/>
      <Capcalera sub={db.leagueLabel || season.period}>{queden.length ? `Queden ${queden.length} partits` : 'Calendari'}</Capcalera>
      {!cal.length ? <p className="py-16 text-sorra text-lg">Encara no hi ha calendari d'aquesta temporada.</p> : <>
        {next && <Proper c={next} rival={equipPerNom(R, next.opponent)}/>}
        <Pestanyes label="Quins partits" value={veure} onChange={setVeure} items={[['queden', `Per jugar (${queden.length})`], ['jugats', `Jugats (${jugats.length})`]]} className="mb-8"/>
        <div className="grid lg:grid-cols-2 gap-x-14 gap-y-10 items-start">{mesos.map(({ k, l }) => (
          <section key={k}><H2>{k}</H2><ul>{l.map(c => c.lliure
            ? <li key={c.date} className="min-h-[56px] grid grid-cols-[3rem_1fr] items-center gap-3 border-t border-ratlla text-pols"><span className="font-display font-bold text-3xl">{new Date(c.date).getDate()}</span>Setmana sense partit</li>
            : <Fila key={c.jornada} c={c} m={jugat(c)} rival={equipPerNom(R, c.opponent)}/>)}</ul></section>))}</div>
      </>}
    </div>
  );
}
