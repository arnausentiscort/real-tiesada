import React, { useState, useMemo } from 'react';
import { calcGlobalStats, calcGoalkeeperStints, calcMatchStats, formatTime, parseTime } from '../utils.js';
import { useSeason } from '../SeasonContext.jsx';
import { Play } from 'lucide-react';
import { goTo } from '../router.js';
import { buildRatings } from '../rating.js';
import { defenseType } from '../defensa.js';

const BASE = import.meta.env.BASE_URL;

// ── Helpers ───────────────────────────────────────────────────────
function getVideoUrl(db, matchId, time) {
  const match = db.matches.find(m => m.id === matchId);
  if (!match || !time) return null;
  const [min, sec] = time.split(':').map(Number);
  const secs = Math.max(0, (min * 60 + (sec || 0)) - 1);
  if (match.vimeoId)   return `https://vimeo.com/${match.vimeoId}#t=${secs}s`;
  if (match.youtubeId) return `https://www.youtube.com/watch?v=${match.youtubeId}&t=${secs}s`;
  return null;
}

const TYPE_EMOJI = { bona: '✅', dolenta: '❌', clip: '🎬', tactica: '🧠' };

// ── Calcula moments retransmissio on apareix el jugador ───────────
function calcPlayerMoments(db, playerName) {
  const moments = [];
  db.matches.forEach((match, matchIdx) => {
    (match.events?.retransmissio || []).forEach(ev => {
      if ((ev.players || []).includes(playerName)) {
        const parts = (ev.time || '0:0').split(':').map(Number);
        const evSecs = parts[0] * 60 + (parts[1] || 0);
        moments.push({
          ...ev,
          matchId: match.id,
          jornada: match.jornada,
          opponent: match.opponent,
          sortKey: matchIdx * 1000000 + evSecs,
        });
      }
    });
  });
  return moments.sort((a, b) => a.sortKey - b.sortKey);
}

// ── Calcula top duos del jugador (minuts compartits) ──────────────
function calcPlayerDuos(db, playerName) {
  const partnerSecs = {};
  db.matches.forEach(match => {
    const subs = match.events?.substitutions || [];
    if (subs.length < 2) return;
    for (let i = 0; i < subs.length - 1; i++) {
      const cur  = subs[i];
      const next = subs[i + 1];
      const t1 = cur.time.split(':').map(Number).reduce((a,v,j)=>j===0?a+v*60:a+v, 0);
      const t2 = next.time.split(':').map(Number).reduce((a,v,j)=>j===0?a+v*60:a+v, 0);
      const secs = t2 - t1;
      if (secs <= 0) continue;
      const players = (cur.onPitch || []).filter(p => p !== cur.goalkeeper);
      if (!players.includes(playerName)) continue;
      players.forEach(p => {
        if (p !== playerName) partnerSecs[p] = (partnerSecs[p] || 0) + secs;
      });
    }
  });
  return Object.entries(partnerSecs)
    .map(([name, secs]) => ({ name, secs }))
    .sort((a, b) => b.secs - a.secs)
    .slice(0, 3);
}

// ── Configuració visual per posició ──────────────────────────────
const POS_CONFIG = {
  'Porter':      { gradient: 'from-amber-900 via-yellow-800 to-amber-950', accent: '#F59E0B', badge: 'GK', emoji: '🧤' },
  'Defensa':     { gradient: 'from-blue-900 via-blue-800 to-blue-950',    accent: '#3B82F6', badge: 'DEF', emoji: '🛡️' },
  'Migcampista': { gradient: 'from-emerald-900 via-green-800 to-emerald-950', accent: '#10B981', badge: 'MIG', emoji: '⚙️' },
  'Davanter':    { gradient: 'from-red-900 via-rose-800 to-red-950',      accent: '#EF4444', badge: 'DAV', emoji: '⚽' },
  'Polivalent':  { gradient: 'from-purple-900 via-violet-800 to-purple-950', accent: '#A78BFA', badge: 'POL', emoji: '⭐' },
};

// El rol que es veu a la plantilla surt de les notes (atac / defensa), no de la posició fixa del jugador:
// "Davanter" o "Defensa" segons la nota més alta; "Polivalent" només si les dues notes són bones i semblants (o si abans era migcampista i encara no té nota).
// El rol original es guarda a _posOriginal (per a l'edició i la pissarra tàctica).
function rolDe(player, db) {
  if (!player) return player;
  if (player.position === 'Porter') return { ...player, _posOriginal: player.position };
  const rol = buildRatings(db)[player.name]?.rol;
  return { ...player, _posOriginal: player.position, position: rol || (player.position === 'Migcampista' ? 'Polivalent' : player.position) };
}

// ── Calcula rating 0-99 ───────────────────────────────────────────
// Jugadors de camp: src/rating.js (per 50 min, comparat amb la plantilla). Porter: fórmula pròpia, a part.
function calcRating(player, stats, db) {
  const isGK = player.position === 'Porter';
  if (!isGK) return buildRatings(db)[player.name]?.rating ?? null;
  const goals    = stats.topScorers.find(([n])=>n===player.name)?.[1] || 0;
  const assists  = stats.topAssists.find(([n])=>n===player.name)?.[1] || 0;
  const minSecs  = stats.totalMinutes.find(([n])=>n===player.name)?.[1] || 0;
  const conceded = stats.goalsAgainst.find(([n])=>n===player.name)?.[1] || 0;
  const saves    = stats.saves.find(([n])=>n===player.name)?.[1] || 0;
  const gf       = stats.goalsFor.find(([n])=>n===player.name)?.[1] || 0;
  const ga       = stats.goalsAgainst.find(([n])=>n===player.name)?.[1] || 0;
  const mins     = minSecs / 60;

  let base = 60;
  if (isGK) {
    // Les aturades pesen més que els gols encaixats: un porter que fa paradones no pot sortir malparat
    base += 2;
    base += Math.min(saves * 3, 24);
    base -= Math.min(conceded * 0.6, 10);
    base += Math.min(mins / 10, 8);
    if (saves + conceded > 0) base += (saves / (saves + conceded)) * 10;
  } else {
    base += Math.min(goals * 6, 18);
    base += Math.min(assists * 4, 12);
    base += Math.min(gf * 0.8, 8);
    base -= Math.min(ga * 0.5, 8);
    base += Math.min(mins / 10, 6);
  }
  return Math.min(99, Math.max(50, Math.round(base)));
}

// ── Color del rating ──────────────────────────────────────────────
function ratingColor(r) {
  if (r == null) return '#6B7280';
  if (r >= 85) return '#FFD700';
  if (r >= 75) return '#C0C0C0';
  if (r >= 65) return '#CD7F32';
  return '#9CA3AF';
}

// Marc de la carta segons la valoració: or, plata, bronze o res
function cardTier(r) {
  if (r == null) return null;
  if (r >= 85) return { color: '#FFD700', glow: 'rgba(255,215,0,0.35)', shine: true };
  if (r >= 75) return { color: '#C8CCD2', glow: 'rgba(200,204,210,0.22)', shine: false };
  if (r >= 65) return { color: '#CD7F32', glow: 'rgba(205,127,50,0.20)', shine: false };
  return null;
}

// ── Mini barres de stats ──────────────────────────────────────────
function StatBar({ label, value, max, color }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="text-[9px] font-bold w-6 text-right shrink-0" style={{color: 'rgba(255,255,255,0.4)'}}>{label}</span>
      <div className="flex-1 h-1.5 rounded-full" style={{background:'rgba(255,255,255,0.08)'}}>
        <div className="h-full rounded-full transition-all duration-700" style={{width:`${pct}%`, background: color}}/>
      </div>
      <span className="text-[9px] font-black w-4 shrink-0" style={{color:'rgba(255,255,255,0.7)'}}>{value}</span>
    </div>
  );
}

// ── Mini avatar ───────────────────────────────────────────────────
function PlayerAvatar({ name, size = 36, db }) {
  const pl = db.roster.find(r => r.name === name);
  if (pl?.photo) return (
    <div className="rounded-full overflow-hidden shrink-0" style={{width:size, height:size, border:'2px solid rgba(255,255,255,0.12)'}}>
      <img src={`${BASE}${pl.photo}`} alt={name} className="w-full h-full object-cover object-top"/>
    </div>
  );
  return (
    <div className="rounded-full shrink-0 flex items-center justify-center font-black"
      style={{width:size, height:size, background:'rgba(229,192,123,0.12)', color:'#E5C07B',
        border:'2px solid rgba(229,192,123,0.2)', fontSize: size * 0.32}}>
      {pl?.number || name[0]}
    </div>
  );
}

// ── Targeta carta ─────────────────────────────────────────────────
function PlayerCard({ player, stats, onClick, db }) {
  const [flipped,  setFlipped]  = useState(false);
  const [hovered,  setHovered]  = useState(false);
  const pos = POS_CONFIG[player.position] || POS_CONFIG['Migcampista'];
  const rating = useMemo(() => calcRating(player, stats, db), [player, stats, db]);
  const rColor = ratingColor(rating);
  const goals    = stats.topScorers.find(([n])=>n===player.name)?.[1] || 0;
  const assists  = stats.topAssists.find(([n])=>n===player.name)?.[1] || 0;
  const minSecs  = stats.totalMinutes.find(([n])=>n===player.name)?.[1] || 0;
  const gf       = stats.goalsFor.find(([n])=>n===player.name)?.[1] || 0;
  const ga       = stats.goalsAgainst.find(([n])=>n===player.name)?.[1] || 0;
  const conceded = stats.goalsAgainst.find(([n])=>n===player.name)?.[1] || 0;
  const saves    = stats.saves.find(([n])=>n===player.name)?.[1] || 0;
  const isGK     = player.position === 'Porter';

  const maxGoals   = Math.max(...db.roster.map(p => stats.topScorers.find(([n])=>n===p.name)?.[1]||0), 1);
  const maxAssists = Math.max(...db.roster.map(p => stats.topAssists.find(([n])=>n===p.name)?.[1]||0), 1);
  const maxGF      = Math.max(...db.roster.map(p => stats.goalsFor.find(([n])=>n===p.name)?.[1]||0), 1);
  const maxGA      = Math.max(...db.roster.map(p => stats.goalsAgainst.find(([n])=>n===p.name)?.[1]||0), 1);
  const maxMin     = Math.max(...db.roster.map(p => stats.totalMinutes.find(([n])=>n===p.name)?.[1]||0), 1);
  const isInjured  = player.status === 'lesionat';
  const tier       = cardTier(rating);
  const topScorer  = !isGK && goals > 0 && goals === maxGoals;

  return (
    <div className="relative cursor-pointer select-none group"
      style={{perspective: '1000px', aspectRatio: '2/3', filter: isInjured ? 'saturate(0.55)' : 'none'}}
      onClick={() => setFlipped(f => !f)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}>

      {isInjured && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 text-base leading-none"
          title="Lesionat" style={{filter:'saturate(1)'}}>
          🩹
        </div>
      )}

      <div className="absolute inset-0 transition-transform duration-500"
        style={{transformStyle:'preserve-3d', WebkitTransformStyle:'preserve-3d', transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)'}}>

        {/* ── CARA FRONTAL ── */}
        <div className="absolute inset-0 rounded-2xl overflow-hidden shadow-2xl"
          style={{backfaceVisibility:'hidden', WebkitBackfaceVisibility:'hidden', background: '#0a0a0a', pointerEvents: flipped ? 'none' : 'auto',
            boxShadow: flipped ? 'none' : tier
              ? `0 20px 60px rgba(0,0,0,0.7), 0 0 0 1.5px ${tier.color}, 0 0 26px ${tier.glow}, inset 0 1px 0 rgba(255,255,255,0.1)`
              : `0 20px 60px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.06), inset 0 1px 0 rgba(255,255,255,0.08)`}}>

          <div className={`absolute inset-0 bg-gradient-to-b ${pos.gradient} opacity-40`}/>
          <div className="absolute inset-0 opacity-5"
            style={{backgroundImage:'radial-gradient(circle at 50% 0%, white 1px, transparent 1px)', backgroundSize:'20px 20px'}}/>

          {player.photo ? (
            <img
              src={`${BASE}${hovered && player.photoCel ? player.photoCel : player.photo}`}
              alt={player.name}
              className="absolute inset-0 w-full h-full object-cover object-top transition-all duration-500"
              style={{transform: hovered && !player.photoCel ? 'scale(1.05)' : 'scale(1)'}}/>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-6xl mb-2 opacity-20">{pos.emoji}</div>
              <div className="text-4xl font-black" style={{color:'rgba(255,255,255,0.08)'}}>{player.number ?? '—'}</div>
            </div>
          )}

          <div className="absolute bottom-0 left-0 right-0" style={{
            height:'65%',
            background:'linear-gradient(to top, rgba(0,0,0,0.97) 0%, rgba(0,0,0,0.8) 40%, transparent 100%)'
          }}/>

          {tier?.shine && (
            <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden rounded-2xl">
              <div className="absolute inset-y-0 w-1/3 animate-card-shine"
                style={{ background: 'linear-gradient(105deg, transparent, rgba(255,235,150,0.22), transparent)' }}/>
            </div>
          )}

          <div className="absolute top-3 left-3 flex flex-col items-center">
            <div className="text-2xl font-black leading-none" style={{color: rColor, textShadow:`0 0 20px ${rColor}60`}}>
              {rating ?? "—"}
            </div>
            <div className="text-[8px] font-bold mt-0.5" style={{color: pos.accent}}>{pos.badge}</div>
          </div>

          <div className="absolute top-3 right-3 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black"
            style={{background:'rgba(0,0,0,0.6)', color:'rgba(255,255,255,0.7)', border:'1px solid rgba(255,255,255,0.1)'}}>
            {player.number ?? '—'}
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-3">
            {topScorer && (
              <div className="inline-block mb-1.5 px-2 py-0.5 rounded-full text-[8px] font-black tracking-wider whitespace-nowrap"
                style={{ background: 'linear-gradient(90deg, #C0392B, #E5C07B)', color: '#000', boxShadow: '0 2px 10px rgba(192,57,43,0.5)' }}>
                ⚽ MÀXIM GOLEJADOR
              </div>
            )}
            <div className="text-base font-black tracking-wider leading-none mb-0.5 truncate" style={{color: pos.accent}}>
              {player.shirtName || player.name.toUpperCase()}
            </div>
            <div className="text-[10px] font-medium mb-3 truncate" style={{color:'rgba(255,255,255,0.35)'}}>
              {player.name}
            </div>

            <div className="grid grid-cols-3 gap-0 border-t" style={{borderColor:'rgba(255,255,255,0.07)'}}>
              {(isGK ? [
                {v: saves||0, l:'PAR'},
                {v: conceded||0, l:'GC'},
                {v: `${Math.floor(minSecs/60)}'`, l:'MIN'},
              ] : [
                {v: goals, l:'GOL'},
                {v: assists, l:'ASS'},
                {v: `${Math.floor(minSecs/60)}'`, l:'MIN'},
              ]).map(({v,l},i) => (
                <div key={l} className="flex flex-col items-center py-1.5" style={{
                  borderRight: i<2 ? '1px solid rgba(255,255,255,0.07)' : 'none'
                }}>
                  <span className="text-sm font-black leading-none" style={{color:'rgba(255,255,255,0.9)'}}>{v}</span>
                  <span className="text-[8px] mt-0.5 font-bold" style={{color:'rgba(255,255,255,0.3)'}}>{l}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
            <div className="text-[10px] font-bold px-2.5 py-1 rounded-full"
              style={{background:'rgba(0,0,0,0.7)', color:'rgba(255,255,255,0.5)', border:'1px solid rgba(255,255,255,0.1)'}}>
              ↻ girar
            </div>
          </div>
        </div>

        {/* ── CARA POSTERIOR ── */}
        <div className="absolute inset-0 rounded-2xl shadow-2xl flex flex-col"
          style={{backfaceVisibility:'hidden', WebkitBackfaceVisibility:'hidden', transform:'rotateY(180deg)', WebkitTransform:'rotateY(180deg)', pointerEvents: flipped ? 'auto' : 'none',
            background:'#0f0f0f',
            boxShadow:'0 20px 60px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.06)'}}>

          <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl" style={{background: pos.accent}}/>

          {/* Contingut scrollable */}
          <div className="flex-1 overflow-y-auto p-4 pb-2">
            <div className="flex items-start justify-between mb-3 mt-1">
              <div>
                <div className="text-sm font-black truncate" style={{color: pos.accent}}>{player.shirtName}</div>
                <div className="text-[9px]" style={{color:'rgba(255,255,255,0.3)'}}>{player.position}</div>
              </div>
              <div className="text-3xl font-black" style={{color:'rgba(255,255,255,0.06)'}}>{player.number ?? '—'}</div>
            </div>

            <div className="flex items-center gap-3 mb-4 p-3 rounded-xl" style={{background:'rgba(255,255,255,0.04)'}}>
              <div className="text-4xl font-black" style={{color: rColor, textShadow:`0 0 30px ${rColor}50`}}>{rating ?? "—"}</div>
              <div>
                <div className="text-[9px] font-bold" style={{color:'rgba(255,255,255,0.4)'}}>RATING</div>
                <div className="flex gap-0.5 mt-1">
                  {[...Array(5)].map((_,i) => (
                    <div key={i} className="w-4 h-1 rounded-full" style={{
                      background: i < Math.ceil(((rating-50)/49)*5) ? rColor : 'rgba(255,255,255,0.1)'
                    }}/>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {isGK ? <>
                <StatBar label="PAR" value={saves||0}   max={10}    color="#10B981"/>
                <StatBar label="GC"  value={conceded||0} max={15}   color="#EF4444"/>
                <StatBar label="MIN" value={Math.floor(minSecs/60)} max={Math.floor(maxMin/60)} color={pos.accent}/>
              </> : <>
                <StatBar label="GOL" value={goals}   max={maxGoals}   color="#F59E0B"/>
                <StatBar label="ASS" value={assists} max={maxAssists} color="#61AFEF"/>
                <StatBar label="GF"  value={gf}      max={maxGF}      color="#10B981"/>
                <StatBar label="GC"  value={ga}      max={maxGA}      color="#EF4444"/>
                <StatBar label="MIN" value={Math.floor(minSecs/60)} max={Math.floor(maxMin/60)} color={pos.accent}/>
              </>}
            </div>
          </div>

          {/* Botó sempre visible a baix */}
          <div className="p-3 shrink-0">
            <button
              onClick={(e) => { e.stopPropagation(); onClick(); }}
              className="w-full py-2.5 rounded-xl text-xs font-black tracking-wider transition-all active:opacity-70"
              style={{background: pos.accent, color:'#000'}}>
              VEURE PERFIL →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Perfil complet (modal) ────────────────────────────────────────
// Evolució del jugador: una columna per jornada de la temporada, també les
// que no ha jugat. Minuts en barra (escala comuna: la barra plena és el partit
// més llarg) i a sota, alineats, gols, assistències i xuts: són recomptes de
// 0–3 i en una taula es llegeixen millor que en una segona escala.
const GOLD = '#E5C07B', GK_GREEN = '#10B981';

function PlayerTrend({ player, db, format }) {
  const rows = useMemo(() => db.matches.map(match => {
    const { totals, finalTime } = calcMatchStats(match, format);
    const gk = (calcGoalkeeperStints(match, format)[player.name] || []).reduce((a, s) => a + (s.end - s.start + (s.bonus || 0)), 0);
    const goals = match.events?.goals || [];
    const shots = match.shots?.[player.name] || [];
    return {
      match, finalTime: finalTime || 0,
      camp: totals[player.name] || 0, gk,
      gols: goals.filter(g => g.type === 'favor' && g.scorer === player.name).length,
      ass:  goals.filter(g => g.type === 'favor' && g.assist === player.name).length,
      xuts: shots.length, aPorta: shots.filter(s => s.onTarget).length,
    };
  }), [db, player.name, format]);

  const scale = Math.max(...rows.map(r => r.finalTime), 1);
  const hasGk = rows.some(r => r.gk > 0);
  const lastPlayed = rows.map((r, i) => (r.camp + r.gk > 0 ? i : -1)).filter(i => i >= 0).pop() ?? rows.length - 1;
  const [active, setActive] = useState(lastPlayed);
  const r = rows[active];
  const H = 72;
  // Tailwind no genera classes muntades amb variables: la graella va en línia
  const grid = { display: 'grid', gridTemplateColumns: `52px repeat(${rows.length}, minmax(0, 1fr))`, columnGap: 6 };
  const cell = (v, played) => !played ? '—' : v > 0 ? v : '·';

  return (
    <div>
      <div className="flex items-baseline justify-between mb-3">
        <p className="text-[10px] text-gray-600 uppercase tracking-wider font-semibold">📈 Jornada a jornada</p>
        {hasGk && (
          <span className="flex gap-3 text-[9px] text-gray-500">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block" style={{ background: GOLD }}/>Camp</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block" style={{ background: GK_GREEN }}/>Porter</span>
          </span>
        )}
      </div>

      <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
        {/* Barres de minuts */}
        <div className="items-end" style={{ ...grid, height: H }}>
          <span className="text-[9px] text-gray-600 self-center">Minuts</span>
          {rows.map((row, i) => {
            const played = row.camp + row.gk > 0;
            const hC = (row.camp / scale) * H, hG = (row.gk / scale) * H;
            return (
              <button key={row.match.id} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}
                aria-label={`${row.match.jornada}: ${formatTime(row.camp + row.gk)}`}
                className="h-full flex flex-col justify-end items-stretch rounded-t-[4px] relative"
                style={{ background: i === active ? 'rgba(255,255,255,0.05)' : 'transparent' }}>
                {played ? <>
                  {hG > 0 && <div style={{ height: hG, background: GK_GREEN, borderRadius: hC > 0 ? '4px 4px 0 0' : '4px 4px 0 0', marginBottom: hC > 0 ? 2 : 0 }}/>}
                  {hC > 0 && <div style={{ height: hC, background: GOLD, opacity: i === active ? 1 : 0.75, borderRadius: hG > 0 ? 0 : '4px 4px 0 0' }}/>}
                </> : <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.12)' }}/>}
              </button>
            );
          })}
        </div>

        {/* Recomptes alineats amb les barres */}
        <div className="mt-1.5 space-y-0.5">
          {[['J', null], ['Gols', 'gols'], ['Assist.', 'ass'], ['Xuts', 'xuts']].map(([label, key]) => (
            <div key={label} className="text-center" style={grid}>
              <span className="text-[9px] text-gray-600 text-left">{key ? label : ''}</span>
              {rows.map((row, i) => {
                const played = row.camp + row.gk > 0;
                const v = key ? cell(row[key], played) : row.match.jornada.replace('Jornada ', 'J');
                return (
                  <span key={row.match.id} onMouseEnter={() => setActive(i)}
                    className={`text-[11px] font-mono leading-5 ${!key ? 'text-gray-500 text-[10px]'
                      : typeof v === 'number' ? 'text-white font-black' : 'text-gray-700'} ${i === active ? 'bg-white/5 rounded' : ''}`}>
                    {v}
                  </span>
                );
              })}
            </div>
          ))}
        </div>

        {/* Lectura de la jornada triada: toc o ratolí */}
        {r && (
          <p className="mt-2 pt-2 text-[11px] text-gray-400 leading-snug" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <b className="text-white">{r.match.jornada.replace('Jornada ', 'J')} · {r.match.opponent}</b>
            <span className="text-gray-600"> ({r.match.result})</span>
            {r.camp + r.gk > 0 ? <>
              {' · '}{formatTime(r.camp)} al camp{r.gk > 0 && <> + <span style={{ color: GK_GREEN }}>{formatTime(r.gk)} porter</span></>}
              {r.xuts > 0 && <> · {r.aPorta}/{r.xuts} xuts a porta</>}
            </> : <span className="text-gray-600"> · no va jugar</span>}
          </p>
        )}
      </div>
    </div>
  );
}

function PlayerProfile({ player, stats, onClose, db, format }) {
  const [activeTab, setActiveTab] = useState('stats');

  // Edició jugador
  const [editData, setEditData] = useState({
    name:      player.name,
    number:    player.number,
    shirtName: player.shirtName || '',
    position:  player._posOriginal || player.position  || 'Migcampista',
    photo:     player.photo     || '',
    photoCel:  player.photoCel  || '',
  });
  const pos = POS_CONFIG[player.position] || POS_CONFIG['Migcampista'];
  const isGK = player.position === 'Porter';
  const rating = calcRating(player, stats, db);
  const rColor = ratingColor(rating);

  const goals    = stats.topScorers.find(([n])=>n===player.name)?.[1] || 0;
  const assists  = stats.topAssists.find(([n])=>n===player.name)?.[1] || 0;
  const minSecs  = stats.totalMinutes.find(([n])=>n===player.name)?.[1] || 0;
  const conceded = stats.goalsAgainst.find(([n])=>n===player.name)?.[1] || 0;
  const saves    = stats.saves.find(([n])=>n===player.name)?.[1] || 0;
  const gf       = stats.goalsFor.find(([n])=>n===player.name)?.[1] || 0;
  const ga       = stats.goalsAgainst.find(([n])=>n===player.name)?.[1] || 0;

  // Minuts de camp (sense porter)
  const campSecs = stats.minutesCamp?.find?.(([n])=>n===player.name)?.[1] || 0;
  // Minuts de porter
  const gkSecs   = stats.minutesPorter?.find?.(([n])=>n===player.name)?.[1] || 0;

  const scoredGoals = db.matches.flatMap(m =>
    (m.events?.goals||[]).filter(g=>g.type==='favor'&&g.scorer===player.name)
    .map(g=>({...g, matchId:m.id, jornada:m.jornada, opponent:m.opponent}))
  );
  const assistedGoals = db.matches.flatMap(m =>
    (m.events?.goals||[]).filter(g=>g.type==='favor'&&g.assist===player.name)
    .map(g=>({...g, matchId:m.id, jornada:m.jornada, opponent:m.opponent}))
  );

  // Minuts per jornada
  const minutesByMatch = db.matches.map(match => {
    const { totals } = calcMatchStats(match, format);
    const gkStints = calcGoalkeeperStints(match, format);
    const campSecsM = totals[player.name] || 0;
    const gkSecsM   = (gkStints[player.name]||[]).reduce((a,s)=>a+(s.end-s.start+(s.bonus||0)),0);
    return { match, campSecs: campSecsM, gkSecs: gkSecsM };
  }).filter(r => r.campSecs > 0 || r.gkSecs > 0);

  // Stats avançades
  const goalsPerNinety = minSecs > 0 ? ((goals / minSecs) * 50 * 60).toFixed(2) : '0.00';
  const savesPerNinety = gkSecs > 0 ? ((saves / gkSecs) * 50 * 60).toFixed(1) : '0.0';
  const defEff = campSecs > 0 ? (ga / (campSecs / 60 / 20)).toFixed(2) : '0.00'; // gols encaixats per 20 min al camp

  // Moments
  const moments = useMemo(() => calcPlayerMoments(db, player.name), [db, player.name]);

  // Duos
  const duos = useMemo(() => calcPlayerDuos(db, player.name), [db, player.name]);

  const TABS = [
    { id: 'stats',   label: 'Stats'    },
    { id: 'moments', label: 'Moments'  },
    { id: 'duos',    label: 'Duos'     },
    { id: 'editar',  label: 'Editar'   },
  ];

  return (
    <div className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center p-0 sm:p-4 sm:pt-16"
      style={{background:'rgba(0,0,0,0.92)'}} onClick={onClose}>
      <div className="relative w-full sm:max-w-3xl sm:rounded-2xl rounded-t-3xl overflow-hidden flex flex-col sm:flex-row"
        style={{background:'#0f0f0f', border:'1px solid rgba(255,255,255,0.07)',
          height:'92vh', maxHeight:'calc(92vh - 4rem)'}}
        onClick={e=>e.stopPropagation()}>

        {/* ── Indicador drag mòbil ── */}
        <div className="sm:hidden absolute top-2 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full z-10"
          style={{background:'rgba(255,255,255,0.15)'}}/>

        {/* ── Panell esquerre: Hero (columna a desktop, header a mòbil) ── */}
        <div className={`relative sm:w-56 sm:shrink-0 h-52 sm:h-auto overflow-hidden bg-gradient-to-b ${pos.gradient}`}>
          <div className="absolute inset-0 opacity-60" style={{background:`linear-gradient(160deg, transparent 40%, #0f0f0f 100%)`}}/>
          {player.photo
            ? <img src={`${BASE}${player.photo}`} alt={player.name} className="absolute inset-0 w-full h-full object-cover object-top"/>
            : <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-9xl font-black" style={{color:'rgba(255,255,255,0.06)'}}>{player.number}</div>
              </div>
          }
          {/* Gradient bottom per mòbil */}
          <div className="sm:hidden absolute inset-0" style={{background:'linear-gradient(to top, #0f0f0f 0%, rgba(15,15,15,0.3) 60%, transparent 100%)'}}/>
          {/* Gradient dreta per desktop */}
          <div className="hidden sm:block absolute inset-0" style={{background:'linear-gradient(to right, transparent 60%, #0f0f0f 100%)'}}/>

          {/* Rating badge */}
          <div className="absolute top-4 left-4 flex flex-col items-center px-3 py-2 rounded-2xl"
            style={{background:'rgba(0,0,0,0.75)', border:`1px solid ${rColor}50`, backdropFilter:'blur(12px)'}}>
            <span className="text-3xl font-black leading-none" style={{color:rColor}}>{rating ?? "—"}</span>
            <span className="text-[8px] font-bold mt-0.5" style={{color:pos.accent}}>{pos.badge}</span>
            {!isGK && rating != null && (
              <span className="text-[7px] text-gray-500 mt-1 text-center leading-tight">
                {(buildRatings(db)[player.name]?.defensaMin || 0) > 0
                  ? `defensa: ${buildRatings(db)[player.name].defensaMin} min apuntats`
                  : 'defensa: mitjana de l\'equip'}
              </span>
            )}
          </div>

          {/* Info jugador (visible a mòbil sota la foto, a desktop a baix del panel) */}
          <div className="absolute bottom-4 left-4 right-4 sm:right-2">
            <div className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{color:pos.accent}}>{player.position}</div>
            <div className="text-2xl sm:text-3xl font-black leading-none" style={{color:'white'}}>{player.shirtName}</div>
            <div className="text-sm mt-0.5" style={{color:'rgba(255,255,255,0.45)'}}>{player.name}</div>
            <div className="text-4xl font-black mt-1" style={{color:'rgba(255,255,255,0.07)'}}>#{player.number}</div>
          </div>

          <button onClick={() => goTo(`/jugades/${encodeURIComponent(player.name)}`)}
            className="absolute top-4 right-4 flex items-center gap-1.5 h-11 px-4 rounded-full text-sm font-bold"
            style={{background:'#E5C07B', color:'#121212'}}>
            <Play size={16} fill="#121212"/> Jugades
          </button>
        </div>

        {/* ── Panell dret: Tabs + contingut ── */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">

        {/* ── Tabs + botó tancar ── */}
        <div className="flex shrink-0 items-stretch" style={{borderBottom:'1px solid rgba(255,255,255,0.06)'}}>
          {TABS.map(tab => (
            <button key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex-1 py-3 text-xs font-black uppercase tracking-widest transition-all"
              style={{
                color: activeTab === tab.id ? '#E5C07B' : 'rgba(255,255,255,0.3)',
                borderBottom: activeTab === tab.id ? '2px solid #E5C07B' : '2px solid transparent',
                background: 'transparent',
              }}>
              {tab.label}
            </button>
          ))}
          <button onClick={onClose}
            className="w-12 flex items-center justify-center shrink-0 transition-colors"
            style={{color:'rgba(255,255,255,0.25)', borderLeft:'1px solid rgba(255,255,255,0.06)'}}
            onMouseEnter={e=>e.currentTarget.style.color='rgba(255,255,255,0.7)'}
            onMouseLeave={e=>e.currentTarget.style.color='rgba(255,255,255,0.25)'}>
            ✕
          </button>
        </div>

        {/* ── Contingut tabs ── */}
        <div className="flex-1 overflow-y-auto">

          {/* ─── TAB: STATS ─── */}
          {activeTab === 'stats' && (
            <div className="p-5 space-y-5"
              style={{animation:'fadeIn 0.2s ease'}}>

              {/* Stats principals */}
              <div className="grid grid-cols-4 gap-2">
                {(isGK ? [
                  {v:saves||0, l:'Aturades', c:'#10B981'},
                  {v:conceded||0, l:'Gols encaixats', c:'#EF4444'},
                  {v:`${Math.floor(minSecs/60)}'`, l:'Minuts', c:pos.accent},
                  {v:gf, l:'A favor (camp)', c:'#61AFEF'},
                ] : [
                  {v:goals, l:'Gols', c:'#F59E0B'},
                  {v:assists, l:'Assist.', c:'#61AFEF'},
                  {v:`${Math.floor(minSecs/60)}'`, l:'Minuts', c:pos.accent},
                  {v:gf, l:'A favor', c:'#10B981'},
                ]).map(({v,l,c}) => (
                  <div key={l} className="rounded-xl p-3 text-center" style={{background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.06)'}}>
                    <div className="text-xl font-black" style={{color:c}}>{v}</div>
                    <div className="text-[9px] mt-0.5 leading-tight" style={{color:'rgba(255,255,255,0.35)'}}>{l}</div>
                  </div>
                ))}
              </div>

              {/* Per què aquesta nota */}
              {!isGK && buildRatings(db)[player.name]?.rating != null && (() => {
                const ex = buildRatings(db)[player.name].explica;
                const BLOCS = {
                  atac:    { nom: 'Atac',    icona: '⚽', color: '#F59E0B', frase: 'Gols, assistències, tirs i passes clau.' },
                  defensa: { nom: 'Defensa', icona: '🛡️', color: '#61AFEF', frase: 'Robatoris, recuperacions, talls, pressions i salvades.' },
                  equip:   { nom: 'Equip',   icona: '🤝', color: '#10B981', frase: 'Gols a favor menys gols en contra mentre ell és al camp. Compta a les dues notes.' },
                };
                // Diferència respecte a la mitjana, en proporció a la mida de la mitjana (també funciona amb mitjanes negatives)
                const mots = (v, m) => { const r = (v - m) / Math.max(Math.abs(m), 0.3);
                  return r > 0.5 ? ['molt per sobre', '#10B981'] : r > 0.1 ? ['per sobre', '#10B981']
                    : r < -0.5 ? ['molt per sota', '#EF4444'] : r < -0.1 ? ['per sota', '#EF4444'] : ['a la mitjana', '#9CA3AF']; };
                const dalt = ex.notes.atac >= ex.notes.defensa ? 'atac' : 'defensa';
                const suma = (k) => (
                  <div className="flex items-center gap-1.5 flex-wrap text-xs font-black">
                    <span className="px-2 py-1 rounded-lg" style={{background:'rgba(255,255,255,0.07)', color:'#D1D5DB'}}>70 <span className="font-normal text-[9px] text-gray-500">jugador mitjà</span></span>
                    {[k, 'equip'].map(b => (
                      <React.Fragment key={b}>
                        <span className="text-gray-600">{ex.punts[b] >= 0 ? '+' : '−'}</span>
                        <span className="px-2 py-1 rounded-lg" style={{background:`${BLOCS[b].color}22`, color:BLOCS[b].color}}>{Math.abs(ex.punts[b]).toFixed(1)} <span className="font-normal text-[9px]">{BLOCS[b].nom.toLowerCase()}</span></span>
                      </React.Fragment>
                    ))}
                    <span className="text-gray-600">=</span>
                    <span className="px-2.5 py-1 rounded-lg text-base" style={{background: k === dalt ? '#E5C07B' : 'rgba(255,255,255,0.1)', color: k === dalt ? '#1a1a1a' : '#D1D5DB'}}>{ex.notes[k]}</span>
                  </div>);
                return (
                  <div className="rounded-xl p-4" style={{background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.06)'}}>
                    <p className="text-[10px] text-gray-600 uppercase tracking-wider font-semibold mb-3">🧮 Per què aquesta nota</p>
                    <p className="text-[11px] text-gray-300 mb-3 leading-relaxed">Cada jugador té <b>dues notes</b>, una d'<b style={{color:'#F59E0B'}}>atac</b> i una de <b style={{color:'#61AFEF'}}>defensa</b>. A la targeta surt la <b className="text-[#E5C07B]">més alta</b> ({rating}, de {dalt === 'atac' ? 'atac' : 'defensa'}), i d'aquí surt el rol: <b style={{color: POS_CONFIG[player.position]?.accent}}>{player.position}</b>{player.position === 'Polivalent' ? ' (les dues notes són bones i semblants: rendeix igual en atac i en defensa)' : ''}.</p>

                    {['atac', 'defensa'].map(k => (
                      <div key={k} className="mb-2 rounded-lg p-2.5" style={{background: k === dalt ? 'rgba(229,192,123,0.07)' : 'rgba(0,0,0,0.2)', border: k === dalt ? '1px solid rgba(229,192,123,0.3)' : '1px solid transparent'}}>
                        <div className="text-[10px] font-bold mb-1.5" style={{color:BLOCS[k].color}}>{BLOCS[k].icona} Nota d'{k === 'atac' ? 'atac' : 'defensa'}{k === dalt ? ' · la que es veu' : ''}</div>
                        {suma(k)}
                      </div>
                    ))}
                    <p className="text-[10px] text-gray-500 mb-4">Tothom parteix de 70 (la mitjana de la plantilla). Cada tros suma si estàs per sobre de la resta i resta si estàs per sota. La nota d'atac és el {Math.round(ex.pesos.atac * 100)} % atac + el {Math.round(ex.pesos.equip * 100)} % equip; la de defensa, el {Math.round(ex.pesos.defensa * 100)} % defensa + el {Math.round(ex.pesos.equip * 100)} % equip{ex.confDef < 1 ? ' (la defensa encara pesa poc: hi ha pocs partits apuntats)' : ''}.</p>

                    {['atac', 'defensa', 'equip'].map(k => {
                      const B = BLOCS[k], p = ex.punts[k];
                      return (
                        <div key={k} className="mb-3 last:mb-0 rounded-lg p-3" style={{background:'rgba(0,0,0,0.25)', borderLeft:`3px solid ${B.color}`}}>
                          <div className="flex justify-between items-baseline">
                            <span className="text-xs font-black" style={{color:B.color}}>{B.icona} {B.nom}</span>
                            <span className="text-xs font-black" style={{color: p > 0.05 ? '#10B981' : p < -0.05 ? '#EF4444' : '#9CA3AF'}}>{p > 0 ? '+' : p < 0 ? '−' : ''}{Math.abs(p).toFixed(1)} punts</span>
                          </div>
                          <p className="text-[10px] text-gray-500">{B.frase}</p>
                          {k === 'defensa' && !ex.defensaApuntada && <p className="text-[10px] text-gray-400 mt-1">No hi ha defensa apuntada d'ell: compta com la mitjana de l'equip (0 punts).</p>}
                          {(k === 'atac' || (k === 'defensa' && ex.defensaApuntada)) && (
                            <div className="mt-2 mb-1 rounded-md p-2" style={{background:'rgba(255,255,255,0.03)'}}>
                              <p className="text-[9px] text-gray-500 mb-1">Què ha fet. Cada acció val uns <b>gols equivalents</b> (1 gol = 1) i es sumen tots en un sol saco, per 50 min. A la dreta, els <b>punts de nota</b> que aporta cada acció respecte a la mitjana de l'equip. No cal fer de tot: només suma el que fas.</p>
                              {ex.detall[k].map(d => { const nom = d.nom || defenseType(d.key)?.label; const col = d.nom ? B.color : defenseType(d.key)?.color; const [m, c] = mots(d.v, d.m); return (
                                <div key={d.key} className="flex justify-between items-center gap-2 text-[10px] mt-1">
                                  <span style={{color: col}}><b>{d.n}</b> × {nom} <span className="text-gray-600">· val {d.pes}</span></span>
                                  <span className="text-right"><b className="text-gray-200">{d.v}</b> <span className="text-gray-600">vs {d.m}</span> <b style={{color:c}}>· {m}</b> <b className="inline-block w-12" style={{color: d.pts >= 0 ? '#10B981' : '#EF4444'}}>{d.pts >= 0 ? '+' : '−'}{Math.abs(d.pts).toFixed(1)}</b></span>
                                </div>); })}
                              {(() => { const sum = ex.detall[k].reduce((a, d) => a + d.pts, 0), aj = ex.punts[k] - sum; return Math.abs(aj) >= 0.05 ? (
                                <div className="flex justify-between items-center gap-2 text-[10px] mt-1">
                                  <span className="text-gray-500">Ajust per pocs minuts jugats</span>
                                  <b className="inline-block w-12 text-right" style={{color: aj >= 0 ? '#10B981' : '#EF4444'}}>{aj >= 0 ? '+' : '−'}{Math.abs(aj).toFixed(1)}</b>
                                </div>) : null; })()}
                              {(() => { const t = ex.sac[k]; const [m, c] = mots(t.v, t.m); return (
                                <div className="flex justify-between items-center gap-2 text-[10px] mt-2 pt-2" style={{borderTop:'1px solid rgba(255,255,255,0.08)'}}>
                                  <span className="text-gray-300 font-bold">Total: gols equivalents i punts de nota</span>
                                  <span className="text-right"><b className="text-gray-100">{t.v}</b> <span className="text-gray-600">vs {t.m} de mitjana</span> <b style={{color:c}}>· {m}</b> <b className="inline-block w-12" style={{color: ex.punts[k] >= 0 ? '#10B981' : '#EF4444'}}>{ex.punts[k] >= 0 ? '+' : '−'}{Math.abs(ex.punts[k]).toFixed(1)}</b></span>
                                </div>); })()}
                            </div>
                          )}
                          {k === 'equip' && ex.mesures.filter(x => x.bloc === k).map(x => {
                            const [m, c] = mots(x.v, x.m);
                            return (
                              <div key={x.nom} className="flex justify-between items-center gap-2 text-[10px] mt-1.5">
                                <span className="text-gray-300">{x.nom}</span>
                                <span className="text-right"><b className="text-gray-200">{x.v}</b> <span className="text-gray-600">vs {x.m} de mitjana</span> <b style={{color:c}}>· {m}</b></span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                    <p className="text-[9px] text-gray-600 mt-3 leading-relaxed">Totes les xifres són "per 50 minuts jugats", així no guanya qui juga més.</p>
                  </div>
                );
              })()}

              {/* Stats avançades */}
              <div>
                <p className="text-[10px] text-gray-600 uppercase tracking-wider font-semibold mb-3">📊 Stats avançades</p>
                <div className="grid grid-cols-2 gap-2">
                  {!isGK && (
                    <div className="rounded-xl p-3" style={{background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.06)'}}>
                      <div className="text-lg font-black" style={{color:'#F59E0B'}}>{goalsPerNinety}</div>
                      <div className="text-[9px] mt-0.5" style={{color:'rgba(255,255,255,0.35)'}}>Gols per 50 min</div>
                    </div>
                  )}
                  <div className="rounded-xl p-3" style={{background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.06)'}}>
                    <div className="text-lg font-black" style={{color:'#10B981'}}>{gf}</div>
                    <div className="text-[9px] mt-0.5" style={{color:'rgba(255,255,255,0.35)'}}>Gols a favor al camp</div>
                  </div>
                  <div className="rounded-xl p-3" style={{background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.06)'}}>
                    <div className="text-lg font-black" style={{color:'#EF4444'}}>{ga}</div>
                    <div className="text-[9px] mt-0.5" style={{color:'rgba(255,255,255,0.35)'}}>Gols encaixats al camp</div>
                  </div>
                  {!isGK && (
                    <div className="rounded-xl p-3" style={{background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.06)'}}>
                      <div className="text-lg font-black" style={{color:'#61AFEF'}}>{defEff}</div>
                      <div className="text-[9px] mt-0.5" style={{color:'rgba(255,255,255,0.35)'}}>GC per 20 min al camp</div>
                    </div>
                  )}
                  {isGK && gkSecs > 0 && (
                    <div className="rounded-xl p-3" style={{background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.06)'}}>
                      <div className="text-lg font-black" style={{color:'#10B981'}}>{savesPerNinety}</div>
                      <div className="text-[9px] mt-0.5" style={{color:'rgba(255,255,255,0.35)'}}>Aturades per 50 min</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Evolució jornada a jornada */}
              {minutesByMatch.length > 0 && <PlayerTrend player={player} db={db} format={format}/>}

              {/* Gols */}
              {scoredGoals.length > 0 && (
                <div>
                  <p className="text-[10px] text-gray-600 uppercase tracking-wider font-semibold mb-2">⚽ Gols marcats</p>
                  <div className="space-y-1.5">
                    {scoredGoals.map((g,i) => {
                      const vidUrl = getVideoUrl(db, g.matchId, g.time);
                      return (
                        <div key={i} className="flex items-center gap-3 rounded-xl px-3 py-2.5"
                          style={{background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.05)'}}>
                          <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{background:'#F59E0B'}}/>
                          <div className="flex-1 min-w-0">
                            <span className="text-white text-sm font-semibold">min {g.time}</span>
                            <span className="text-gray-600 text-xs ml-2">{g.jornada} vs {g.opponent}</span>
                            {g.assist && <span className="text-gray-600 text-xs block">assist: {g.assist}</span>}
                            {g.notes && <span className="text-gray-700 text-xs block italic">{g.notes}</span>}
                          </div>
                          {vidUrl && (
                            <a href={vidUrl} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold shrink-0 transition-all hover:opacity-70"
                              style={{background:'rgba(245,158,11,0.15)', color:'#F59E0B', border:'1px solid rgba(245,158,11,0.25)'}}>
                              ▶ Veure
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Assists */}
              {assistedGoals.length > 0 && (
                <div>
                  <p className="text-[10px] text-gray-600 uppercase tracking-wider font-semibold mb-2">👟 Assistències</p>
                  <div className="space-y-1.5">
                    {assistedGoals.map((g,i) => {
                      const vidUrl = getVideoUrl(db, g.matchId, g.time);
                      return (
                        <div key={i} className="flex items-center gap-3 rounded-xl px-3 py-2.5"
                          style={{background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.05)'}}>
                          <div className="w-1.5 h-1.5 rounded-full shrink-0 bg-gray-500"/>
                          <div className="flex-1 min-w-0">
                            <span className="text-white text-sm font-semibold">min {g.time}</span>
                            <span className="text-gray-600 text-xs ml-2">{g.jornada} vs {g.opponent}</span>
                            <span className="text-gray-600 text-xs block">gol: {g.scorer}</span>
                          </div>
                          {vidUrl && (
                            <a href={vidUrl} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold shrink-0"
                              style={{background:'rgba(97,175,239,0.1)', color:'#61AFEF', border:'1px solid rgba(97,175,239,0.2)'}}>
                              ▶ Veure
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {scoredGoals.length===0 && assistedGoals.length===0 && !isGK && (
                <p className="text-gray-700 text-sm text-center py-4">Sense gols ni assists registrats</p>
              )}
            </div>
          )}

          {/* ─── TAB: MOMENTS ─── */}
          {activeTab === 'moments' && (
            <div className="p-5"
              style={{animation:'fadeIn 0.2s ease'}}>
              {moments.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-4xl mb-3">📭</div>
                  <p className="text-gray-600 text-sm">Sense moments destacats registrats</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[10px] text-gray-600 uppercase tracking-wider font-semibold mb-3">
                    {moments.length} moment{moments.length!==1?'s':''} destacat{moments.length!==1?'s':''}
                  </p>
                  {moments.map((ev, i) => {
                    const emoji = TYPE_EMOJI[ev.type] || '📌';
                    const vidUrl = ev.videoUrl || getVideoUrl(db, ev.matchId, ev.time);
                    return (
                      <div key={i} className="rounded-xl p-3"
                        style={{background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.05)'}}>
                        <div className="flex items-start gap-3">
                          <span className="text-base shrink-0 mt-0.5">{emoji}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="text-[10px] font-black px-1.5 py-0.5 rounded"
                                style={{background:'rgba(255,255,255,0.07)', color:'rgba(255,255,255,0.5)'}}>
                                {ev.jornada?.replace('Jornada ','J')} · {ev.time}
                              </span>
                              <span className="text-[10px]" style={{color:'rgba(255,255,255,0.3)'}}>
                                vs {ev.opponent}
                              </span>
                            </div>
                            <p className="text-xs leading-relaxed" style={{color:'rgba(255,255,255,0.75)'}}>
                              {ev.text}
                            </p>
                          </div>
                          {vidUrl && (
                            <a href={vidUrl} target="_blank" rel="noopener noreferrer"
                              className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-sm transition-all hover:opacity-70"
                              style={{background:'rgba(229,192,123,0.15)', color:'#E5C07B', border:'1px solid rgba(229,192,123,0.25)'}}>
                              ▶
                            </a>
                          )}
                        </div>
                        {ev.photo && (
                          <div className="mt-2 rounded-lg overflow-hidden" style={{maxHeight:'120px'}}>
                            <img src={`${BASE}${ev.photo}`} alt="" className="w-full h-full object-cover"/>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ─── TAB: DUOS ─── */}
          {activeTab === 'duos' && (
            <div className="p-5"
              style={{animation:'fadeIn 0.2s ease'}}>
              {duos.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-4xl mb-3">🤝</div>
                  <p className="text-gray-600 text-sm">Sense dades de duos disponibles</p>
                  <p className="text-gray-700 text-xs mt-1">Cal tenir partits amb substitucions registrades</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[10px] text-gray-600 uppercase tracking-wider font-semibold mb-3">
                    🤝 Duo preferit · Top 3 minuts compartits
                  </p>
                  {duos.map(({ name, secs }, i) => {
                    const partner = rolDe(db.roster.find(r => r.name === name), db);
                    const mins = Math.round(secs / 60);
                    const maxSecs = duos[0].secs;
                    const pct = (secs / maxSecs) * 100;
                    const medals = ['🥇','🥈','🥉'];
                    const partnerPos = POS_CONFIG[partner?.position] || POS_CONFIG['Migcampista'];
                    return (
                      <div key={name} className="rounded-xl p-4"
                        style={{background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.06)'}}>
                        <div className="flex items-center gap-4">
                          <span className="text-xl shrink-0">{medals[i]}</span>
                          {/* Avatars duo */}
                          <div className="flex items-center shrink-0">
                            <PlayerAvatar name={player.name} size={44} db={db}/>
                            <div className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-black z-10 -mx-1"
                              style={{background:'#E5C07B', color:'#000'}}>
                              +
                            </div>
                            <PlayerAvatar name={name} size={44} db={db}/>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="text-sm font-black" style={{color:'white'}}>
                                {partner?.shirtName || name}
                              </span>
                              <span className="text-[10px]" style={{color: partnerPos.accent}}>
                                {partner?.position}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 rounded-full overflow-hidden" style={{background:'rgba(255,255,255,0.08)'}}>
                              <div className="h-full rounded-full transition-all duration-700"
                                style={{width:`${pct}%`, background:'linear-gradient(90deg, #E5C07B, #C0392B)'}}/>
                            </div>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-[10px]" style={{color:'rgba(255,255,255,0.3)'}}>{partner?.name}</span>
                              <span className="text-[10px] font-black" style={{color:'#E5C07B'}}>{mins} min</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          {/* ─── TAB: EDITAR ─── */}
          {activeTab === 'editar' && (
            <div className="p-5 space-y-4" style={{animation:'fadeIn 0.2s ease'}}>

              <p className="text-[10px] text-gray-600 uppercase tracking-wider font-semibold">
                ✏️ Editar dades del jugador
              </p>

              {/* Camps del formulari */}
              {[
                { key: 'name',      label: 'Nom complet',  type: 'text', placeholder: 'Arnau Sentis' },
                { key: 'shirtName', label: 'Nom dorsal',   type: 'text', placeholder: 'SENTIS' },
                { key: 'number',    label: 'Dorsal',       type: 'number', placeholder: '8' },
              ].map(({ key, label, type, placeholder }) => (
                <div key={key}>
                  <label className="block text-[10px] font-bold mb-1" style={{color:'rgba(255,255,255,0.4)'}}>{label}</label>
                  <input
                    type={type}
                    value={key === 'number' ? (editData.number ?? '') : editData[key]}
                    onChange={e => setEditData(d => ({ ...d, [key]: type === 'number' ? Number(e.target.value) : e.target.value }))}
                    placeholder={placeholder}
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', color:'white'}}
                  />
                </div>
              ))}

              {/* Posició */}
              <div>
                <label className="block text-[10px] font-bold mb-1" style={{color:'rgba(255,255,255,0.4)'}}>Posició</label>
                <select
                  value={editData.position}
                  onChange={e => setEditData(d => ({ ...d, position: e.target.value }))}
                  className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                  style={{background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', color:'white'}}>
                  {['Porter','Defensa','Migcampista','Davanter'].map(p => (
                    <option key={p} value={p} style={{background:'#1a1a1a'}}>{p}</option>
                  ))}
                </select>
              </div>

              {/* Fotos */}
              {[
                { key: 'photo',    label: 'Foto perfil (ruta)', placeholder: 'players/arnau.png' },
                { key: 'photoCel', label: 'Foto cel (ruta)',    placeholder: 'players/arnau_cel.png' },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="block text-[10px] font-bold mb-1" style={{color:'rgba(255,255,255,0.4)'}}>{label}</label>
                  <input
                    type="text"
                    value={editData[key]}
                    onChange={e => setEditData(d => ({ ...d, [key]: e.target.value }))}
                    placeholder={placeholder}
                    className="w-full rounded-xl px-3 py-2 text-sm font-mono outline-none"
                    style={{background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', color:'rgba(255,255,255,0.7)'}}
                  />
                </div>
              ))}

              {/* Botó guardar — inhabilitat fins que es migri a AdminPanel (Fase 5) */}
              <button
                disabled
                title="Pendent de migració"
                className="w-full py-3 rounded-xl text-sm font-black tracking-wider cursor-not-allowed"
                style={{background:'rgba(255,255,255,0.08)', color:'rgba(255,255,255,0.35)'}}>
                🔒 Pendent de migració
              </button>
              <p className="text-[10px] text-center" style={{color:'rgba(255,255,255,0.25)'}}>
                El desat a GitHub d'aquest formulari encara escriu amb el format antic del roster.
                Es refarà juntament amb el panel d'administració.
              </p>
            </div>
          )}

        </div>
        </div>{/* fi panell dret */}
      </div>
    </div>
  );
}

// ── Component principal ───────────────────────────────────────────
export default function Squad() {
  const { db: DATABASE, format } = useSeason();
  const stats   = useMemo(() => {
    const st = calcGlobalStats(DATABASE, format);
    return { ...st, goalsFor: st.goalsForAll, goalsAgainst: st.goalsAgainstAll };
  }, [DATABASE, format]);
  const [selected, setSelected] = useState(null);
  const [filter, setFilter]     = useState('all');
  const [showPast, setShowPast] = useState(false);

  const activeRoster = useMemo(() => DATABASE.roster.filter(p => p.status !== 'baixa').map(p => rolDe(p, DATABASE)), [DATABASE]);
  const pastPlayers  = useMemo(() => DATABASE.roster.filter(p => p.status === 'baixa').map(p => rolDe(p, DATABASE)), [DATABASE]);

  const sorted = useMemo(() => {
    const r = [...activeRoster].sort((a,b) => (a.number ?? 999) - (b.number ?? 999));
    if (filter === 'all') return r;
    return r.filter(p => p.position === filter);
  }, [activeRoster, filter]);

  const ORDER = ['Porter', 'Defensa', 'Polivalent', 'Davanter'];
  const positions = [...new Set(activeRoster.map(p=>p.position))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-3xl font-black text-white mb-1">La Plantilla</h2>
          <button onClick={() => goTo('/jugades/Equip')}
            className="flex items-center gap-1.5 h-11 px-4 rounded-full text-sm font-bold shrink-0"
            style={{background:'rgba(229,192,123,0.12)', color:'#E5C07B', border:'1px solid rgba(229,192,123,0.3)'}}>
            <Play size={16}/> Jugades d'equip
          </button>
        </div>
        <p className="text-gray-500 text-sm">{activeRoster.length} jugadors · Clica per girar · Usa el botó per veure el perfil</p>
      </div>

      {/* Com es calcula la valoració */}
      {(() => { const meta = buildRatings(DATABASE)._meta; return (
        <details className="mb-5 rounded-xl p-3 max-w-2xl" style={{background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)'}}>
          <summary className="cursor-pointer text-xs font-bold text-gray-300">ℹ️ Com es calcula la nota <span className="font-normal text-gray-600">(clica per veure-ho)</span></summary>
          <div className="text-[11px] text-gray-400 leading-relaxed mt-3 space-y-2">
            <p><b className="text-gray-200">La idea:</b> la nota diu si ho fas millor o pitjor que la resta de l'equip. <b className="text-gray-200">70 és el jugador mitjà</b>; per sobre suma i per sota resta. Clica un jugador i a «Stats» veuràs d'on surt la seva nota.</p>
            <p><b className="text-gray-200">Dues notes per jugador, amb el mateix mètode:</b> una d'<b>atac</b> i una de <b>defensa</b>. Cada acció val uns <b>gols equivalents</b> (gol 1, assistència 0,6, tir a porta o al pal 0,35, pas clau 0,15; a defensa, salvada de gol 0,9, salvada 0,45, robatori 0,2, recuperació 0,1, tall i pressió 0,05). Se sumen totes en un saco per 50 minuts i es compara amb l'equip: no cal fer de tot, només suma el que fas. Cada nota porta un 25 % d'<b>equip</b> (gols a favor menys en contra mentre jugues). Surt la més alta.</p>
            <p><b className="text-gray-200">El rol:</b> surt de les notes. Si la nota més alta és d'atac és <b style={{color:'#EF4444'}}>Davanter</b>; si és de defensa, <b style={{color:'#3B82F6'}}>Defensa</b>; si <b>les dues són de 70 o més</b> (millor que la mitjana de l'equip en atac i en defensa), <b style={{color:'#A78BFA'}}>Polivalent (POL)</b>, encara que una sigui més alta que l'altra. Si una de les dues és baixa, no és Polivalent: es queda amb el rol de la nota més alta. Pot canviar a mesura que hi ha més partits.</p>
            <p><b className="text-gray-200">Justícia:</b> tot va "per 50 minuts", així no guanya qui juga més. Amb menys de 60 minuts no hi ha nota. Els regats i les pèrdues perilloses no compten. El porter té una fórmula a part.</p>
            <p className="text-amber-300/90"><b>Atenció:</b> la defensa només està apuntada a {meta.partitsDefensa} de {meta.partits} partits{meta.pendents.length > 0 && <> (falten: {meta.pendents.join(', ')})</>}. De moment la nota de defensa pesa poc, i qui no hi era compta com la mitjana. Es va actualitzant sola a mesura que s'apunta.</p>
          </div>
        </details>); })()}

      {/* Filtre per posició */}
      <div className="flex gap-1.5 mb-6 flex-wrap">
        {['all', ...positions].map(pos => {
          const cfg = POS_CONFIG[pos];
          return (
            <button key={pos} onClick={() => setFilter(pos)}
              className="px-3 py-1.5 rounded-full text-xs font-bold border transition-all"
              style={{
                background: filter===pos ? (cfg?.accent||'rgba(255,255,255,0.15)') : 'transparent',
                color: filter===pos ? '#000' : 'rgba(255,255,255,0.4)',
                borderColor: filter===pos ? (cfg?.accent||'rgba(255,255,255,0.3)') : 'rgba(255,255,255,0.1)',
              }}>
              {pos==='all' ? 'Tots' : `${cfg?.emoji||''} ${pos}`}
            </button>
          );
        })}
      </div>

      {/* Grid cartes */}
      <div className="hidden sm:grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {sorted.map(player => (
          <PlayerCard key={player.name} player={player} stats={stats} db={DATABASE}
            onClick={() => setSelected(player)}/>
        ))}
      </div>

      {/* Mòbil carousel */}
      <div className="sm:hidden">
        <div className="flex gap-3 overflow-x-auto pb-4 snap-x snap-mandatory"
          style={{scrollbarWidth:'none', msOverflowStyle:'none'}}>
          {sorted.map(player => (
            <div key={player.name} className="snap-start shrink-0" style={{width:'72vw', maxWidth:'240px'}}>
              <PlayerCard player={player} stats={stats} db={DATABASE}
                onClick={() => setSelected(player)}/>
            </div>
          ))}
        </div>
        <p className="text-center text-xs text-gray-700 mt-1">← Llisca · Toca per girar · Botó per veure perfil</p>
      </div>

      {/* Han passat per l'equip — baixes, col·lapsable */}
      {pastPlayers.length > 0 && (
        <div className="mt-8">
          <button onClick={() => setShowPast(p => !p)}
            className="flex items-center gap-2 text-left mb-3 group">
            <span className="text-sm font-black text-white">Han passat per l'equip</span>
            <span className="text-xs text-gray-600">({pastPlayers.length})</span>
            <span className={`text-gray-600 transition-transform duration-200 group-hover:text-gray-400 ${showPast ? '' : '-rotate-90'}`}>▾</span>
          </button>
          {showPast && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {pastPlayers.map(player => {
                const cfg = POS_CONFIG[player.position] || POS_CONFIG['Migcampista'];
                return (
                  <div key={player.name} onClick={() => setSelected(player)}
                    className="flex items-center gap-3 p-3 rounded-xl border border-white/5 bg-[#1a1a1a] cursor-pointer hover:border-white/15 transition-all"
                    style={{filter:'saturate(0.5)', opacity:0.75}}>
                    <PlayerAvatar name={player.name} size={36} db={DATABASE}/>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white truncate">{player.shirtName || player.name}</p>
                      <p className="text-[10px] text-gray-600 truncate">{player.note || cfg.badge}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal perfil */}
      {selected && (
        <PlayerProfile player={selected} stats={stats} onClose={() => setSelected(null)} db={DATABASE} format={format}/>
      )}
    </div>
  );
}
