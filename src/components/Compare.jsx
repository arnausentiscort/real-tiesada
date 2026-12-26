import React, { useMemo } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { useSeason } from '../SeasonContext.jsx';
import { calcGlobalStats } from '../utils.js';
import { buildRatings } from '../rating.js';
import { playerForm, together } from '../forma.js';
import { goTo } from '../router.js';
import PlayerForm from './PlayerForm.jsx';
import { Foto, H2, Ratlles, Tornar } from './ui.jsx';
import { calcRating, ratingStats } from './playerRating.js';

const COLORS = ['#C0261C', '#26588C'];
const val = (list, name) => list.find(([n]) => n === name)?.[1] || 0;
export const comparePath = (a, b) => `/cara-a-cara/${encodeURIComponent(a)}/${encodeURIComponent(b)}`;

function PlayerHead({ player, rating, options, onPick, side }) {
  const b = side === 'b';
  return (
    <div className={`min-w-0 ${b ? 'text-right' : ''}`}>
      <button type="button" onClick={() => goTo('/plantilla/' + encodeURIComponent(player.name))} aria-label={`Veure la fitxa de ${player.name}`}
        className="relative w-full h-72 md:h-[420px] overflow-hidden block">
        <Foto p={player} eager pos="50% 0%" className="absolute inset-0 w-full h-full"/>
        <span className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"/>
        <b className={`absolute bottom-1 ${b ? 'right-4 md:right-8 text-blau' : 'left-4 md:left-8 text-garnet-clar'} font-display font-black text-5xl md:text-9xl leading-none tabular-nums`}>{rating ?? '–'}</b>
      </button>
      <label className="sr-only" htmlFor={`cara-${side}`}>{b ? 'Segon jugador' : 'Primer jugador'}</label>
      <select id={`cara-${side}`} value={player.name} onChange={e => onPick(e.target.value)}
        className={`relative w-full min-h-[44px] bg-transparent px-3 md:px-7 font-display font-bold text-xl md:text-4xl text-crema ${b ? '[text-align-last:right]' : ''}`}>
        {options.map(p => <option key={p.name} value={p.name} className="bg-ink-850 text-base">{p.shirtName || p.name}</option>)}
      </select>
    </div>
  );
}

function Row({ label, a, b, show = v => v, lower }) {
  const has = a != null && b != null, top = Math.max(Math.abs(a || 0), Math.abs(b || 0), 0.0001);
  const win = !has || show(a) === show(b) ? null : (a > b) !== !!lower ? 0 : 1;
  const bar = (v, i) => <span className={`flex h-[5px] bg-ink-800 ${i ? 'rounded-r-full' : 'justify-end rounded-l-full'} overflow-hidden`}><span className={`${i ? 'bg-blau' : 'bg-gold'} ${win === 1 - i ? 'opacity-45' : ''}`} style={{ width: `${(Math.max(0, v || 0) / top) * 100}%` }}/></span>;
  const num = (v, i) => <b className={`font-display text-[1.45rem] leading-none tabular-nums ${i ? 'text-right' : ''} ${win === i ? (i ? 'text-blau' : 'text-gold') : win == null ? '' : 'text-pols'}`}>{v == null ? '–' : show(v)}</b>;
  return (
    <div className="py-3 border-t border-ratlla">
      <div className="grid grid-cols-[4rem_1fr_4rem] items-end gap-2">{num(a, 0)}<span className="text-center text-sorra leading-tight">{label}</span>{num(b, 1)}</div>
      <div className="grid grid-cols-2 gap-1 mt-2">{bar(a, 0)}{bar(b, 1)}</div>
    </div>
  );
}

export default function Compare({ a, b }) {
  const { db, format } = useSeason();
  const stats = useMemo(() => calcGlobalStats(db, format), [db, format]);
  const players = useMemo(() => db.roster.filter(p => val(stats.totalMinutes, p.name) > 0), [db, stats]);
  const byMin = [...players].sort((x, y) => val(stats.totalMinutes, y.name) - val(stats.totalMinutes, x.name));
  const field = byMin.filter(p => p.position !== 'Porter');
  const pa = players.find(p => p.name === a) || field[0];
  const pb = players.find(p => p.name === b && p.name !== pa?.name) || field.find(p => p.name !== pa?.name);
  const junts = useMemo(() => (pa && pb ? together(db, pa.name, pb.name) : null), [db, pa?.name, pb?.name]);
  const maxForm = useMemo(() => (!pa || !pb ? 1 : Math.max(0.1, ...[pa, pb].filter(p => p.position !== 'Porter')
    .flatMap(p => playerForm(db, p.name, format, false).map(r => r.valor || 0))) * 1.1), [db, format, pa?.name, pb?.name]);
  if (!pa || !pb) return <p className="text-sorra text-[15px] py-10">En aquest Split no hi ha prou jugadors amb minuts per comparar.</p>;

  const pick = (x, y) => goTo(comparePath(x, y));
  const anyGK = [pa, pb].some(p => p.position === 'Porter');
  const bothGK = [pa, pb].every(p => p.position === 'Porter');
  const data = p => {
    const camp = val(stats.minutesCamp, p.name), porter = val(stats.minutesPorter, p.name);
    const per50 = v => (camp >= 60 * 50 ? (v * 3000) / camp : null);
    const g = val(stats.topScorers, p.name), as = val(stats.topAssists, p.name);
    const isGK = p.position === 'Porter';
    const ambMinuts = isGK ? 0 : playerForm(db, p.name, format, false).reduce((s, r) => s + (r.senseMinuts ? 0 : r.gols + r.ass), 0);
    const sv = val(stats.saves, p.name), gc = val(stats.goalsAgainstGK, p.name);
    const ex = buildRatings(db)[p.name]?.rating != null ? buildRatings(db)[p.name].explica : null;
    return {
      nota: calcRating(p, ratingStats(stats), db), min: (camp + porter) / 60, g, as,
      xuts: val(stats.shotsTotal, p.name), porta: val(stats.shotsOnTarget, p.name), kp: val(stats.keyPasses, p.name),
      ga50: isGK ? null : per50(ambMinuts), atac: ex?.notes.atac ?? null, defensa: ex?.defensaApuntada ? ex.notes.defensa : null,
      gf50: isGK ? null : per50(val(stats.goalsFor, p.name)), gc50: isGK ? null : per50(val(stats.goalsAgainst, p.name)),
      sv: isGK ? sv : null, pct: isGK && sv + gc > 0 ? (100 * sv) / (sv + gc) : null,
      gcp: isGK && porter > 0 ? (gc * 3000) / porter : null,
    };
  };
  const A = data(pa), B = data(pb);
  const dec = v => v.toFixed(1).replace('.', ',');

  return (
    <div className="max-w-4xl mx-auto">
      <Tornar to="/plantilla">La plantilla</Tornar>
      <h1 className="sr-only">Comparar jugadors</h1>
      <section className="relative isolate mt-1 rounded-2xl overflow-hidden fosc bg-black pb-2">
        <Ratlles className="absolute inset-0 opacity-60"/>
        <div className="relative grid grid-cols-2">
          <PlayerHead side="a" player={pa} rating={A.nota} options={players.filter(p => p.name !== pb.name)} onPick={n => pick(n, pb.name)}/>
          <PlayerHead side="b" player={pb} rating={B.nota} options={players.filter(p => p.name !== pa.name)} onPick={n => pick(pa.name, n)}/>
        </div>
        <button type="button" onClick={() => pick(pb.name, pa.name)} aria-label="Canviar de costat"
          className="absolute left-1/2 -translate-x-1/2 bottom-[76px] w-11 h-11 rounded-full bg-ink-800 flex items-center justify-center hover:bg-ink-700"><ArrowLeftRight className="w-[18px] h-[18px]"/></button>
      </section>

      <p className="text-[15px] my-3">{junts.secs > 0
        ? <>Junts han jugat <b>{Math.round(junts.secs / 60)} minuts</b>: <b className="text-verd">{junts.gf} gols a favor</b> i <b className="text-garnet-clar">{junts.ga} en contra</b>.</>
        : 'No han coincidit mai al camp.'}</p>

      <section className="targeta">
        <Row label="Minuts" a={A.min} b={B.min} show={v => `${Math.round(v)}'`}/>
        {!bothGK && <>
          <Row label="Gols" a={A.g} b={B.g}/>
          <Row label="Assistències" a={A.as} b={B.as}/>
          <Row label="Gols + assistències per 50 min" a={A.ga50} b={B.ga50} show={dec}/>
          <Row label="Xuts" a={A.xuts} b={B.xuts}/>
          <Row label="Xuts a porta" a={A.porta} b={B.porta}/>
          <Row label="Passes clau" a={A.kp} b={B.kp}/>
          <Row label="Nota d'atac" a={A.atac} b={B.atac}/>
          <Row label="Nota de defensa" a={A.defensa} b={B.defensa}/>
          <Row label="Gols de l'equip amb ell al camp per 50 min" a={A.gf50} b={B.gf50} show={dec}/>
          <Row label="Gols en contra amb ell al camp per 50 min" a={A.gc50} b={B.gc50} show={dec} lower/>
        </>}
        {anyGK && <>
          <Row label="Aturades" a={A.sv} b={B.sv}/>
          <Row label="Percentatge d'aturades" a={A.pct} b={B.pct} show={v => `${Math.round(v)} %`}/>
          <Row label="Gols encaixats a porteria per 50 min" a={A.gcp} b={B.gcp} show={dec} lower/>
        </>}
      </section>

      <section className="targeta mt-2.5">
        <H2>Forma per jornada</H2>
        <p className="text-sorra max-w-prose">{anyGK ? "Del porter, el percentatge d'aturades. De la resta, el que fa en atac." : 'El que fa cadascú en atac, amb la mateixa escala.'}</p>
        <div className="grid md:grid-cols-2 gap-5 mt-6">{[pa, pb].map((p, i) => (
          <div key={p.name}><p className={`font-display font-bold text-xl mb-3 ${i ? 'text-blau' : 'text-gold'}`}>{p.shirtName || p.name}</p>
            <PlayerForm player={p} db={db} format={format} color={COLORS[i]} max={maxForm} compact/></div>))}</div>
      </section>
    </div>
  );
}
