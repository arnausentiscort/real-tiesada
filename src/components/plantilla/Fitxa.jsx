import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Play, Share2 } from 'lucide-react';
import { goBack, goTo } from '../../router.js';
import { buildRatings } from '../../rating.js';
import { coma, jn, totalCarrera } from '../../portada.js';
import { calcRating } from '../playerRating.js';
import PlayerForm from '../PlayerForm.jsx';
import { BASE, Boto, Cara, H2, Pestanyes, Ratlles, Tornar } from '../ui.jsx';
import { POS, companysDe, golsDe, jornades, momentsDe, nivell, val, videoDe } from './dades.js';
import Nota from './Nota.jsx';

const min = (s) => Math.round(s / 60);
const plural = (n, un, molts) => (n === 1 ? un : molts);

export default function Fitxa({ player: p, stats, db, format }) {
  const [tab, setTab] = useState('resum'), [copiat, setCopiat] = useState(false);
  useEffect(() => { const k = e => e.key === 'Escape' && goBack('/plantilla'); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const gk = p.position === 'Porter', nota = calcRating(p, stats, db), T = nivell(nota), R = !gk && buildRatings(db)[p.name];
  const D = useMemo(() => ({ moments: momentsDe(db, p.name), gols: golsDe(db, p.name, 'scorer'), ass: golsDe(db, p.name, 'assist'), amb: companysDe(db, p.name) }), [db, p.name]);
  const n = (l) => val(l, p.name), camp = n(stats.minutesCamp), porter = n(stats.minutesPorter), tot = totalCarrera(p.id);
  const comparteix = async () => {
    try {
      if (navigator.share) await navigator.share({ title: `${p.name}, Real Tiesada`, url: location.href });
      else { await navigator.clipboard.writeText(location.href); setCopiat(true); setTimeout(() => setCopiat(false), 2000); }
    } catch { /* cancel·lat */ }
  };
  const grans = gk ? [[n(stats.saves), 'aturades'], [n(stats.goalsAgainstGK), 'encaixats'], [`${min(n(stats.totalMinutes))}'`, 'minuts']]
    : [[n(stats.topScorers), plural(n(stats.topScorers), 'gol', 'gols')], [n(stats.topAssists), plural(n(stats.topAssists), 'assistència', 'assistències')], [`${min(n(stats.totalMinutes))}'`, 'minuts']];
  const items = [['resum', 'Resum'], R?.rating != null && ['nota', 'La nota'], D.gols.length + D.ass.length > 0 && ['gols', 'Gols'], ['moments', 'Moments'], D.amb.length > 0 && ['amb', 'Companys']].filter(Boolean);
  return (
    <article>
      <Tornar to="/plantilla">La plantilla</Tornar>
      <header className="relative isolate mt-1 rounded-2xl overflow-hidden fosc bg-black md:min-h-[480px] md:flex md:items-end" style={T && { borderBottom: `3px solid ${T.color}` }}>
        <Ratlles className="absolute inset-x-0 bottom-0 h-[70%] opacity-70 md:[--w:44px]"/>
        <div className="absolute inset-y-0 right-0 w-[56%] md:w-[52%]">
          {p.photo ? <img src={BASE + p.photo} alt="" className="absolute inset-0 w-full h-full object-cover object-top mix-blend-lighten"/>
            : <span aria-hidden className="absolute inset-0 flex items-center justify-center font-display font-black text-[15rem] text-ink-700">{p.number}</span>}
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/60 to-transparent md:hidden"/>
        <div className="relative px-4 md:px-12 pt-4 pb-4 md:pb-12 md:max-w-[62%]">
          <p className="text-[15px] text-crema"><b style={{ color: POS[p.position]?.[1] }}>{p.position}</b>{p.number != null && `, dorsal ${p.number}`}{p.status === 'lesionat' && <span className="text-garnet-clar">, lesionat</span>}</p>
          <h1 className="font-display font-black leading-[0.84] text-[2.9rem] md:text-[7.5rem] mt-1 max-w-[62%] md:max-w-none break-words">{p.shirtName || p.name}</h1>
          {p.name.toUpperCase() !== p.shirtName && <p className="text-sorra mt-2">{p.name}</p>}
          <dl className="mt-4 flex items-end gap-5 md:gap-10">{[...grans, nota != null && [nota, 'nota']].filter(Boolean).map(([v, l]) => (
            <div key={l} className="flex flex-col-reverse"><dt className="text-sm md:text-base text-sorra mt-1">{l}</dt><dd className={`font-display font-black text-[2rem] md:text-6xl leading-[0.85] tabular-nums `} style={l === 'nota' ? { color: T?.color } : undefined}>{v}</dd></div>))}</dl>
        </div>
      </header>
      <div className="grid grid-cols-2 md:flex gap-3 mt-5">
        <Boto className="col-span-2" onClick={() => goTo(`/jugades/${encodeURIComponent(p.name)}`)}><Play className="w-[18px] h-[18px]" fill="currentColor"/>Les seves jugades</Boto>
        {n(stats.totalMinutes) > 0 && <Boto tone="quiet" onClick={() => goTo('/cara-a-cara/' + encodeURIComponent(p.name))}><ArrowLeftRight className="w-[18px] h-[18px]"/>Comparar</Boto>}
        <Boto tone="quiet" onClick={comparteix}>{copiat ? <><Check className="w-[18px] h-[18px]"/>Copiat</> : <><Share2 className="w-[18px] h-[18px]"/>Compartir</>}</Boto>
      </div>
      <section className="targeta mt-3"><Pestanyes label="Fitxa" items={items} value={tab} onChange={setTab} className="mb-4"/>
      {tab === 'resum' && <div className="space-y-5">
        {n(stats.totalMinutes) > 0 && <section><H2>Forma per jornada</H2><p className="text-sorra mb-4 max-w-prose">{gk ? 'Quina part dels xuts a porteria atura.' : 'El que fa en atac: gols, assistències, xuts i passes clau. Un gol val 1.'}</p><PlayerForm player={p} db={db} format={format}/></section>}
        <div className="grid md:grid-cols-2 gap-x-14 gap-y-5">
          <section><H2>Amb ell al camp</H2><dl>{[
            ['Gols a favor', n(stats.goalsFor)], ['Gols en contra', n(stats.goalsAgainst)],
            !gk && camp > 0 && n(stats.topScorers) > 0 && ['Gols per 50 minuts', coma((n(stats.topScorers) / n(stats.totalMinutes)) * 3000)],
            !gk && camp > 0 && ['En contra cada 20 minuts', coma(n(stats.goalsAgainst) / (camp / 1200))],
            gk && porter > 0 && ['Aturades per 50 minuts', coma((n(stats.saves) / porter) * 3000)],
            !gk && porter > 0 && ['Minuts de porter', `${min(porter)}'`],
          ].filter(Boolean).map(([l, v]) => <div key={l} className="flex items-baseline justify-between min-h-[44px] py-2 border-t border-ratlla"><dt className="text-[15px]">{l}</dt><dd className="font-display font-bold text-[1.45rem] leading-none tabular-nums">{v}</dd></div>)}</dl></section>
          {tot && <section><H2>Tots els splits</H2><dl>{['gols', 'assistències', 'aturades'].filter(k => tot[k]).map(k => <div key={k} className="flex items-baseline justify-between min-h-[44px] py-2 border-t border-ratlla"><dt className="text-[15px] first-letter:uppercase">{k}</dt><dd className="font-display font-bold text-[1.45rem] leading-none text-gold tabular-nums">{tot[k]}</dd></div>)}</dl><p className="text-pols mt-3">Tot el que ha fet amb el Real Tiesada.</p></section>}
        </div>
        <Jornades p={p} db={db} format={format}/>
      </div>}
      {tab === 'nota' && <Nota ex={R.explica} rating={nota} rol={p.position}/>}
      {tab === 'gols' && <div className="grid md:grid-cols-2 gap-x-14 gap-y-5">{[['Gols', D.gols, 'assist', 'Assistència de'], ['Assistències', D.ass, 'scorer', 'Gol de']].filter(([, l]) => l.length).map(([t, l, k, txt]) => (
        <section key={t}><H2>{t}</H2><ul>{l.map((g, i) => <Moment key={i} m={g.match} time={g.time} titol={`${g.match.opponent}, J${jn(g.match)}`}>{g[k] && `${txt} ${db.roster.find(x => x.name === g[k])?.shirtName || g[k]}. `}{k === 'assist' && g.notes}</Moment>)}</ul></section>))}</div>}
      {tab === 'moments' && (D.moments.length ? <ul className="md:columns-2 md:gap-14">{D.moments.map((e, i) => <Moment key={i} m={e.match} time={e.time} url={e.videoUrl} foto={e.photo} titol={`${e.match.opponent}, J${jn(e.match)}`}>{e.text}</Moment>)}</ul>
        : <p className="text-sorra text-[15px] py-6">Encara no surt a cap crònica d'aquesta temporada.</p>)}
      {tab === 'amb' && <section><H2>Amb qui juga més</H2><ol className="md:columns-2 md:gap-14">{D.amb.map(([nom, s], i) => { const q = db.roster.find(x => x.name === nom); return (
        <li key={nom} className="break-inside-avoid"><button type="button" onClick={() => goTo(`/cara-a-cara/${encodeURIComponent(p.name)}/${encodeURIComponent(nom)}`)} className="w-full min-h-[46px] border-t border-ratlla flex items-center gap-3 text-left"><Cara p={q || { name: nom }} size={46}/><span className="flex-1 min-w-0"><b className="font-display text-[1.1rem]">{q?.shirtName || nom}</b><span className="block h-[5px] mt-1 rounded-full bg-ink-800 overflow-hidden"><span className="block h-full bg-gold rounded-full" style={{ width: `${(s / D.amb[0][1]) * 100}%` }}/></span></span><b className={`font-display text-[1.45rem] tabular-nums ${i ? '' : 'text-gold'}`}>{min(s)}'</b></button></li>); })}</ol></section>}
      </section>
    </article>
  );
}

function Moment({ m, time, titol, children, url, foto }) {
  const v = url || videoDe(m, time);
  return (
    <li className="break-inside-avoid border-t border-ratlla py-2 grid grid-cols-[3.5rem_minmax(0,1fr)_auto] gap-3 items-start">
      <span className="font-display font-bold text-xl leading-7 text-gold tabular-nums">{time}</span>
      <div className="min-w-0"><button type="button" onClick={() => goTo('/partit/' + encodeURIComponent(m.id))} className="font-semibold text-[15px] text-left hover:text-gold min-h-[28px]">{titol}</button><p className="text-sorra leading-snug">{children}</p>{foto && <img src={BASE + foto} alt="" loading="lazy" className="mt-2 rounded-lg max-h-52 w-full object-cover"/>}</div>
      {v && <a href={v} target="_blank" rel="noopener noreferrer" aria-label={`Veure el vídeo, minut ${time}`} className="w-11 h-11 -mt-2 flex items-center justify-center rounded-lg text-gold hover:bg-ink-800"><Play className="w-5 h-5" fill="currentColor"/></a>}
    </li>
  );
}

function Jornades({ p, db, format }) {
  const J = useMemo(() => jornades(db, p.name, format), [db, p.name, format]), max = Math.max(1, ...J.map(r => r.camp + r.gk));
  if (!J.some(r => r.camp + r.gk)) return null;
  const cols = [['Gols', 'gols'], ['Ass.', 'ass'], ['Xuts', 'xuts']].filter(([, k]) => J.some(r => r[k] > 0));
  const grid = { gridTemplateColumns: `2.75rem minmax(0,1fr) 2.75rem${' 2.5rem'.repeat(cols.length)}` };
  return (
    <section><H2>Jornada a jornada</H2>
      <div role="table" className="tabular-nums">
        <div role="row" style={grid} className="grid gap-2 text-sm text-pols pb-1">{['', 'Minuts', '', ...cols.map(c => c[0])].map((h, i) => <span key={i} role="columnheader" className={i > 1 ? 'text-right' : ''}>{h}</span>)}</div>
        {[...J].reverse().map(r => { const s = r.camp + r.gk; return (
          <button key={r.match.id} type="button" role="row" onClick={() => goTo('/partit/' + encodeURIComponent(r.match.id))} style={grid} className="w-full min-h-[44px] grid gap-2 items-center border-t border-ratlla text-left hover:bg-ink-850">
            <span className="text-sorra">J{jn(r.match)}</span>
            {s ? <span className="flex h-2 rounded-full overflow-hidden bg-ink-800"><i className="bg-gold" style={{ width: `${(r.camp / max) * 100}%` }}/><i className="bg-blau" style={{ width: `${(r.gk / max) * 100}%` }}/></span> : <span className="text-pols">{r.sense ? 'Minuts per apuntar' : 'No va jugar'}</span>}
            <span className="text-right">{s ? `${min(s)}'` : ''}</span>
            {cols.map(([, k]) => r[k]).map((v, i) => <b key={i} className={`text-right font-display text-[1.1rem] ${v ? '' : 'text-pols'}`}>{s ? v : ''}</b>)}</button>); })}
      </div>
      {J.some(r => r.gk) && J.some(r => r.camp) && <p className="text-pols mt-3 flex gap-4"><span className="flex items-center gap-2"><i className="w-3 h-3 rounded-sm bg-gold"/>Camp</span><span className="flex items-center gap-2"><i className="w-3 h-3 rounded-sm bg-blau"/>Porteria</span></p>}
    </section>
  );
}
