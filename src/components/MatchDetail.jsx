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
          <label className="relative flex items-center"><span className="sr-only">Quin partit</span><select value={match.id} onChange={e => onNavigate(L.find(m => m.id === e.target.value))} className="appearance-none bg-transparent min-h-[44px] pl-1 pr-6 font-semibold text-[16px]">{[...L].reverse().map(m => <option key={m.id} value={m.id} className="bg-ink-850">J{jn(m)}, {m.opponent}</option>)}</select><ChevronDown className="absolute right-0.5 w-4 h-4 text-pols pointer-events-none"/></label>
          <button type="button" disabled={i >= L.length - 1} onClick={() => onNavigate(L[i + 1])} aria-label="Partit següent" className="w-11 h-11 -mr-2 flex items-center justify-center disabled:opacity-25"><ChevronRight className="w-5 h-5"/></button>
        </div>
      </div>

      <header className="relative isolate overflow-hidden -mx-4 md:mx-0 mt-2 md:rounded-2xl bg-ink-950 px-4 md:px-12 pt-7 pb-6 md:py-10">
        <Ratlles className="absolute inset-x-0 bottom-0 h-[80%] md:[--w:44px]"/><div className="absolute inset-0 bg-ink-950/55"/>
        <div className="relative">
          <div className="flex items-center gap-4"><Escut equip={NOSALTRES} size={64}/><Escut equip={rival} size={64}/><p className="ml-auto text-right text-sorra leading-snug">{match.jornada}<br/>{match.date}</p></div>
          <p className="mt-6 text-lg">{PARAULA[r]} contra</p>
          <h1 className="font-display font-extrabold text-5xl md:text-6xl leading-[0.9] text-balance">{match.opponent}</h1>
          <Resultat m={match} className="block !font-black text-[clamp(7rem,39vw,15rem)] leading-[0.8] mt-4 -ml-1"/>
          {gols.length > 0 && <p className="mt-5 text-[17px]">{gols.join(', ')}</p>}
        </div>
      </header>

      <Evolucio match={match} minuts={format.totalMinutes} alt={110} className="mt-7"/>
      <Nota match={match}/>
      <div className="flex flex-wrap gap-3 mt-6">
        {videos.length > 0 && !video && <Boto className="flex-1 sm:flex-none" onClick={() => setVideo({ i: 0, s: 0 })}><Play className="w-[18px] h-[18px]" fill="currentColor"/>Vídeo</Boto>}
        <Boto tone="quiet" className="flex-1 sm:flex-none" onClick={() => setImatge(true)}><Imatge className="w-[18px] h-[18px]"/>Imatge</Boto>
      </div>

      {video && <Video v={videos[video.i]} s={video.s} videos={videos} i={video.i} tria={j => setVideo({ i: j, s: 0 })} tanca={() => setVideo(null)} titol={`Real Tiesada contra ${match.opponent}`}/>}

      <Pestanyes label="Què vols veure" value={tab} onChange={setTab} items={[['cronica', 'Crònica'], ['jugadors', 'Jugadors'], ['minuts', 'Minuts']]} className="mt-8 mb-6"/>
      {tab === 'cronica' && <Cronica match={match} db={db} onJump={nostre ? salta : null}/>}
      {tab === 'jugadors' && <Jugadors match={match} db={db} onJump={nostre ? salta : null} totals={st?.totals}/>}
      {tab === 'minuts' && (st ? <Minuts match={match} db={db} st={st}/> : <p className="text-sorra text-lg">Els canvis d'aquest partit encara no estan apuntats, i sense canvis no hi ha minuts.</p>)}

      <div className="mt-14"><MvpVoting match={match}/></div>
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
    <details className="group mt-6 border-y border-ratlla">
      <summary className="min-h-[68px] flex items-center gap-4 cursor-pointer list-none"><b className="font-display font-black text-5xl leading-none tabular-nums">{coma(r.nota)}</b><span className="flex-1 leading-tight"><b>{r.label}</b><span className="block text-sorra">Nota del partit sobre 10</span></span><ChevronDown className="w-5 h-5 text-pols transition-transform group-open:rotate-180"/></summary>
      <div className="pb-5 max-w-xl">
        {r.parts.map(p => <div key={p.key} className={`py-2 ${p.on ? '' : 'opacity-50'}`}><div className="flex justify-between"><span className="font-semibold">{p.label}</span><span className="tabular-nums text-sorra">{p.on ? `${coma(p.value)} de ${p.max}` : 'sense dades'}</span></div>
          <div className="h-[5px] mt-1.5 rounded-full bg-ink-800 overflow-hidden"><div className="h-full bg-crema rounded-full" style={{ width: `${p.on ? (p.value / p.max) * 100 : 0}%` }}/></div>{p.on && p.hint && <p className="text-pols mt-1">{p.hint}</p>}</div>)}
        <p className="text-pols mt-2">Les aturades són ocasions clares del rival: com més xuts seus a porta, pitjor hem defensat. Al porter se li valora el percentatge que atura.{r.partial && ' El que no es va apuntar no compta.'}</p>
      </div>
    </details>
  );
}
