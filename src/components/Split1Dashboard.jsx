import React, { useMemo, useState } from 'react';
import { ChevronRight, Crown, Play } from 'lucide-react';
import { DATABASE_S1 } from '../data_s1.js';
import { marcador } from '../portada.js';
import { Capcalera, Cara, Foto, H2, Pestanyes, Resultat } from './ui.jsx';

const { roster, matches } = DATABASE_S1;
const jug = n => roster.find(p => p.name === n) || { name: n };
const dorsal = n => jug(n).shirtName || n;
const gols = (m, type) => (m.goals || []).filter(g => g.type === type);
const score = s => (s.gols || 0) * 3 + (s.assists || 0) * 2 + (s.parades || 0) + (s.jugadesBones || 0) - (s.cagades || 0);
const REGLES = 'Gol 3 punts, assistència 2, parada 1, jugada bona 1. Cada cagada en resta 1.';
const DETALL = [['gols', 'gol', 'gols'], ['assists', 'assistència', 'assistències'], ['parades', 'parada', 'parades'], ['jugadesBones', 'jugada bona', 'jugades bones'], ['cagades', 'cagada', 'cagades']];
const detall = s => DETALL.filter(([k]) => s[k] > 0).map(([k, u, p]) => `${s[k]} ${s[k] === 1 ? u : p}`).join(', ');

function calcTotals() {
  const nou = () => ({ gols: 0, assists: 0, jugadesBones: 0, cagades: 0, golsEncaixats: 0, parades: 0, pts: 0, partits: 0, mvpWins: 0 });
  const t = Object.fromEntries(roster.map(p => [p.name, nou()]));
  matches.forEach(m => {
    Object.entries(m.playerStats || {}).forEach(([name, s]) => {
      const x = t[name] = t[name] || nou();
      ['gols', 'assists', 'jugadesBones', 'cagades', 'golsEncaixats', 'parades', 'pts'].forEach(k => { x[k] += s[k] || 0; });
      if ((s.pts || 0) !== 0 || s.jugadesBones > 0 || s.gols > 0) x.partits++;
    });
    if (m.mvpWinner) (t[m.mvpWinner] = t[m.mvpWinner] || nou()).mvpWins++;
  });
  return t;
}

const Mvps = ({ n }) => n > 0 && <span className="inline-flex items-center gap-1 text-gold text-sm"><Crown className="w-4 h-4" aria-hidden/>{n === 1 ? 'MVP' : `${n} MVP`}</span>;

const Fila = ({ i, name, sub, valor, mvp }) => (
  <li className="break-inside-avoid grid grid-cols-[1.75rem_auto_minmax(0,1fr)_auto] items-center gap-3 min-h-[46px] py-2 border-t border-ratlla">
    <span className={`font-display font-bold text-xl tabular-nums ${i === 0 ? 'text-gold' : 'text-pols'}`}>{i + 1}</span>
    <Cara p={jug(name)} size={44}/>
    <span className="min-w-0 leading-tight"><span className="flex flex-wrap items-center gap-x-3 font-display font-bold text-xl">{dorsal(name)}<Mvps n={mvp}/></span>{sub && <span className="block text-sm text-pols">{sub}</span>}</span>
    <b className={`font-display text-[1.45rem] tabular-nums ${valor < 0 ? 'text-garnet-clar' : i === 0 ? 'text-gold' : ''}`}>{String(valor).replace('.', ',')}</b>
  </li>
);

const Rang = ({ titol, rows, k, color }) => {
  const max = Math.max(...rows.map(([, s]) => s[k]), 1);
  return (
    <section className="targeta">
      <H2>{titol}</H2>
      <ul>{rows.map(([name, s]) => (
        <li key={name} className="grid grid-cols-[auto_6.5rem_minmax(0,1fr)_2rem] items-center gap-3 min-h-[44px]">
          <Cara p={jug(name)} size={32}/><span className="font-semibold truncate">{dorsal(name)}</span>
          <span className="h-2.5 bg-ink-800 rounded-sm"><span className={`block h-full rounded-sm ${color}`} style={{ width: `${s[k] / max * 100}%` }}/></span>
          <b className="font-display text-xl text-right tabular-nums">{s[k]}</b>
        </li>))}</ul>
    </section>
  );
};

const Veure = ({ href, que }) => <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Veure ${que} a YouTube`} className="w-11 h-11 shrink-0 rounded-lg bg-ink-800 hover:bg-ink-700 flex items-center justify-center"><Play className="w-4 h-4" aria-hidden/></a>;

function Partit({ m, onBack }) {
  const [tab, setTab] = useState('stats');
  const sorted = Object.entries(m.playerStats || {}).sort((a, b) => score(b[1]) - score(a[1]));
  const favor = gols(m, 'favor'), contra = gols(m, 'contra'), moments = m.highlights || [];
  const start = m.youtubeUrl?.includes('&t=') ? `?start=${m.youtubeUrl.split('&t=')[1].replace('s', '')}` : '';
  const salt = time => { const [a, b] = (time || '0:0').split(':').map(Number); return `https://www.youtube.com/watch?v=${m.youtubeId}&t=${Math.max(0, a * 60 + (b || 0) - 1)}s`; };
  return (
    <div className="animate-fade-in">
      <button type="button" onClick={onBack} className="min-h-[44px] pr-3 text-sorra hover:text-crema font-semibold">Tots els partits</button>
      <header className="flex items-end justify-between gap-4 mt-2 mb-3">
        <div className="min-w-0"><h1 className="font-display font-extrabold text-[2rem] md:text-6xl leading-[0.9]">{m.opponent}</h1>
          <p className="text-sorra mt-2">{m.jornada}, {m.date}</p>
          {m.mvpWinner && <p className="mt-1 flex items-center gap-1.5 text-gold font-semibold"><Crown className="w-4 h-4" aria-hidden/>MVP: {dorsal(m.mvpWinner)}</p>}</div>
        <Resultat m={m} className="text-5xl md:text-8xl leading-[0.8] font-black"/>
      </header>
      <div className={m.youtubeUrl ? 'grid lg:grid-cols-2 gap-8 lg:gap-14 items-start' : ''}>
        {m.youtubeUrl && <div className="lg:sticky lg:top-20 lg:order-2">
          <iframe src={`https://www.youtube.com/embed/${m.youtubeId}${start}`} className="w-full aspect-video rounded-lg bg-black" allowFullScreen title={`${m.jornada} contra ${m.opponent}`}/>
          {m.youtubeId && <a href={`https://www.youtube.com/watch?v=${m.youtubeId}`} target="_blank" rel="noopener noreferrer" className="min-h-[44px] inline-flex items-center text-gold font-semibold">Obrir a YouTube</a>}</div>}
        <div className="min-w-0">
          <Pestanyes label="Apartat del partit" value={tab} onChange={setTab} items={[['stats', 'Jugadors'], ['goals', 'Gols'], ['highlights', 'Moments']]} className="mb-3"/>
          {tab === 'stats' && <div className="targeta">
            <ol>{sorted.map(([n, s], i) => <Fila key={n} i={i} name={n} sub={detall(s)} valor={score(s)} mvp={n === m.mvpWinner ? 1 : 0}/>)}</ol>
            <p className="text-sm text-pols mt-4">{REGLES}</p></div>}
          {tab === 'goals' && <div className="targeta space-y-5">
            {[['A favor', favor], ['En contra', contra]].map(([t, gs]) => <section key={t}><H2>{t} ({gs.length})</H2>
              <ul>{gs.map((g, i) => (
                <li key={i} className="flex items-center gap-4 min-h-[46px] py-2 border-t border-ratlla">
                  <span className="w-12 shrink-0 text-pols tabular-nums">{g.time}</span>
                  <span className="flex-1 min-w-0"><span className="block font-semibold">{t === 'A favor' ? dorsal(g.scorer) : g.goalkeeper ? `Porter: ${dorsal(g.goalkeeper)}` : 'Gol en contra'}</span>
                    {g.assist && <span className="block text-sm text-sorra">Passada de {dorsal(g.assist)}</span>}{g.details && <span className="block text-sm text-pols">{g.details}</span>}</span>
                  {t === 'A favor' && m.youtubeId && <Veure href={salt(g.time)} que="el gol"/>}
                </li>))}</ul></section>)}</div>}
          {tab === 'highlights' && (moments.length ? <ul className="targeta">{moments.map((h, i) => (
            <li key={i} className="flex items-center gap-4 min-h-[46px] py-2 border-t border-ratlla"><span className="w-12 shrink-0 text-pols tabular-nums">{h.time}</span>
              <span className="flex-1 min-w-0"><span className="block font-semibold">{h.details}</span>{h.player && <span className="block text-sm text-sorra">{dorsal(h.player)}</span>}</span>
              {h.videoUrl && <Veure href={h.videoUrl} que="el moment"/>}</li>))}</ul> : <p className="text-sorra">No es va apuntar cap moment.</p>)}
        </div>
      </div>
    </div>
  );
}

export default function Split1Dashboard() {
  const [tab, setTab] = useState('resum'), [sel, setSel] = useState(null);
  const totals = useMemo(calcTotals, []);
  if (sel) return <Partit m={sel} onBack={() => setSel(null)}/>;
  const obre = m => { setSel(m); window.scrollTo(0, 0); };
  const ranking = Object.entries(totals).filter(([, s]) => s.pts > 0 || s.partits > 0).sort((a, b) => b[1].pts - a[1].pts);
  const per = (k, tots) => ranking.filter(([, s]) => tots || s[k] > 0).sort((a, b) => b[1][k] - a[1][k]);
  const suma = k => matches.reduce((a, m) => a + marcador(m)[k], 0);
  return (
    <div className="animate-fade-in">
      <Capcalera sub="Futbol sala, tardor de 2025">Split 1</Capcalera>
      <div className="flex gap-5 mb-4">{[[matches.length, 'partits', ''], [suma('gf'), 'gols a favor', 'text-verd'], [suma('ga'), 'en contra', 'text-garnet-clar']].map(([v, l, c]) =>
        <div key={l}><b className={`font-display font-black text-4xl leading-none tabular-nums ${c}`}>{v}</b><span className="block text-sorra">{l}</span></div>)}</div>
      <Pestanyes label="Apartat del Split 1" value={tab} onChange={setTab} items={[['resum', 'Resum'], ['mvp', 'MVP'], ['partits', 'Partits'], ['plantilla', 'Plantilla']]} className="mb-4"/>
      {tab === 'resum' && <div className="grid lg:grid-cols-2 gap-2.5 md:gap-4">
        <Rang titol="Golejadors" rows={per('gols')} k="gols" color="bg-gold"/>
        <Rang titol="Jugades bones" rows={per('jugadesBones', true).slice(0, 8)} k="jugadesBones" color="bg-crema"/>
        <Rang titol="Parades" rows={per('parades')} k="parades" color="bg-blau"/>
        <Rang titol="Cagades" rows={per('cagades')} k="cagades" color="bg-garnet"/></div>}
      {tab === 'mvp' && <div className="targeta"><ol className="lg:columns-2 lg:gap-14">{ranking.map(([n, s], i) => <Fila key={n} i={i} name={n} valor={s.pts} mvp={s.mvpWins} sub={`${s.partits} ${s.partits === 1 ? 'partit' : 'partits'}${s.gols + s.assists + s.parades ? `, ${detall({ gols: s.gols, assists: s.assists, parades: s.parades })}` : ''}`}/>)}</ol>
        <p className="text-sm text-pols mt-4">{REGLES}</p></div>}
      {tab === 'partits' && <ul className="targeta lg:columns-2 lg:gap-14">{matches.map(m => (
        <li key={m.id} className="break-inside-avoid border-t border-ratlla"><button type="button" onClick={() => obre(m)} className="w-full min-h-[76px] py-2 grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3 text-left hover:bg-ink-800">
          <Resultat m={m} className="text-[1.7rem]"/>
          <span className="min-w-0"><span className="block font-semibold">{m.opponent}</span><span className="block text-sm text-pols">{[m.jornada, m.date].filter(Boolean).join(', ')}</span>
            <span className="block text-sm text-sorra">{[m.mvpWinner && `MVP ${dorsal(m.mvpWinner)}`, m.highlights?.length && `${m.highlights.length} ${m.highlights.length === 1 ? 'moment' : 'moments'}`, m.youtubeId && 'amb vídeo'].filter(Boolean).join(', ')}</span></span>
          <ChevronRight className="w-5 h-5 text-pols" aria-hidden/></button></li>))}</ul>}
      {tab === 'plantilla' && <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-4 gap-y-8">{roster.map(p => { const s = totals[p.name]; return (
        <li key={p.name}><div className="bg-black rounded-lg overflow-hidden"><Foto p={p} className="w-full aspect-[4/5]"/></div>
          <p className="font-display font-bold text-xl leading-none mt-3">{p.shirtName}</p><p className="text-sm text-pols mt-1">{p.position}{s.partits > 0 && `, ${String(s.pts).replace('.', ',')} punts`}</p><Mvps n={s.mvpWins}/></li>); })}</ul>}
    </div>
  );
}
