import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Image as Imatge, Play, X } from 'lucide-react';
import { calcMatchRating, calcMatchStats, parseTime } from '../utils.js';
import { useSeason } from '../SeasonContext.jsx';
import { PARAULA, coma, golejadorsDe, jn, marcador } from '../portada.js';
import { Boto, Escut, NOSALTRES, Pestanyes, Ratlles, Resultat, Tornar, equipPerNom } from './ui.jsx';
import Evolucio from './Evolucio.jsx';
import Cronica from './partit/Cronica.jsx';
import Jugadors from './partit/Jugadors.jsx';
import Minuts from './partit/Minuts.jsx';
import Compartir from './partit/Compartir.jsx';
import MvpVoting from './MvpVoting.jsx';

export default function MatchDetail({ match, onNavigate }) {
  const { db, format } = useSeason();
  const [tab, setTab] = useState('cronica'), [video, setVideo] = useState(null), [imatge, setImatge] = useState(false);
  const L = db.matches, i = L.findIndex(m => m.id === match.id), { r } = marcador(match), rival = equipPerNom(db.rivals, match.opponent) || { nom: match.opponent };
  const subs = match.substitutions || match.events?.substitutions || [];
  const st = useMemo(() => subs.length > 1 ? calcMatchStats(match, format) : null, [match, format]);
  // Els altres vídeos (el del rival) no van al minut del nostre: els salts sempre obren el primer
  const videos = [...(match.youtubeId ? [{ youtubeId: match.youtubeId, label: 'El nostre' }] : []), ...(match.vimeoId ? [{ vimeoId: match.vimeoId, label: 'Vídeo' }] : []), ...(match.altVideos || [])];
  const nostre = !!(match.youtubeId || match.vimeoId);
  const salta = (t) => setVideo({ i: 0, s: Math.max(0, parseTime(t) + (match.videoOffset || 0) - 1) });
  const gols = golejadorsDe(match).map(([n, k]) => (db.roster.find(p => p.name === n)?.shirtName || n) + (k > 1 ? ` (${k})` : ''));
  return (
    <article>
      <div className="flex items-center justify-between gap-2">
        <Tornar to="/">Stats</Tornar>
        <div className="flex items-center">
          <button type="button" disabled={i <= 0} onClick={() => onNavigate(L[i - 1])} aria-label="Partit anterior" className="w-11 h-11 flex items-center justify-center disabled:opacity-25"><ChevronLeft className="w-5 h-5"/></button>
          <label className="relative flex items-center"><span className="sr-only">Quin partit</span><select value={match.id} onChange={e => onNavigate(L.find(m => m.id === e.target.value))} className="appearance-none bg-transparent min-h-[44px] max-w-[42vw] sm:max-w-none truncate pl-1 pr-6 font-semibold text-[16px]">{[...L].reverse().map(m => <option key={m.id} value={m.id} className="bg-ink-850">J{jn(m)}, {m.opponent}</option>)}</select><ChevronDown className="absolute right-0.5 w-4 h-4 text-pols pointer-events-none"/></label>
          <button type="button" disabled={i >= L.length - 1} onClick={() => onNavigate(L[i + 1])} aria-label="Partit següent" className="w-11 h-11 -mr-2 flex items-center justify-center disabled:opacity-25"><ChevronRight className="w-5 h-5"/></button>
        </div>
      </div>

      <header className="fosc franja rounded-2xl px-4 md:px-10 py-3.5 md:py-8">
        <div className="relative">
          <div className="flex items-center gap-3 md:gap-6"><Escut equip={rival} size={60} className="md:!w-24 md:!h-24"/>
          <div className="flex-1 min-w-0"><p className="text-[14px] md:text-lg text-white/85">{PARAULA[r]}, {match.jornada.replace('Jornada ', 'J')}, {match.date.toLowerCase().replace(/ \d{4}$/, '')}</p>
          <h1 className="font-display font-extrabold text-[1.6rem] md:text-6xl leading-[0.95] text-balance">{match.opponent}</h1></div>
          <Resultat m={match} className="!font-black text-[3rem] md:text-9xl leading-none"/></div>
          {gols.length > 0 && <p className="mt-2 text-[15px]">{gols.join(', ')}</p>}
        </div>
      </header>

      <Evolucio match={match} minuts={format.totalMinutes} alt={64} className="targeta mt-2.5"/>
      <Nota match={match}/>
      <div className="flex flex-wrap gap-2.5 mt-2.5">
        {videos.length > 0 && !video && <Boto className="flex-1 sm:flex-none" onClick={() => setVideo({ i: 0, s: 0 })}><Play className="w-[18px] h-[18px]" fill="currentColor"/>Vídeo</Boto>}
        <Boto tone="quiet" className="flex-1 sm:flex-none" onClick={() => setImatge(true)}><Imatge className="w-[18px] h-[18px]"/>Imatge</Boto>
      </div>

      {video && <Video v={videos[video.i]} s={video.s} videos={videos} i={video.i} tria={j => setVideo({ i: j, s: 0 })} tanca={() => setVideo(null)} titol={`Real Tiesada contra ${match.opponent}`}/>}

      <section className="targeta mt-2.5"><Pestanyes label="Què vols veure" value={tab} onChange={setTab} items={[['cronica', 'Crònica'], ['jugadors', 'Jugadors'], ['minuts', 'Minuts']]} className="mb-3"/>
      {tab === 'cronica' && <Cronica match={match} db={db} onJump={nostre ? salta : null}/>}
      {tab === 'jugadors' && <Jugadors match={match} db={db} onJump={nostre ? salta : null} totals={st?.totals}/>}
      {tab === 'minuts' && (st ? <Minuts match={match} db={db} st={st}/> : <p className="text-sorra text-[15px]">Els canvis d'aquest partit encara no estan apuntats, i sense canvis no hi ha minuts.</p>)}</section>

      <div className="targeta !py-0 mt-2.5"><MvpVoting match={match}/></div>
      {imatge && <Compartir match={match} db={db} rival={rival} minuts={format.totalMinutes} onClose={() => setImatge(false)}/>}
    </article>
  );
}

// Queda enganxat a dalt mentre es llegeix la crònica
function Video({ v, s, videos, i, tria, tanca, titol }) {
  const src = v.youtubeId ? `https://www.youtube.com/embed/${v.youtubeId}?rel=0&playsinline=1&start=${s}&autoplay=1` : `https://player.vimeo.com/video/${v.vimeoId}?badge=0&autopause=0&autoplay=1#t=${s}s`;
  return (
    <div id="match-video" className="sticky top-[56px] md:top-[64px] z-30 -mx-4 md:mx-0 mt-6 bg-ink-900 md:max-w-3xl">
      <div className="aspect-video bg-black"><iframe key={src} src={src} title={titol} className="w-full h-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen/></div>
      <div className="flex items-center px-4 md:px-0 border-b border-ratlla">{videos.length > 1 && videos.map((x, j) => <button key={j} type="button" aria-pressed={i === j} onClick={() => tria(j)} className={`min-h-[44px] pr-4 font-semibold ${i === j ? 'text-gold' : 'text-pols'}`}>{x.label}</button>)}
        <button type="button" onClick={tanca} className="ml-auto min-h-[44px] inline-flex items-center gap-1.5 text-sorra"><X className="w-4 h-4"/>Tancar el vídeo</button></div>
    </div>
  );
}

function Nota({ match }) {
  const r = useMemo(() => calcMatchRating(match), [match]);
  return (
    <details className="targeta !py-0 group mt-2.5">
      <summary className="min-h-[48px] flex items-center gap-4 cursor-pointer list-none"><b className="font-display font-black text-[2rem] leading-none tabular-nums">{coma(r.nota)}</b><span className="flex-1 leading-tight"><b>{r.label}</b><span className="block text-sorra">Nota del partit sobre 10</span></span><ChevronDown className="w-5 h-5 text-pols transition-transform group-open:rotate-180"/></summary>
      <div className="pb-5 max-w-xl">
        {r.parts.map(p => <div key={p.key} className={`py-2 ${p.on ? '' : 'opacity-50'}`}><div className="flex justify-between"><span className="font-semibold">{p.label}</span><span className="tabular-nums text-sorra">{p.on ? `${coma(p.value)} de ${p.max}` : 'sense dades'}</span></div>
          <div className="h-[5px] mt-1.5 rounded-full bg-ink-800 overflow-hidden"><div className="h-full bg-crema rounded-full" style={{ width: `${p.on ? (p.value / p.max) * 100 : 0}%` }}/></div>{p.on && p.hint && <p className="text-pols mt-1">{p.hint}</p>}</div>)}
        <p className="text-pols mt-2">Les aturades són ocasions clares del rival: com més xuts seus a porta, pitjor hem defensat. Al porter se li valora el percentatge que atura.{r.partial && ' El que no es va apuntar no compta.'}</p>
      </div>
    </details>
  );
}
