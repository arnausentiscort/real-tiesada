import React, { useMemo } from 'react';
import { ArrowLeftRight, ChevronLeft } from 'lucide-react';
import { useSeason } from '../SeasonContext.jsx';
import { calcGlobalStats } from '../utils.js';
import { buildRatings } from '../rating.js';
import { playerForm, together } from '../forma.js';
import { goTo, goBack } from '../router.js';
import PlayerForm from './PlayerForm.jsx';
import { calcRating, ratingStats } from './playerRating.js';

const BASE = import.meta.env.BASE_URL;
const COLORS = ['#BF9340', '#4A9BE0'];
const val = (list, name) => list.find(([n]) => n === name)?.[1] || 0;
export const comparePath = (a, b) => `/cara-a-cara/${encodeURIComponent(a)}/${encodeURIComponent(b)}`;

function PlayerHead({ player, rating, color, options, onPick, side }) {
  return (
    <div className="min-w-0 flex-1 text-center">
      <button type="button" onClick={() => goTo('/plantilla/' + encodeURIComponent(player.name))}
        aria-label={`Veure la fitxa de ${player.name}`}
        className="relative w-full h-36 sm:h-48 rounded-2xl overflow-hidden bg-[#111] border-b-4 block" style={{ borderBottomColor: color }}>
        {player.photo
          ? <img src={`${BASE}${player.photo}`} alt="" className="absolute inset-0 w-full h-full object-cover object-top"/>
          : <span className="text-5xl font-black text-white/15">{player.number ?? player.name[0]}</span>}
        <span className="absolute top-2 left-2 min-w-[36px] px-2 py-1 rounded-lg bg-black/75 text-lg font-black text-white tabular-nums">{rating ?? '—'}</span>
      </button>
      <label className="sr-only" htmlFor={`cara-${side}`}>{side === 'a' ? 'Primer jugador' : 'Segon jugador'}</label>
      <select id={`cara-${side}`} value={player.name} onChange={e => onPick(e.target.value)}
        className="mt-2 w-full h-11 rounded-xl bg-[#121212] border border-white/15 px-2 text-base font-bold text-white">
        {options.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
      </select>
    </div>
  );
}

function Row({ label, a, b, show = v => v, lower }) {
  const has = a != null && b != null;
  const top = Math.max(Math.abs(a || 0), Math.abs(b || 0), 0.0001);
  const win = !has || show(a) === show(b) ? null : (a > b) !== !!lower ? 0 : 1;
  const bar = (v, i) => (
    <div className={`flex-1 h-2 rounded-full bg-white/6 overflow-hidden flex ${i === 0 ? 'justify-end' : ''}`}>
      {v > 0 && <div className="h-full rounded-full" style={{ width: `${(v / top) * 100}%`, background: COLORS[i], opacity: win === 1 - i ? 0.5 : 1 }}/>}
    </div>
  );
  const num = (v, i) => <span className={`w-14 shrink-0 tabular-nums text-sm ${i === 0 ? 'text-left' : 'text-right'} ${win === i ? 'font-black text-white' : 'font-medium text-gray-400'}`}>{v == null ? '—' : show(v)}</span>;
  return (
    <div className="py-2">
      <p className="text-center text-xs text-gray-400 mb-1">{label}</p>
      <div className="flex items-center gap-2">{num(a, 0)}{bar(a, 0)}{bar(b, 1)}{num(b, 1)}</div>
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
  if (!pa || !pb) return <p className="text-gray-500 text-sm py-10 text-center">En aquest Split no hi ha prou jugadors amb minuts per comparar.</p>;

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
    <div className="animate-fade-in max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => goBack('/plantilla')} aria-label="Tornar"
          className="w-11 h-11 -ml-2 rounded-xl flex items-center justify-center text-gray-400 hover:text-white"><ChevronLeft className="w-5 h-5"/></button>
        <h2 className="text-2xl sm:text-3xl font-black text-white">Cara a cara</h2>
      </div>

      <div className="flex items-start gap-2 sm:gap-4">
        <PlayerHead side="a" player={pa} rating={A.nota} color={COLORS[0]} options={players.filter(p => p.name !== pb.name)} onPick={n => pick(n, pb.name)}/>
        <button type="button" onClick={() => pick(pb.name, pa.name)} aria-label="Canviar de costat"
          className="mt-12 sm:mt-20 w-11 h-11 shrink-0 rounded-full border border-white/15 flex items-center justify-center text-gray-400 hover:text-white">
          <ArrowLeftRight className="w-4 h-4"/>
        </button>
        <PlayerHead side="b" player={pb} rating={B.nota} color={COLORS[1]} options={players.filter(p => p.name !== pa.name)} onPick={n => pick(pa.name, n)}/>
      </div>

      <section className="bg-[#1a1a1a] rounded-2xl border border-white/5 px-4 py-3 divide-y divide-white/5">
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
          <Row label="Gols de l'equip amb ell al camp, per 50 min" a={A.gf50} b={B.gf50} show={dec}/>
          <Row label="Gols en contra amb ell al camp, per 50 min (menys és millor)" a={A.gc50} b={B.gc50} show={dec} lower/>
        </>}
        {anyGK && <>
          <Row label="Aturades" a={A.sv} b={B.sv}/>
          <Row label="Percentatge d'aturades" a={A.pct} b={B.pct} show={v => `${Math.round(v)} %`}/>
          <Row label="Gols encaixats a porteria, per 50 min (menys és millor)" a={A.gcp} b={B.gcp} show={dec} lower/>
        </>}
      </section>

      <section className="bg-[#1a1a1a] rounded-2xl border border-white/5 p-4">
        <h3 className="text-sm font-bold text-[#E5C07B] mb-1">Quan juguen junts</h3>
        {junts.secs > 0
          ? <p className="text-sm text-gray-300"><b className="text-white">{Math.round(junts.secs / 60)} min</b> alhora al camp: <b className="text-emerald-400">{junts.gf} gols a favor</b> i <b className="text-[#E06B5E]">{junts.ga} en contra</b>.</p>
          : <p className="text-sm text-gray-400">No han coincidit mai al camp.</p>}
      </section>

      <section className="bg-[#1a1a1a] rounded-2xl border border-white/5 p-4 space-y-5">
        <div>
          <h3 className="text-sm font-bold text-[#E5C07B]">Forma per jornada</h3>
          <p className="text-xs text-gray-500">{anyGK ? "Del porter, el % d'aturades. De la resta, el que fa en atac." : "El que fa cadascú en atac: gols, assistències, xuts i passes clau. La mateixa escala per a tots dos."}</p>
        </div>
        {[pa, pb].map((p, i) => (
          <div key={p.name}>
            <p className="text-xs font-bold text-white mb-2 flex items-center gap-2"><span className="w-3 h-3 rounded-sm" style={{ background: COLORS[i] }}/>{p.shirtName || p.name}</p>
            <PlayerForm player={p} db={db} format={format} color={COLORS[i]} max={maxForm} compact/>
          </div>
        ))}
      </section>
    </div>
  );
}
