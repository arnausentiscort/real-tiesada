import React, { useMemo, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Clock, Star, XCircle, AlertCircle } from 'lucide-react';
import { parseTime, formatTime, pausedSecs, cutBonus, calcMatchStats, calcMatchRating } from '../utils.js';
import { useSeason } from '../SeasonContext.jsx';
import { MOBIL } from '../mobil.js';
import Jugades from './mobil/Jugades.jsx';
import { Res, curt, Tria } from './mobil/peces.jsx';
import { Escut, equipPerNom } from './Rivals.jsx';
import { DEFENSE_TYPES, defenseType } from '../defensa.js';

const BASE = import.meta.env.BASE_URL;

// ── Marcador animat ───────────────────────────────────────────────
function AnimatedScore({ home, away, resultColor }) {
  const [displayHome, setDisplayHome] = useState(0);
  const [displayAway, setDisplayAway] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setDisplayHome(0);
    setDisplayAway(0);
    setDone(false);
    if (home === 0 && away === 0) { setDone(true); return; }
    let h = 0, a = 0;
    const interval = setInterval(() => {
      if (h < home && (h <= a || a >= away)) h++;
      else if (a < away) a++;
      else { h = home; a = away; }
      setDisplayHome(h);
      setDisplayAway(a);
      if (h >= home && a >= away) { clearInterval(interval); setDone(true); }
    }, Math.min(350, 1800 / (home + away)));
    return () => clearInterval(interval);
  }, [home, away]);

  return (
    <div className={`relative text-4xl md:text-5xl font-black font-mono bg-[#121212] px-5 py-3 rounded-xl border border-white/5 ${resultColor}`}
      style={{minWidth:140, textAlign:'center'}}>
      {displayHome}
      <span className="mx-2 opacity-40">-</span>
      {displayAway}
      {!done && <div className="absolute -top-1.5 -right-1.5 w-3 h-3 rounded-full bg-[#E5C07B] animate-pulse"/>}
    </div>
  );
}

// ── Nom de dorsal ─────────────────────────────────────────────────
function shirtName(db, fullName) {
  if (!fullName) return '—';
  const p = db.roster.find(r => r.name === fullName);
  return p?.shirtName || fullName.split(' ')[0].toUpperCase();
}

// ── Emoji automàtic ───────────────────────────────────────────────
function pickEmoji(text) {
  const t = text.toLowerCase();
  if (t.includes('atura') || t.includes('parad') || t.includes('para ') || t.includes('vola') || t.includes('santo') || t.includes('paradon') || t.includes('miracle')) return '🧤';
  if (t.includes('tombarella') || t.includes('cau a terra') || t.includes('bacall') || t.includes('reixa') || t.includes('pedra')) return '🎬';
  if (t.includes('regal') || t.includes('embolic') || t.includes('perd') || t.includes('destrossa') || t.includes('botiga') || t.includes('prohibit')) return '💥';
  if (t.includes('paret') || t.includes('connexió') || t.includes('tiqui') || t.includes('combinaci') || t.includes('filtrat') || t.includes('entre línies')) return '🔗';
  if (t.includes('canvi') || t.includes('tàctic') || t.includes('enrere') || t.includes('conserva')) return '🔄';
  if (t.includes('falta') || t.includes('lliure')) return '🛡️';
  if (t.includes('passad') || t.includes('assist') || t.includes('espai')) return '🎯';
  if (t.includes('recuper')) return '💪';
  if (t.includes('xut') || t.includes('tir') || t.includes('dispara')) return '⚡';
  return '▶️';
}

// ── Construeix crònica ────────────────────────────────────────────
function buildCronica(match) {
  const items = [];
  const makeUrl = (timeStr) => {
    // videoOffset: segon del vídeo on comença el partit (0 si comença amb el vídeo)
    const s = Math.max(0, parseTime(timeStr) + (match.videoOffset || 0) - 1);
    if (match.youtubeId) return `https://www.youtube.com/watch?v=${match.youtubeId}&t=${s}s`;
    if (match.vimeoId)   return `https://vimeo.com/${match.vimeoId}#t=${s}s`;
    return null;
  };
  (match.goals || match.events?.goals || []).forEach(g => {
    items.push({ time: g.time, kind: g.type === 'favor' ? 'goal_favor' : 'goal_contra',
      scorer: g.scorer, assist: g.assist, notes: g.notes, jumpUrl: makeUrl(g.time),
      localVideoUrl: g.localVideoUrl || null });
  });
  (match.retransmissio || match.events?.retransmissio || []).forEach(r => {
    items.push({ time: r.time, kind: 'moment', text: r.text, players: r.players,
      emoji: pickEmoji(r.text), photo: r.photo, photoHover: r.photoHover, jumpUrl: makeUrl(r.time) });
  });
  (match.pauses || []).forEach(p => {
    items.push({ time: p.from, kind: 'pause', secs: Math.max(0, parseTime(p.to) - parseTime(p.from)), jumpUrl: makeUrl(p.from) });
  });
  items.sort((a, b) => parseTime(a.time) - parseTime(b.time));
  let home = 0, away = 0;
  items.forEach(item => {
    if (item.kind === 'goal_favor')  { home++; item.score = `${home}-${away}`; }
    if (item.kind === 'goal_contra') { away++; item.score = `${home}-${away}`; }
  });
  return items;
}

// ── Aturada del joc (temps no jugat) ──────────────────────────────
function PauseRow({ item, onJump }) {
  return (
    <button type="button" onClick={() => onJump(item.time)}
      className="w-full flex items-center gap-2 px-3 py-1 text-[11px] text-gray-500 hover:text-gray-300 transition-colors">
      <span className="font-mono text-gray-600">{item.time}</span>
      <span className="flex-1 border-t border-dashed border-white/10"/>
      <span>⏸ Joc aturat · {formatTime(item.secs)}</span>
      <span className="flex-1 border-t border-dashed border-white/10"/>
    </button>
  );
}

// ── Targeta gran de gol ───────────────────────────────────────────
function GoalCard({ item, onJump, db }) {
  const [showLocalVideo, setShowLocalVideo] = useState(false);
  const [showCel, setShowCel] = useState(false);
  const isFavor = item.kind === 'goal_favor';
  const accent  = isFavor ? '#27AE60' : '#C0392B';
  const bg      = isFavor ? 'rgba(39,174,96,0.08)' : 'rgba(192,57,43,0.08)';
  const border  = isFavor ? 'rgba(39,174,96,0.3)'  : 'rgba(192,57,43,0.3)';

  const scorer    = isFavor ? db.roster.find(r => r.name === item.scorer) : null;
  const celPhoto  = scorer?.photoCel;
  const normPhoto = scorer?.photo;
  const hasBoth   = !!(celPhoto && normPhoto);
  const hasAny    = !!(celPhoto || normPhoto);

  // Loop entre foto normal i celebració cada 2.5 s
  useEffect(() => {
    if (!hasBoth) return;
    const t = setInterval(() => setShowCel(v => !v), 2500);
    return () => clearInterval(t);
  }, [hasBoth]);

  const activeSrc = hasBoth ? (showCel ? celPhoto : normPhoto) : (celPhoto || normPhoto);

  return (
    <div className="relative rounded-2xl overflow-hidden border" style={{background:bg, borderColor:border}}>
      <div className="absolute left-0 top-0 bottom-0 w-1.5 rounded-l-2xl" style={{background:accent}}/>

      {/* Layout: contingut esquerra + foto dreta (columnes separades, sense superposició) */}
      <div className="flex">

        {/* Contingut — ocupa tot l'espai llevat de la foto */}
        <div className="flex-1 min-w-0 pl-5 pr-4 py-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-mono text-xs bg-black/30 px-2 py-1 rounded-lg border border-white/10 text-gray-300">{item.time}</span>
              <span className="font-black font-mono text-2xl" style={{color:accent}}>{item.score}</span>
              <span className="text-sm font-bold uppercase tracking-wider" style={{color:accent}}>
                {isFavor ? '⚽ GOL' : '❌ EN CONTRA'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {item.localVideoUrl && (
                <button onClick={() => setShowLocalVideo(p=>!p)}
                  className="flex items-center gap-1.5 px-4 min-h-[44px] rounded-xl text-sm font-bold border transition-all
                    bg-[#E5C07B]/15 border-[#E5C07B]/30 text-[#E5C07B] hover:bg-[#E5C07B]/25">
                  {showLocalVideo ? '▼ Tancar' : '▶ Clip'}
                </button>
              )}
              {item.jumpUrl && (
                <button onClick={() => onJump(item.time)} aria-label="Veure la jugada"
                  className="flex items-center gap-1.5 px-4 min-h-[44px] rounded-xl text-sm font-bold border transition-all
                    bg-red-600/15 border-red-500/30 text-red-400 hover:bg-red-600 hover:text-white">
                  ▶ Veure
                </button>
              )}
            </div>
          </div>
          {isFavor && (
            <div className="mt-2 flex items-center gap-2 flex-wrap">
              <span className="text-white font-black text-xl">{shirtName(db, item.scorer)}</span>
              {item.assist && <span className="text-gray-400 text-sm">· assistència de <span className="text-gray-200">{shirtName(db, item.assist)}</span></span>}
            </div>
          )}
          {item.notes && <p className="mt-1.5 text-sm text-gray-400 italic">{item.notes}</p>}
          {showLocalVideo && item.localVideoUrl && (
            <div className="mt-3">
              <video src={`${BASE}${item.localVideoUrl}`} controls className="w-full rounded-xl border border-white/10"/>
            </div>
          )}
        </div>{/* fi contingut */}

        {/* Franja foto dreta — completament separada del contingut */}
        {hasAny && isFavor && (
          <div className="relative shrink-0 overflow-hidden rounded-r-2xl" style={{width: 72}}>
            <img
              key={activeSrc}
              src={`${BASE}${activeSrc}`}
              alt=""
              className="absolute inset-0 w-full h-full object-cover object-top"
              style={{animation: 'fadeIn 0.7s ease', mixBlendMode: 'lighten'}}/>
            {/* Gradient esquerra per fusionar amb el fons */}
            <div className="absolute inset-0"
              style={{background: `linear-gradient(to right, ${bg} 0%, transparent 50%)`}}/>
            {/* Indicador si hi ha loop */}
            {hasBoth && (
              <div className="absolute bottom-1.5 left-0 right-0 flex justify-center gap-0.5">
                <div className="w-1 h-1 rounded-full transition-all" style={{background: !showCel ? 'white' : 'rgba(255,255,255,0.3)'}}/>
                <div className="w-1 h-1 rounded-full transition-all" style={{background: showCel ? 'white' : 'rgba(255,255,255,0.3)'}}/>
              </div>
            )}
          </div>
        )}

      </div>{/* fi flex */}
    </div>
  );
}

// ── Targeta moment ────────────────────────────────────────────────
function MomentCard({ item, onJump, db }) {
  const [hovered, setHovered] = useState(false);
  const hasPhoto = !!item.photo;
  return (
    <div className="group rounded-xl border border-white/6 bg-[#1c1c1c] hover:border-white/15 hover:bg-[#222] transition-all overflow-hidden">
      {hasPhoto && (
        <div className="relative overflow-hidden cursor-pointer" style={{aspectRatio:'16/9'}}
          onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
          <img src={`${BASE}${hovered && item.photoHover ? item.photoHover : item.photo}`}
            alt={item.text} className="w-full h-full object-cover transition-all duration-400"/>
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"/>
          {item.photoHover && (
            <div className={`absolute top-3 right-3 text-[11px] px-2 py-0.5 rounded-full border font-bold transition-all
              ${hovered ? 'bg-[#E5C07B]/20 border-[#E5C07B]/40 text-[#E5C07B]' : 'bg-black/50 border-white/20 text-white/50'}`}>
              {hovered ? '▶ acció' : '🎬'}
            </div>
          )}
          {item.jumpUrl && (
            <button onClick={() => onJump(item.time)} aria-label="Veure la jugada"
              className="absolute bottom-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold
                bg-red-600/80 hover:bg-red-600 text-white transition-all">
              ▶ Vídeo
            </button>
          )}
          <span className="absolute bottom-3 left-3 font-mono text-[11px] bg-black/60 px-2 py-0.5 rounded text-gray-300">{item.time}</span>
        </div>
      )}
      <div className="flex items-start gap-3 px-4 py-3">
        <span className="text-xl leading-none shrink-0 mt-0.5">{item.emoji}</span>
        <div className="flex-1 min-w-0">
          {!hasPhoto && <span className="font-mono text-[11px] text-gray-600 mr-2">{item.time}</span>}
          {item.emoji === '🧤' && (
            <span className="mr-2 text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-300">Ocasió seva</span>
          )}
          <span className="text-sm text-gray-200 leading-relaxed">{item.text}</span>
          {item.players?.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {item.players.map(p => {
                const pl = db.roster.find(r => r.name === p);
                return (
                  <span key={p} className="flex items-center gap-1 text-[11px] bg-black/30 border border-white/8 rounded-full px-2 py-0.5 text-gray-400">
                    {pl?.photo && <img src={`${BASE}${pl.photo}`} alt={p} className="w-3 h-3 rounded-full object-cover object-top"/>}
                    {shirtName(db, p)}
                  </span>
                );
              })}
            </div>
          )}
        </div>
        {!hasPhoto && item.jumpUrl && (
          <button onClick={() => onJump(item.time)} aria-label="Veure la jugada"
            className="shrink-0 w-11 h-11 rounded-full bg-red-600/10 border border-red-500/15
              flex items-center justify-center md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 hover:bg-red-600 transition-all">
            <svg width="8" height="8" viewBox="0 0 8 8" fill="currentColor" className="text-red-400"><polygon points="1,0 8,4 1,8"/></svg>
          </button>
        )}
      </div>
    </div>
  );
}

// El pal té color propi: ni gol ni error, i costa un dit de distància
const POST_COLOR = '#E8833A';

// ── Stats per jugador (tirs / key passes / regats) ───────────────
function MatchPlayerStats({ match, onJumpToVideo, db }) {
  const shots     = match.shots     || {};
  const keyPasses = match.keyPasses || {};
  const dribbles  = match.dribbles  || {};
  const defense   = match.defense   || {};
  const [defOpen, setDefOpen] = useState(false);
  const hasVideo  = !!(match.youtubeId || match.vimeoId);

  const hasData = Object.keys(shots).length > 0 || Object.keys(keyPasses).length > 0 || Object.keys(dribbles).length > 0 || Object.keys(defense).length > 0;
  if (!hasData) return null;

  const shotStats = Object.entries(shots)
    .map(([name, evs]) => ({
      name, evs, total: evs.length,
      onTarget: evs.filter(e => e.onTarget).length,
      post:     evs.filter(e => e.post).length,
    }))
    .sort((a, b) => b.total - a.total);
  const kpStats = Object.entries(keyPasses)
    .map(([name, evs]) => ({ name, evs, count: evs.length }))
    .sort((a, b) => b.count - a.count);
  const dribStats = Object.entries(dribbles)
    .map(([name, evs]) => ({ name, evs, count: evs.length }))
    .sort((a, b) => b.count - a.count);

  const defStats = Object.entries(defense)
    .map(([name, evs]) => ({ name, evs, count: evs.filter(e => e.type !== 'perdua').length, lost: evs.filter(e => e.type === 'perdua').length }))
    .sort((a, b) => b.count - a.count || a.lost - b.lost);
  const defTotals = DEFENSE_TYPES.map(t => ({ ...t, n: Object.values(defense).flat().filter(e => e.type === t.key).length })).filter(t => t.n > 0);

  const maxShots = shotStats[0]?.total || 1;
  const maxKp    = kpStats[0]?.count   || 1;
  const maxDrib  = dribStats[0]?.count  || 1;

  const Chip = ({ ev, accent, dot, label }) => (
    <button
      onClick={() => hasVideo && onJumpToVideo && onJumpToVideo(ev.time)}
      className="text-[10px] font-mono px-1.5 py-0.5 rounded border transition-all"
      style={{
        background: '#111',
        borderColor: 'rgba(255,255,255,0.08)',
        color: hasVideo && onJumpToVideo ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.2)',
        cursor: hasVideo && onJumpToVideo ? 'pointer' : 'default',
      }}
      onMouseEnter={e => { if (hasVideo && onJumpToVideo) { e.currentTarget.style.borderColor = accent; e.currentTarget.style.color = accent; }}}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = hasVideo && onJumpToVideo ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.2)'; }}
    >
      {ev.time}{ev.post ? ' ◆' : dot !== undefined ? (dot ? ' ●' : ' ○') : ''}{label ? ` ${label}` : ''}
    </button>
  );

  return (
    <div className="bg-[#1A1A1A] rounded-2xl border border-white/5 overflow-hidden">
      <div className="px-5 py-4 border-b border-white/5 flex items-center gap-2">
        <span className="text-base">📊</span>
        <h3 className="text-base font-bold text-[#E5C07B]">Estadístiques del Partit</h3>
        {hasVideo && onJumpToVideo && <span className="text-[11px] text-gray-600 ml-auto">Clica un temps per saltar al vídeo</span>}
      </div>
      <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-5">

        {shotStats.length > 0 && (
          <div>
            <p className="text-[11px] text-gray-500 uppercase tracking-wider mb-3">🎯 Tirs</p>
            <div className="space-y-3">
              {shotStats.map(({ name, evs, total, onTarget, post }) => (
                <div key={name}>
                  <div className="flex justify-between mb-0.5 items-center gap-1">
                    <span className="text-[11px] font-bold text-gray-300">{shirtName(db, name)}</span>
                    <span className="flex items-center gap-1.5">
                      {post > 0 && (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded"
                          style={{ background: `${POST_COLOR}1f`, color: POST_COLOR }}
                          title={post === 1 ? 'Un xut al pal' : `${post} xuts al pal`}>
                          ◆ {post} {post === 1 ? 'pal' : 'pals'}
                        </span>
                      )}
                      <span className="text-[11px] font-mono text-gray-500">{onTarget}<span className="text-gray-700">/{total}</span></span>
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#111] rounded-full overflow-hidden mb-1.5">
                    <div className="h-full rounded-full bg-[#333] relative overflow-hidden flex" style={{width:`${(total/maxShots)*100}%`}}>
                      <div className="h-full bg-[#E5C07B]" style={{width:`${(onTarget/total)*100}%`}}/>
                      <div className="h-full" style={{width:`${(post/total)*100}%`, background: POST_COLOR}}/>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {evs.map((ev, i) => <Chip key={i} ev={ev} accent={ev.post ? POST_COLOR : '#E5C07B'} dot={ev.onTarget}/>)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {kpStats.length > 0 && (
          <div>
            <p className="text-[11px] text-gray-500 uppercase tracking-wider mb-3">🔑 Passades clau</p>
            <div className="space-y-3">
              {kpStats.map(({ name, evs, count }) => (
                <div key={name}>
                  <div className="flex justify-between mb-0.5">
                    <span className="text-[11px] font-bold text-gray-300">{shirtName(db, name)}</span>
                    <span className="text-[11px] font-mono text-blue-400">{count}</span>
                  </div>
                  <div className="h-1.5 bg-[#111] rounded-full overflow-hidden mb-1.5">
                    <div className="h-full rounded-full bg-blue-500/70" style={{width:`${(count/maxKp)*100}%`}}/>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {evs.map((ev, i) => <Chip key={i} ev={ev} accent="#61AFEF"/>)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {dribStats.length > 0 && (
          <div>
            <p className="text-[11px] text-gray-500 uppercase tracking-wider mb-3">🪄 Regats</p>
            <div className="space-y-3">
              {dribStats.map(({ name, evs, count }) => (
                <div key={name}>
                  <div className="flex justify-between mb-0.5">
                    <span className="text-[11px] font-bold text-gray-300">{shirtName(db, name)}</span>
                    <span className="text-[11px] font-mono text-purple-400">{count}</span>
                  </div>
                  <div className="h-1.5 bg-[#111] rounded-full overflow-hidden mb-1.5">
                    <div className="h-full rounded-full bg-purple-500/70" style={{width:`${(count/maxDrib)*100}%`}}/>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {evs.map((ev, i) => <Chip key={i} ev={ev} accent="#a855f7"/>)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
      {defStats.length > 0 && (
        <div className="p-4 border-t border-white/5">
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={() => setDefOpen(o => !o)}
              className="flex items-center gap-2 text-[11px] font-black px-3 py-1.5 rounded-full transition-all"
              style={{ background: defOpen ? 'linear-gradient(90deg,#10B981,#61AFEF)' : 'rgba(97,175,239,0.12)', color: defOpen ? '#04130d' : '#61AFEF', border: '1px solid rgba(97,175,239,0.35)' }}>
              🛡️ {defOpen ? 'Amagar defensa' : 'Veure defensa'}
              <span className="text-[10px]" style={{ opacity: 0.7 }}>{defOpen ? '▲' : '▼'}</span>
            </button>
            {defTotals.map(t => (
              <span key={t.key} className="text-[10px] font-black px-1.5 py-0.5 rounded" style={{ background: `${t.color}1f`, color: t.color }}>
                {t.n} {t.short.toLowerCase()}
              </span>
            ))}
          </div>
          {defOpen && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4" style={{ animation: 'fadeIn 0.2s ease' }}>
              {defStats.map(({ name, evs, count, lost }) => {
                const mix = DEFENSE_TYPES.filter(t => !t.fora).map(t => ({ t, n: evs.filter(e => e.type === t.key).length })).filter(x => x.n > 0);
                return (
                  <div key={name} className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <div className="flex justify-between mb-2">
                      <span className="text-[11px] font-bold text-gray-200">{shirtName(db, name)}</span>
                      <span className="text-[11px] font-mono text-emerald-400">{count}{lost > 0 && <span className="text-[#C0392B]"> · {lost}✗</span>}</span>
                    </div>
                    {/* Barra de colors: la proporció de cada tipus d'acció */}
                    <div className="flex h-1.5 rounded-full overflow-hidden mb-2" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      {mix.map(({ t, n }) => <div key={t.key} style={{ width: `${(n / count) * 100}%`, background: t.color }} />)}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {evs.map((ev, i) => {
                        const t = defenseType(ev.type);
                        const c = t?.color || '#9ca3af';
                        const top = ['salvadaGol', 'salvada', 'recAccio'].includes(ev.type); // les millors, més vistoses
                        return (
                          <button key={i} onClick={() => hasVideo && onJumpToVideo && onJumpToVideo(ev.time)}
                            className="text-[11px] font-mono px-1.5 py-0.5 rounded border transition-all"
                            style={{ background: `${c}${top ? '2e' : '14'}`, borderColor: `${c}${top ? 'cc' : '55'}`, color: c,
                                     fontWeight: top ? 800 : 600, boxShadow: top ? `0 0 8px ${c}55` : 'none',
                                     cursor: hasVideo && onJumpToVideo ? 'pointer' : 'default' }}>
                            {ev.time} <span style={{ opacity: 0.8, fontWeight: 500 }}>{t?.short}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Gràfic de temps ───────────────────────────────────────────────
// Gols a favor i en contra mentre cada jugador era al camp (sense el porter)
// Nota del partit: la xifra gran i, si es toca, d'on surt
function MatchRating({ match }) {
  const [open, setOpen] = useState(false);
  const r = useMemo(() => calcMatchRating(match), [match]);
  return (
    <div className="mt-3 flex flex-col items-start md:items-end">
      <button onClick={() => setOpen(o => !o)}
        className="flex items-center gap-3 px-3 py-2 rounded-xl bg-black/30 border border-white/10 hover:border-white/25 transition-colors">
        <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Nota</span>
        <span className="text-2xl font-black font-mono leading-none" style={{ color: r.color }}>{r.nota.toFixed(1)}</span>
        <span className="text-xs font-bold" style={{ color: r.color }}>{r.label}</span>
        <span className="text-[11px] text-gray-600">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="mt-2 p-3 rounded-xl bg-black/30 border border-white/5 space-y-2 max-w-sm animate-fade-in">
          {r.parts.map(p => (
            <div key={p.key} className={p.on ? '' : 'opacity-35'}>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-gray-400 w-16 shrink-0">{p.label}</span>
                <div className="flex-1 h-1.5 rounded-full bg-white/5 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${(p.value / p.max) * 100}%`, background: r.color }}/>
                </div>
                <span className="text-[11px] font-mono text-gray-500 w-14 text-right shrink-0">
                  {p.on ? `${p.value.toFixed(1)}/${p.max}` : 'sense dades'}
                </span>
              </div>
              {p.on && p.hint && <p className="text-[11px] text-gray-600 pl-[72px] leading-tight mt-0.5">{p.hint}</p>}
            </div>
          ))}
          <p className="text-[11px] text-gray-600 leading-snug">
            Les aturades són ocasions clares del rival: com més xuts seus a porta, pitjor hem defensat. Al porter se li valora el % que atura.
            {r.partial && ' El que no es va apuntar no compta: la nota es fa sobre la resta.'}
          </p>
        </div>
      )}
    </div>
  );
}

function PlusMinus({ match, matchStats, db }) {
  const goals = match.goals || match.events?.goals || [];
  if (!goals.some(g => (g.onPitch || []).length)) return null;
  const rows = {};
  goals.forEach(g => (g.onPitch || []).forEach(p => {
    rows[p] = rows[p] || { name: p, gf: 0, ga: 0 };
    rows[p][g.type === 'favor' ? 'gf' : 'ga']++;
  }));
  const list = Object.values(rows)
    .map(r => ({ ...r, diff: r.gf - r.ga, secs: matchStats?.totals?.[r.name] }))
    .sort((a, b) => b.diff - a.diff || b.gf - a.gf);
  const max = Math.max(...list.map(r => Math.max(r.gf, r.ga)), 1);
  const diffColor = d => (d > 0 ? '#4ade80' : d < 0 ? '#f87171' : '#9ca3af');
  return (
    <div className="bg-[#1A1A1A] rounded-2xl border border-white/5 overflow-hidden">
      <div className="px-5 py-4 border-b border-white/5 flex items-center gap-2">
        <span className="text-base">±</span>
        <h3 className="text-base font-bold text-[#E5C07B]">A favor vs en contra</h3>
        <span className="text-[11px] text-gray-600 ml-auto text-right">gols amb ell al camp</span>
      </div>
      <div className="p-4 space-y-2">
        {list.map((r, i) => (
          <div key={r.name} className="flex items-center gap-2">
            <span className={`text-[11px] font-bold w-20 sm:w-24 truncate shrink-0 ${i === 0 && r.diff > 0 ? 'text-[#E5C07B]' : 'text-gray-300'}`}>
              {i === 0 && r.diff > 0 ? '★ ' : ''}{shirtName(db, r.name)}
            </span>
            <div className="flex-1 flex items-center gap-1 min-w-0">
              <div className="flex-1 flex justify-end">
                <div className="h-2 rounded-l-full bg-[#f87171]/70" style={{ width: `${(r.ga / max) * 100}%` }}/>
              </div>
              <div className="w-px h-3 bg-white/20 shrink-0"/>
              <div className="flex-1">
                <div className="h-2 rounded-r-full bg-[#4ade80]/70" style={{ width: `${(r.gf / max) * 100}%` }}/>
              </div>
            </div>
            <span className="text-[11px] font-mono text-gray-500 w-10 text-right shrink-0">{r.gf}-{r.ga}</span>
            <span className="text-[11px] font-black font-mono w-7 text-right shrink-0" style={{ color: diffColor(r.diff) }}>
              {r.diff > 0 ? '+' : ''}{r.diff}
            </span>
            {r.secs != null && (
              <span className="hidden sm:inline text-[11px] font-mono text-gray-600 w-12 text-right shrink-0">{formatTime(r.secs)}</span>
            )}
          </div>
        ))}
        <p className="text-[11px] text-gray-600 pt-1">Vermell = en contra · verd = a favor{list.some(r => r.secs != null) && <span className="hidden sm:inline"> · a la dreta, minuts al camp</span>}</p>
      </div>
    </div>
  );
}

function TimelineChart({ match, matchStats, db }) {
  if (!matchStats) return null;
  const { stints, playerStats, finalTime, idealSec } = matchStats;

  const subs = match.substitutions || match.events?.substitutions || [];

  // Stints de porter
  const goalkeeperStints = {};
  if (subs.length > 1) {
    let prevGK = subs[0].goalkeeper || null;
    let prevT  = parseTime(subs[0].time);
    subs.forEach(sub => {
      const ts = parseTime(sub.time);
      if (sub.goalkeeper !== undefined && sub.goalkeeper !== prevGK) {
        if (prevGK) {
          if (!goalkeeperStints[prevGK]) goalkeeperStints[prevGK] = [];
          goalkeeperStints[prevGK].push({ start: prevT, end: ts, bonus: cutBonus(match, prevT, ts) });
        }
        prevGK = sub.goalkeeper; prevT = ts;
      }
    });
    if (prevGK) {
      if (!goalkeeperStints[prevGK]) goalkeeperStints[prevGK] = [];
      goalkeeperStints[prevGK].push({ start: prevT, end: finalTime, bonus: cutBonus(match, prevT, finalTime) });
    }
  }

  // Pauses (onPitch buit)
  const pauses = [];
  for (let i = 0; i < subs.length - 1; i++) {
    if ((subs[i].onPitch||[]).length === 0) {
      pauses.push({ start: parseTime(subs[i].time), end: parseTime(subs[i+1].time) });
    }
  }

  // Tots els jugadors: camp + porter — ordenats per minuts de CAMP (no porter)
  const campSecs = (name) => stints.filter(s=>s.player===name).reduce((a,s)=>a+(s.end-s.start+(s.bonus||0)),0);
  const gkSecs   = (name) => (goalkeeperStints[name]||[]).reduce((a,s)=>a+(s.end-s.start+(s.bonus||0)),0);

  const allPlayers = [...new Set([
    ...playerStats.map(p => p.player),
    ...Object.keys(goalkeeperStints),
  ])];
  // Ordenar per minuts de CAMP (porters purs al final)
  allPlayers.sort((a,b) => campSecs(b) - campSecs(a));

  const idealSecs = idealSec ?? (match.idealMinutesPerPlayer * 60);
  const pct = (s) => `${(s/finalTime*100).toFixed(2)}%`;
  const w   = (s,e) => `${((e-s)/finalTime*100).toFixed(2)}%`;

  // Ticks
  const ticks = [];
  for (let m=5; m<=Math.floor(finalTime/60); m+=5) ticks.push(m);

  // Gols
  const goals = (match.goals || match.events?.goals || []).sort((a,b)=>parseTime(a.time)-parseTime(b.time));

  return (
    <div className="space-y-5">
      {/* Gantt */}
      <div className="bg-[#1E1E1E] rounded-2xl border border-white/5 p-3 sm:p-5 overflow-x-auto">
        <h3 className="text-sm font-bold text-[#E5C07B] mb-4 flex items-center gap-2 sticky left-0">
          <Clock className="w-4 h-4"/> Línia de Temps
          {/* Al mòbil el gràfic no hi cap sencer: sense avís semblava tallat */}
          <span className="sm:hidden ml-auto text-[11px] font-normal text-gray-600">llisca →</span>
        </h3>
        <div style={{minWidth:560}}>
          {/* Ticks */}
          <div className="flex mb-2">
            <div style={{width:88}} className="shrink-0"/>
            <div className="flex-1 relative h-4">
              {ticks.map(m => (
                <div key={m} className="absolute flex flex-col items-center -translate-x-1/2" style={{left:pct(m*60)}}>
                  <div className="w-px h-2 bg-white/15"/>
                  <span className="text-[10px] text-gray-600">{m}'</span>
                </div>
              ))}
            </div>
            <div style={{width:48}} className="shrink-0"/>
          </div>

          {/* Fila gols */}
          <div className="flex items-center mb-2">
            <div style={{width:88}} className="text-[10px] text-gray-600 text-right pr-2 shrink-0">Gols</div>
            <div className="flex-1 relative" style={{height:20}}>
              {pauses.map((p,i) => (
                <div key={i} className="absolute inset-y-0 bg-white/4 border-x border-white/8"
                  style={{left:pct(p.start), width:w(p.start,p.end)}}/>
              ))}
              <div className="absolute inset-y-0 border-l border-dashed border-[#E5C07B]/30" style={{left:pct(idealSecs)}}/>
              {goals.map((g,i) => (
                <div key={i} className="absolute inset-y-0 flex flex-col items-center group cursor-pointer"
                  style={{left:pct(parseTime(g.time)), transform:'translateX(-50%)', zIndex:10}}>
                  <div className="flex-1 w-px" style={{background:g.type==='favor'?'rgba(39,174,96,0.6)':'rgba(192,57,43,0.6)'}}/>
                  <div className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] border"
                    style={{background:g.type==='favor'?'rgba(39,174,96,0.2)':'rgba(192,57,43,0.2)',
                      borderColor:g.type==='favor'?'rgba(39,174,96,0.7)':'rgba(192,57,43,0.7)'}}>
                    {g.type==='favor'?'⚽':'❌'}
                  </div>
                  <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-[#0a0a0a] border border-white/15 rounded-lg px-2 py-1
                    text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none z-20">
                    <span style={{color:g.type==='favor'?'#4ade80':'#f87171'}}>{g.time}</span>
                    {g.scorer && <span className="text-gray-400 ml-1">{shirtName(db, g.scorer)}</span>}
                  </div>
                </div>
              ))}
            </div>
            <div style={{width:48}} className="shrink-0"/>
          </div>

          {/* Files jugadors */}
          {allPlayers.map(name => {
            const cSecs = campSecs(name);
            const gSecs = gkSecs(name);
            const campS = stints.filter(s=>s.player===name);
            const gkS   = goalkeeperStints[name] || [];
            // Porter stints tallats per pauses
            const gkSplitted = [];
            gkS.forEach(gs => {
              let cur = gs.start;
              [...pauses, {start:Infinity,end:Infinity}].sort((a,b)=>a.start-b.start).forEach(pause => {
                if (pause.start > cur && pause.start < gs.end) {
                  gkSplitted.push({start:cur, end:Math.min(pause.start, gs.end)});
                  cur = pause.end;
                }
              });
              if (cur < gs.end) gkSplitted.push({start:cur, end:gs.end});
            });
            const pl = db.roster.find(p=>p.name===name);
            const dev = cSecs - idealSecs;

            return (
              <div key={name} className="flex items-center mb-1.5 group">
                <div style={{width:88}} className="shrink-0 flex items-center justify-end gap-1.5 pr-2">
                  {pl?.photo ? (
                    <div className="w-5 h-5 rounded-full overflow-hidden border border-white/15 shrink-0">
                      <img src={`${BASE}${pl.photo}`} alt={name} className="w-full h-full object-cover object-top"/>
                    </div>
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-[#C0392B]/15 border border-white/10 flex items-center justify-center shrink-0">
                      <span className="text-[10px] font-black text-[#E5C07B]/50">{name[0]}</span>
                    </div>
                  )}
                  <span className="text-[11px] text-gray-500 group-hover:text-white transition-colors truncate font-semibold" style={{maxWidth:56}}>
                    {pl?.shirtName || name.split(' ')[0].toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 relative" style={{height:22}}>
                  {pauses.map((p,i) => (
                    <div key={i} className="absolute inset-y-0 bg-white/4 border-x border-white/8"
                      style={{left:pct(p.start), width:w(p.start,p.end)}}/>
                  ))}
                  <div className="absolute inset-y-0 border-l border-dashed border-[#E5C07B]/20" style={{left:pct(idealSecs)}}/>
                  {campS.map((s,i) => (
                    <div key={`c${i}`} className="absolute rounded border border-[#E5C07B]/10 hover:border-[#E5C07B]/40 transition-all"
                      style={{left:pct(s.start), width:w(s.start,s.end), top:2, bottom:2,
                        background:'linear-gradient(90deg,#7b1c12,#C0392B)'}}/>
                  ))}
                  {gkSplitted.map((s,i) => (
                    <div key={`g${i}`} className="absolute rounded border border-emerald-500/20 hover:border-emerald-500/50 transition-all"
                      style={{left:pct(s.start), width:w(s.start,s.end), top:2, bottom:2,
                        background:'linear-gradient(90deg,#1a4a1a,#27AE60)'}}/>
                  ))}
                  {goals.map((g,i) => (
                    <div key={i} className="absolute inset-y-0 w-px pointer-events-none"
                      style={{left:pct(parseTime(g.time)), background:g.type==='favor'?'rgba(39,174,96,0.2)':'rgba(192,57,43,0.2)'}}/>
                  ))}
                </div>
                <div style={{width:48}} className="shrink-0 text-right pl-1">
                  <div className="text-[11px] font-mono font-bold text-white">{formatTime(cSecs)}</div>
                  {gSecs > 0 && <div className="text-[10px] font-mono text-emerald-400">+{formatTime(gSecs)}</div>}
                  <div className="text-[10px] font-mono" style={{color:dev>120?'#C0392B':dev<-120?'#4A5568':'#E5C07B'}}>
                    {dev>=0?'+':'−'}{formatTime(Math.abs(dev))}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Llegenda */}
          <div className="flex gap-4 mt-3 pt-3 border-t border-white/5 text-[10px] text-gray-600">
            <span className="flex items-center gap-1"><span className="w-3 h-2 rounded inline-block" style={{background:'linear-gradient(90deg,#1a4a1a,#27AE60)'}}/>Porter</span>
            <span className="flex items-center gap-1"><span className="w-3 h-2 rounded inline-block" style={{background:'linear-gradient(90deg,#7b1c12,#C0392B)'}}/>Camp</span>
            {idealSecs > 0 && <span className="flex items-center gap-1"><span className="inline-block w-4 border-t border-dashed border-[#E5C07B]/50"/>Ideal ({formatTime(idealSecs)})</span>}
          </div>
        </div>
      </div>

      {/* Barres minuts — ordenades per minuts de camp */}
      <div className="bg-[#1E1E1E] rounded-2xl border border-white/5 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-[#E5C07B] flex items-center gap-2">
            <Clock className="w-4 h-4"/> Minuts per Jugador
          </h3>
          {idealSecs > 0 && (
            <span className="text-xs bg-[#121212] px-2 py-1 rounded text-gray-500 border border-white/5">
              Ideal: {formatTime(idealSecs)}
            </span>
          )}
        </div>
        <div className="flex gap-3 mb-3 text-[11px] text-gray-500">
          <span className="flex items-center gap-1"><span className="w-3 h-2 rounded inline-block bg-[#C0392B]"/>Camp</span>
          <span className="flex items-center gap-1"><span className="w-3 h-2 rounded inline-block bg-emerald-500"/>Porter</span>
          <span className="flex items-center gap-1"><span className="inline-block w-4 border-t border-dashed border-[#E5C07B]/50"/>Ideal</span>
        </div>
        <div className="space-y-2.5">
          {allPlayers.map(name => {
            const cSecs  = campSecs(name);
            const gSecs  = gkSecs(name);
            const dev    = cSecs - idealSecs;
            const pl     = db.roster.find(p=>p.name===name);
            const campW  = (cSecs / finalTime) * 100;
            const gkW    = (gSecs / finalTime) * 100;
            const idealW = (idealSecs / finalTime) * 100;
            return (
              <div key={name} className="flex items-center gap-2 group">
                {pl?.photo ? (
                  <div className="w-6 h-6 rounded-full overflow-hidden border border-white/10 shrink-0">
                    <img src={`${BASE}${pl.photo}`} alt={name} className="w-full h-full object-cover object-top"/>
                  </div>
                ) : (
                  <div className="w-6 h-6 rounded-full bg-[#C0392B]/15 border border-white/10 flex items-center justify-center shrink-0">
                    <span className="text-[10px] font-black text-[#E5C07B]/50">{name[0]}</span>
                  </div>
                )}
                <span className="w-20 text-xs text-right truncate text-gray-500 group-hover:text-white transition-colors shrink-0 font-semibold">
                  {pl?.shirtName || name.split(' ')[0].toUpperCase()}
                </span>
                <div className="flex-1 flex flex-col gap-0.5 relative">
                  {cSecs > 0 && (
                    <div className="h-2.5 bg-[#121212] rounded overflow-hidden border border-white/5 relative">
                      <div className="h-full bg-[#C0392B] rounded transition-all duration-700" style={{width:`${Math.max(campW,1)}%`}}/>
                      <div className="absolute top-0 bottom-0 w-px bg-white/30" style={{left:`${idealW}%`}}/>
                    </div>
                  )}
                  {gSecs > 0 && (
                    <div className="h-2.5 bg-[#121212] rounded overflow-hidden border border-white/5 relative">
                      <div className="h-full bg-emerald-500 rounded transition-all duration-700" style={{width:`${Math.max(gkW,1)}%`}}/>
                      <div className="absolute top-0 bottom-0 w-px bg-white/20" style={{left:`${idealW}%`}}/>
                    </div>
                  )}
                </div>
                <div className="w-20 text-right shrink-0">
                  <div className="text-xs font-mono font-bold text-white">{formatTime(cSecs)}</div>
                  {gSecs > 0 && <div className="text-[10px] font-mono text-emerald-400">+{formatTime(gSecs)} 🧤</div>}
                  <div className="text-[10px] font-mono" style={{color:dev>120?'#C0392B':dev<-120?'#4A5568':'#E5C07B'}}>
                    {dev>=0?'+':'−'}{formatTime(Math.abs(dev))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Qui només mira minuts o estadístiques, en canviar de partit s'hi queda
let ultimaTab = 'cronica';

// ── Component principal ───────────────────────────────────────────
export default function MatchDetail({ match, onBack, onNavigate }) {
  const { db: DATABASE, format } = useSeason();
  const [videoStart, setVideoStart] = useState(0);
  const [videoOpen, setVideoOpen] = useState(true);

  const allMatches = DATABASE.matches;
  const currentIdx = allMatches.findIndex(m => m.id === match.id);
  const prevMatch = currentIdx > 0 ? allMatches[currentIdx - 1] : null;
  const nextMatch = currentIdx < allMatches.length - 1 ? allMatches[currentIdx + 1] : null;

  const hasSubstitutions = (match.substitutions || match.events?.substitutions || []).length > 1;
  const teMinuts = hasSubstitutions || match.id === 'j4-touchlas';
  const [tab, setTabRaw] = useState(ultimaTab === 'minuts' && !teMinuts ? 'jugadors' : ultimaTab);
  const setTab = k => { ultimaTab = k; setTabRaw(k); };
  const [ambVideo, setAmbVideo] = useState(tab === 'cronica');
  useEffect(() => { if (tab === 'cronica') setAmbVideo(true); }, [tab]);
  const [salt, setSalt] = useState(null);
  const veu = k => !MOBIL || tab === k;
  const matchStats = useMemo(() => {
    if (!hasSubstitutions) return null;
    return calcMatchStats(match, format);
  }, [match, hasSubstitutions, format]);

  const [home, away] = match.result.split('-').map(s => parseInt(s.trim()));
  const resultColor = home > away ? 'text-emerald-400' : home < away ? 'text-[#C0392B]' : 'text-yellow-400';
  const hasVideo = !!(match.youtubeId || match.vimeoId);
  const cronica  = useMemo(() => buildCronica(match), [match]);

  // Altres vídeos del mateix partit (p. ex. el del rival). Els salts de la crònica
  // van sempre al nostre: els minuts són els del nostre vídeo
  const [videoSel, setVideoSel] = useState(0);
  const videos = [
    ...(match.youtubeId ? [{ youtubeId: match.youtubeId, label: 'El nostre' }] : []),
    ...(match.altVideos || []),
  ];
  const curVideo = videos[videoSel] || videos[0];

  const jumpToGoal = (timeStr) => {
    if (!hasVideo) return;
    if (MOBIL) { setTab('cronica'); setSalt({ time: timeStr }); return; }
    setVideoSel(0);
    const secs = Math.max(0, parseTime(timeStr) + (match.videoOffset || 0) - 1);
    setVideoStart(secs);
    setVideoOpen(true);
    setTimeout(() => document.getElementById('match-video')?.scrollIntoView({ behavior:'smooth', block:'start' }), 50);
  };

  return (
    <div className={`${MOBIL ? 'space-y-3' : 'space-y-6'} animate-fade-in`}>

      {MOBIL && (
        <div className="bg-[#1E1E1E] rounded-2xl border border-[#E5C07B]/20 p-3">
          <div className="flex items-center justify-between -mt-1 text-xs font-bold text-gray-400">
            <button disabled={!prevMatch} onClick={() => onNavigate(prevMatch)} className="h-11 flex items-center gap-1 disabled:opacity-20"><ChevronLeft className="w-4 h-4"/>{prevMatch ? curt(prevMatch.jornada) : ''}</button>
            <span className="text-[#E5C07B]">{match.jornada} · {match.date}</span>
            <button disabled={!nextMatch} onClick={() => onNavigate(nextMatch)} className="h-11 flex items-center gap-1 disabled:opacity-20">{nextMatch ? curt(nextMatch.jornada) : ''}<ChevronRight className="w-4 h-4"/></button>
          </div>
          <div className="flex items-center gap-3">
            <Escut equip={equipPerNom(DATABASE.rivals, match.opponent)} size={44}/>
            <h2 className="flex-1 min-w-0 text-lg font-black text-white leading-tight truncate">{match.opponent}</h2>
            <Res m={match} gran/>
          </div>
          <div className="[&>div]:mt-2"><MatchRating match={match}/></div>
        </div>
      )}
      {/* Navegació entre jornades */}
      <div style={MOBIL ? { display: 'none' } : undefined} className="flex items-center justify-between gap-3">
        <button onClick={onBack}
          className="flex items-center gap-2 text-gray-400 hover:text-[#E5C07B] transition-colors text-sm font-medium">
          <ChevronLeft className="w-4 h-4"/> Tornar
        </button>

        {/* Swipe entre jornades */}
        <div className="flex items-center gap-1">
          <button
            disabled={!prevMatch}
            onClick={() => onNavigate && onNavigate(prevMatch)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all disabled:opacity-20 disabled:cursor-default"
            style={{background:'rgba(255,255,255,0.05)', color:'rgba(255,255,255,0.5)'}}>
            <ChevronLeft className="w-3.5 h-3.5"/>
            {prevMatch ? prevMatch.jornada.replace('Jornada ','J') : '—'}
          </button>

          <div className="flex gap-1">
            {allMatches.map((m, i) => (
              <button key={m.id}
                onClick={() => onNavigate && onNavigate(m)}
                className="w-2 h-2 rounded-full transition-all"
                style={{
                  background: m.id === match.id ? '#E5C07B' : 'rgba(255,255,255,0.15)',
                  transform: m.id === match.id ? 'scale(1.3)' : 'scale(1)',
                }}/>
            ))}
          </div>

          <button
            disabled={!nextMatch}
            onClick={() => onNavigate && onNavigate(nextMatch)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all disabled:opacity-20 disabled:cursor-default"
            style={{background:'rgba(255,255,255,0.05)', color:'rgba(255,255,255,0.5)'}}>
            {nextMatch ? nextMatch.jornada.replace('Jornada ','J') : '—'}
            <ChevronRight className="w-3.5 h-3.5"/>
          </button>
        </div>
      </div>

      {/* Capçalera amb marcador animat */}
      <div style={MOBIL ? { display: 'none' } : undefined} className="bg-[#1E1E1E] rounded-xl p-5 md:p-7 border border-[#E5C07B]/20 shadow-2xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="text-[#E5C07B] text-xs font-semibold mb-1 uppercase tracking-wider">{match.jornada} · {match.date}</div>
            <h2 className="text-2xl md:text-3xl font-black text-white">
              <span className="text-[#C0392B]">{DATABASE.teamName}</span>
              <span className="mx-3 text-gray-600 font-light">vs</span>
              <span>{match.opponent}</span>
            </h2>
          </div>
          {/* Marcador animat */}
          <div className="flex flex-col items-start md:items-end">
            <AnimatedScore home={home} away={away} resultColor={resultColor}/>
            <MatchRating match={match}/>
          </div>
        </div>
      </div>

      {/* Vídeo — col·lapsable */}
      {hasVideo && !MOBIL && (
        <div id="match-video">
          {!videoOpen ? (
            <button onClick={() => setVideoOpen(true)}
              className="w-full py-3 bg-[#1a1a1a] border border-white/8 rounded-xl text-sm text-gray-500 hover:text-white hover:border-white/20 transition-all flex items-center justify-center gap-2">
              <span className="text-base">▶</span> Vídeo del Partit
            </button>
          ) : (
            <div className="bg-black rounded-xl overflow-hidden border border-white/5 shadow-xl">
              <div className="flex items-center justify-between px-3 py-2 bg-[#111] border-b border-white/5">
                {videos.length > 1 ? (
                  <div className="flex gap-1">
                    {videos.map((v, i) => (
                      <button key={v.youtubeId} onClick={() => { setVideoSel(i); setVideoStart(0); }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                          i === videoSel ? 'bg-[#E5C07B]/15 text-[#E5C07B]' : 'text-gray-500 hover:text-white'}`}>
                        ▶ {v.label}
                      </button>
                    ))}
                  </div>
                ) : <span className="text-xs text-gray-500">▶ Vídeo del Partit</span>}
                <button onClick={() => setVideoOpen(false)} className="text-gray-600 hover:text-gray-300 text-xs transition-colors">✕ Tancar</button>
              </div>
              <div className="aspect-video w-full">
                {curVideo && (
                  <iframe key={curVideo.youtubeId} width="100%" height="100%"
                    src={`https://www.youtube.com/embed/${curVideo.youtubeId}?rel=0&start=${videoStart}&autoplay=${videoStart>0?1:0}`}
                    title={`${DATABASE.teamName} vs ${match.opponent}`}
                    frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen/>
                )}
                {match.vimeoId && (
                  <iframe width="100%" height="100%"
                    src={`https://player.vimeo.com/video/${match.vimeoId}?badge=0&autopause=0`}
                    title={`${DATABASE.teamName} vs ${match.opponent}`}
                    frameBorder="0" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen/>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {MOBIL && <Tria val={tab} on={setTab} ops={[['cronica', 'Jugades'], ['jugadors', 'Jugadors'], ...(teMinuts ? [['minuts', 'Minuts']] : [])]}/>}

      {/* Estadístiques per jugador */}
      {veu('jugadors') && <MatchPlayerStats match={match} onJumpToVideo={hasVideo ? jumpToGoal : null} db={DATABASE} />}

      {veu('jugadors') && <PlusMinus match={match} matchStats={matchStats} db={DATABASE} />}

      {/* Crònica — scroll natural de la pàgina, gran */}
      {MOBIL && ambVideo && <Jugades match={match} items={cronica} db={DATABASE} visible={tab === 'cronica'} salt={salt}/>}
      {!MOBIL && cronica.length > 0 && (
        <div className="bg-[#1A1A1A] rounded-2xl border border-white/5 overflow-hidden">
          <div className="px-5 py-4 border-b border-white/5 flex items-center gap-2">
            <span className="text-base">📋</span>
            <h3 className="text-base font-bold text-[#E5C07B]">Crònica del Partit</h3>
            <span className="text-xs text-gray-600 ml-auto">{cronica.filter(i => i.kind !== 'pause').length} moments</span>
          </div>
          {(match.pauses || []).length > 0 && (
            <p className="px-5 py-2 text-xs text-gray-400 border-b border-white/5">
              ⏸ {match.pauses.length} aturades · <b className="text-[#E5C07B] font-mono">{formatTime(pausedSecs(match))}</b> descomptats dels minuts, perquè el partit és de 50'
            </p>
          )}
          <div className="p-4 space-y-3">
            {cronica.map((item, idx) => {
              if (item.kind === 'pause') return <PauseRow key={idx} item={item} onJump={jumpToGoal}/>;
              if (item.kind === 'goal_favor' || item.kind === 'goal_contra')
                return <GoalCard key={idx} item={item} onJump={jumpToGoal} db={DATABASE}/>;
              return <MomentCard key={idx} item={item} onJump={jumpToGoal} db={DATABASE}/>;
            })}
          </div>
        </div>
      )}

      {/* Gràfics de temps */}
      {veu('minuts') && teMinuts && (
        <TimelineChart match={match} matchStats={matchStats} db={DATABASE}/>
      )}

      {/* Sense substitucions */}
      {!MOBIL && !teMinuts && (
        <div className="bg-[#1E1E1E] rounded-xl p-5 border border-white/5 flex items-center justify-center">
          <div className="text-center text-gray-600">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-40"/>
            <p className="text-sm">Sense dades de substitucions</p>
          </div>
        </div>
      )}
    </div>
  );
}
