import React, { useState, useRef, useCallback, memo, useEffect } from 'react';
import { useSeason } from '../SeasonContext.jsx';
import { VB_W, VB_H, F, pct2svg, svg2pct, FieldLines } from './pitch/FieldLines.jsx';
import { saveCustomDrill, slugify, drillToJson, withAutoArrows } from '../drillStore.js';
import { DRILL_CATEGORIES } from '../drills.js';
import { ArrowLeft, ArrowLeftRight, Camera, Download, MoreHorizontal, Plus, RotateCcw, Send, Trash2, Undo2, Users, Video, X } from 'lucide-react';
import { goBack } from '../router.js';
import { Boto, Cara } from './ui.jsx';
import DrillPlayer from './DrillPlayer.jsx';

const BASE = import.meta.env.BASE_URL;

// ── Constants SVG ────────────────────────────────────────────────
const R = 15;   // radi token camp (SVG)
const BR = 20;  // radi token banquillo (px)
const BALL_R = 8;  // radi pilota (SVG)

// ── Detecció device ──────────────────────────────────────────────
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return isMobile;
};

const useIsTablet = () => {
  const [isTablet, setIsTablet] = useState(window.innerWidth < 1024 && window.innerWidth >= 768);
  useEffect(() => {
    const handleResize = () => setIsTablet(window.innerWidth < 1024 && window.innerWidth >= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return isTablet;
};

// ── Modes ────────────────────────────────────────────────────────
const MODES = {
  fs5: { label: 'Sala 5v5',  n: 5  },
  f7:  { label: 'Futbol 7',  n: 7  },
  f11: { label: 'Futbol 11', n: 11 },
};

// ── Posicions per defecte (% camp) ───────────────────────────────
// Sempre a la meitat inferior (>=~52%) perquè quedi un marge net amb
// els rivals (RIVAL_PCT, meitat superior) i eviti la col·lisió inicial.
// Formacions seleccionables per al mode f7 (porter + 6 jugadors de camp).
// Cada entrada és [GK, ...6 posicions de camp] en % del camp.
const FORMATIONS_F7 = {
  '2-3-1': [[50,92],[25,80],[75,80],[20,62],[50,62],[80,62],[50,52]],
  '2-2-2': [[50,92],[12,80],[88,80],[32,55],[68,55],[8,24],[92,24]],
  '3-1-2': [[50,92],[20,78],[50,78],[80,78],[50,62],[30,50],[70,50]],
  '3-2-1': [[50,92],[20,78],[50,78],[80,78],[30,62],[70,62],[50,50]],
};

// Quina posició va a cada casella de la formació (mateix ordre que FORMATIONS_F7)
const SLOTS_F7 = {
  '2-3-1': ['Porter','Defensa','Defensa','Migcampista','Migcampista','Migcampista','Davanter'],
  '2-2-2': ['Porter','Defensa','Defensa','Migcampista','Migcampista','Davanter','Davanter'],
  '3-1-2': ['Porter','Defensa','Defensa','Defensa','Migcampista','Davanter','Davanter'],
  '3-2-1': ['Porter','Defensa','Defensa','Defensa','Migcampista','Migcampista','Davanter'],
};

// Cada casella amb algú de la seva posició: primer els del primer grup (els que ja
// són al camp), per posició principal i després per la que també poden fer
function arrangeBySlots(groups, slots, rolesOf) {
  const out = slots.map(() => null);
  const left = groups.map(g => [...g]);
  const fill = (group, test) => slots.forEach((pos, si) => {
    if (out[si]) return;
    const i = group.findIndex(n => test(rolesOf(n), pos));
    if (i !== -1) out[si] = group.splice(i, 1)[0];
  });
  left.forEach(g => {
    fill(g, (r, pos) => r[0] === pos);
    fill(g, (r, pos) => r.includes(pos) && pos !== 'Porter');
  });
  const rest = left.flat().filter(n => rolesOf(n)[0] !== 'Porter');
  return out.map((n, si) => n ?? (slots[si] === 'Porter' ? null : rest.shift()) ?? null);
}

// Atac / defensa: cada jugador a la casella que li toca pel rol i que té més a prop.
// El porter mai surt de porteria ni ningú de camp hi entra si hi ha porter
function assignSlots(players, slots, positions, rolesOf) {
  const target = positions.map(pct2svg);
  const cost = (p, si) => {
    let c = Math.hypot(p.x - target[si].x, p.y - target[si].y) * 0.15;
    if (!p.name) return c;
    const [main, ...alt] = rolesOf(p.name);
    if ((main === 'Porter') !== (slots[si] === 'Porter')) return c + 1000;
    if (main !== slots[si]) c += alt.includes(slots[si]) ? 40 : 200;
    return c;
  };
  const pairs = [];
  players.forEach((p, pi) => slots.forEach((_, si) => pairs.push([cost(p, si), pi, si])));
  pairs.sort((a, b) => a[0] - b[0]);
  const slotOf = new Map(), used = new Set();
  pairs.forEach(([, pi, si]) => { if (!slotOf.has(pi) && !used.has(si)) { slotOf.set(pi, si); used.add(si); } });
  return players.map((p, pi) => slotOf.has(pi) ? { ...p, ...target[slotOf.get(pi)] } : p);
}

// Atac: tenim la pilota al nostre porter i el rival ens marca damunt (com un 2-2-2)
// Defensa: sacada del porter rival, ells en 2-3-1 i nosaltres home a home en 2-3-1:
// el defensa esquerre del 2-2-2 puja a tapar el seu mig (com la jugada de pressió)
const PHASE_F7 = {
  atac: {
    rivals: [[50,6],[8,15],[92,15],[34,46],[66,46],[14,71],[86,71]],
    ball: [50,88.5],
  },
  defensa: {
    slots:  ['Porter','Defensa','Defensa','Migcampista','Migcampista','Davanter','Davanter'],
    own:    [[50,93],[15,55.5],[51,81],[51,54.5],[88,58],[25,26],[75,26]],
    rivals: [[50,5.8],[25,18],[75,18],[14.5,47.5],[51,46.5],[90.6,50.1],[51,73.3]],
    ball: [50,11.5],
  },
};

const DEF_PCT = {
  fs5: [[50,92],[25,75],[75,75],[25,55],[75,55]],
  f7:  FORMATIONS_F7['2-3-1'],
  f11: [[50,92],[15,80],[38,80],[62,80],[85,80],[25,65],[50,65],[75,65],[20,52],[50,52],[80,52]],
};

// Rivals sempre a la meitat superior del camp (y SVG entre ~30 i ~300,
// per sota de VB_H=660) i els nostres a la inferior — vegeu DEF_PCT.
// Cap punt d'aquí ha de superar el ~42% perquè no s'apropi als nostres.
const RIVAL_PCT = {
  fs5: [[50,8],[25,25],[75,25],[25,42],[75,42]],
  f7:  [[50,6],[25,18],[75,18],[15,30],[50,30],[85,30],[50,40]],
  f11: [[50,5],[15,18],[38,18],[62,18],[85,18],[25,30],[50,30],[75,30],[20,40],[50,40],[80,40]],
};

// ── Alineacions per defecte ───────────────────────────────────────
const DEF_LINEUP = {
  fs5: ['Ivan Mico','Marc Farreras','Pau Ibañez','Joan Medina','Arnau Sentis'],
  f7:  ['Joan Ribes','Pau Ibañez','Roger Miro','Arnau Sentis','Paco Montero','Joan Medina','Marc Farreras'],
  f11: ['Oriol Tomas','Roi Seoane','Ivan Mico','Marc Farreras','Joan Medina',
        'Pau Ibañez','Paco Montero','Chengzhi Li','Arnau Sentis','Andreu Cases','Roger Miro'],
};

// ── Helpers ──────────────────────────────────────────────────────
const mkField  = (m, pct) => DEF_LINEUP[m].map((name, i) => ({ name, ...pct2svg((pct || DEF_PCT[m])[i]) }));
const mkRivals = m => RIVAL_PCT[m].map(pct2svg);
const clamp    = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Empeny `pos` lluny de qualsevol token de `others` que quedi a menys de
// minDist (dos radis + marge), fins a la distància mínima — no el deixa mai a sobre.
function resolveCollisions(pos, others, minDist) {
  let { x, y } = pos;
  others.forEach(o => {
    const dx = x - o.x, dy = y - o.y;
    const dist = Math.hypot(dx, dy);
    if (dist === 0) { x += minDist; return; }
    if (dist < minDist) {
      const push = minDist - dist;
      x += (dx / dist) * push;
      y += (dy / dist) * push;
    }
  });
  return { x, y };
}

// ── Component Pilota ──────────────────────────────────────────────
const Ball = memo(({ ball, onDown, onMove, onUp }) => {
  if (!ball) return null;
  return (
    <circle cx={ball.x} cy={ball.y} r={BALL_R} fill="#fff" fillOpacity={0.9} stroke="#FFD700" strokeWidth={1.2}
      filter="url(#ballGlow)"
      style={{ cursor:'grab', touchAction:'none' }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}/>
  );
});

const SUB_COLOR = '#6FA8FF';
// `moves`: el suplent ja és al camp en un altre lloc: vora discontínua
const LATE_COLOR = '#FF9F43';
const SubToken = ({ p, info, adaptiveR, others, moves, late, onRemove }) => {
  const color = late ? LATE_COLOR : SUB_COLOR;
  const r = adaptiveR * 0.62;
  // Sota del titular; si hi ha algú o surt del camp, dalt o a un costat
  const spots = [
    [p.x, p.y + adaptiveR + 14 + r], [p.x, p.y - adaptiveR - 6 - r],
    [p.x + adaptiveR + r + 6, p.y + r], [p.x - adaptiveR - r - 6, p.y + r],
  ];
  const free = ([x, y]) => y + r + 2 < F.y + F.h && y - r > F.y && x - r > F.x && x + r + 40 < F.x + F.w + 30
    && others.every(o => Math.hypot(o.x - x, o.y - y) > adaptiveR + r + 12);
  const [cx, cy] = spots.find(free) || spots[0];
  const label = (info?.shirtName || p.sub.split(' ')[0]).slice(0, 9).trim() + (late ? ', tard' : '');
  const clipId = `sub-${p.sub.replace(/\W/g, '')}`;
  return (
    <g style={{ cursor: 'pointer' }} onClick={onRemove}>
      <circle cx={cx} cy={cy} r={r + 1.5} fill="none" stroke={color} strokeWidth={1.8} strokeDasharray={moves ? '3 2' : undefined}/>
      <circle cx={cx} cy={cy} r={r} fill={info?.photo ? '#0a0a0a' : `${color}33`}/>
      {info?.photo ? (
        <>
          <clipPath id={clipId}><circle cx={cx} cy={cy} r={r}/></clipPath>
          <image href={`${BASE}${info.photo}`} x={cx - r * 2} y={cy - r * 1.2} width={r * 4} height={r * 4}
            clipPath={`url(#${clipId})`} preserveAspectRatio="xMidYMin slice" opacity={0.85}/>
        </>
      ) : (
        <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fontSize={9} fontWeight="bold" fill={color}>{p.sub[0]}</text>
      )}
      <text x={cx + r + 3} y={cy} dominantBaseline="middle" fontSize={8} fontWeight="bold" fill={color}
        stroke="#0d1f0d" strokeWidth={2} paintOrder="stroke">{label}</text>
    </g>
  );
};

const OwnToken = memo(({ p, idx, info, late, onDown, onMove, onUp, adaptiveR }) => {
  const clipId = `cp-${idx}-${p.name.replace(/\s+/g, '')}`;
  return (
    <g style={{ cursor:'grab', touchAction:'none' }}
      onPointerDown={e => onDown(idx, e)}
      onPointerMove={e => onMove(idx, e)}
      onPointerUp={onUp}
      onPointerCancel={onUp}>
      <circle cx={p.x} cy={p.y+3} r={adaptiveR+3} fill="rgba(0,0,0,0.35)"/>
      <circle cx={p.x} cy={p.y} r={adaptiveR+1.5} fill="none" stroke={late ? LATE_COLOR : '#E5C07B'} strokeWidth={2} strokeOpacity={0.9}
        strokeDasharray={info?.extra ? '4 3' : undefined}/>
      <circle cx={p.x} cy={p.y} r={adaptiveR} fill={info?.photo ? '#0a0a0a' : 'rgba(229,192,123,0.15)'}/>
      {info?.photo ? (
        <>
          <defs>
            <clipPath id={clipId}>
              <circle cx={p.x} cy={p.y} r={adaptiveR}/>
            </clipPath>
          </defs>
          <image href={`${BASE}${info.photo}`} x={p.x-adaptiveR*2} y={p.y-adaptiveR*1.2} width={adaptiveR*4} height={adaptiveR*4}
            clipPath={`url(#${clipId})`} preserveAspectRatio="xMidYMin slice" draggable={false}/>
        </>
      ) : (
        <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle"
          fontSize={13} fontWeight="900" fill="#E5C07B" style={{pointerEvents:'none'}}>
          {p.name[0]}
        </text>
      )}
      <text x={p.x} y={p.y+adaptiveR+9} textAnchor="middle" fontSize={8.5} fontWeight="bold"
        fill={late ? LATE_COLOR : 'rgba(255,255,255,0.92)'} stroke="#121212" strokeWidth={3} paintOrder="stroke"
        style={{pointerEvents:'none'}}>
        {(info?.shirtName || p.name.split(' ')[0]).slice(0,12)}
      </text>
      {late && <text x={p.x} y={p.y+adaptiveR+18} textAnchor="middle" fontSize={8} fontWeight="bold" fill={LATE_COLOR} stroke="#121212" strokeWidth={3} paintOrder="stroke" style={{pointerEvents:'none'}}>tard</text>}
      {info?.status === 'lesionat' && <g transform={`translate(${p.x+adaptiveR*0.8} ${p.y-adaptiveR*0.8})`} style={{pointerEvents:'none'}}><circle r="6" fill="#F4EDE3"/><path d="M0-3.4V3.4M-3.4 0H3.4" stroke="#C0392B" strokeWidth="2.4"/></g>}
    </g>
  );
});

const RivalToken = memo(({ pos, idx, onDown, onMove, onUp, adaptiveR }) => (
  <g style={{ cursor:'grab', touchAction:'none' }}
    onPointerDown={e => onDown(idx,e)}
    onPointerMove={e => onMove(idx,e)}
    onPointerUp={onUp}
    onPointerCancel={onUp}>
    <circle cx={pos.x} cy={pos.y+2} r={adaptiveR+2} fill="rgba(0,0,0,0.35)"/>
    <circle cx={pos.x} cy={pos.y} r={adaptiveR+1.5} fill="none" stroke="#ff6b6b" strokeWidth={1.6} strokeOpacity={0.7}/>
    <circle cx={pos.x} cy={pos.y} r={adaptiveR} fill="#C0392B" fillOpacity={0.9}/>
    <text x={pos.x} y={pos.y} textAnchor="middle" dominantBaseline="middle"
      fontSize={10} fontWeight="bold" fill="white" style={{pointerEvents:'none'}}>
      R{idx+1}
    </text>
  </g>
));

// ── Component principal ───────────────────────────────────────────
// Una pissarra desada per a cada temporada; la v1 era una de sola per a totes i es perdia en canviar de Split
const BOARD_KEY = 'rt:pissarra:v2:';
const OLD_BOARD_KEY = 'rt:pissarra:v1';
const PREV_KEY = 'rt:pissarra:abans:';
const readBoard = key => { try { return JSON.parse(localStorage.getItem(key)) || null; } catch { return null; } };
const SHARE_PREFIX = '#/tactica/pissarra/';
// La pissarra de l'equip: un fitxer al repo que tothom llegeix en obrir la pissarra
const TEAM_BOARD_PATH = 'public/pissarra.json';
const TEAM_BOARD_API = `https://api.github.com/repos/arnausentiscort/real-tiesada/contents/${TEAM_BOARD_PATH}`;

const toB64 = str => btoa(String.fromCharCode(...new TextEncoder().encode(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64 = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const rnd = o => o && { ...o, x: Math.round(o.x), y: Math.round(o.y) };

// Un enllaç #/tactica/pissarra/<alineació> obre la pissarra tal com la va deixar qui l'envia
function readSharedBoard() {
  const h = window.location.hash;
  if (!h.startsWith(SHARE_PREFIX) || h.length <= SHARE_PREFIX.length) return null;
  try {
    const st = { ...JSON.parse(fromB64(h.slice(SHARE_PREFIX.length))), fromLink: true };
    history.replaceState(null, '', '#/tactica/pissarra');
    return st;
  } catch { return null; }
}

export default function TacticalBoard() {
  const { db: DATABASE, format, season } = useSeason();
  const boardKey = BOARD_KEY + season.id;
  const prevKey = PREV_KEY + season.id;
  // Els 'baixa' ja no formen part de l'equip — no surten enlloc de la
  // pissarra (alineació per defecte, banquillo ni convocatòria). Els
  // 'lesionat' sí que hi surten, amb el distintiu.
  const teamRoster = DATABASE.roster.filter(p => p.status !== 'baixa');
  const baixaNames = new Set(DATABASE.roster.filter(p => p.status === 'baixa').map(p => p.name));
  const svgRef = useRef(null);
  const fieldDrag = useRef(null);
  const benchDrag = useRef(null);
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();

  // Mode per defecte derivat de la temporada activa (fs5 a S1/S2, f7 a
  // S3) — ara que consumim useSeason() ja no cal el TODO de la Fase 1c.
  // L'última pissarra es queda desada: alineació, suplents, convocats i atac/defensa
  const saved = useRef(null);
  if (saved.current === null) {
    saved.current = readSharedBoard();
    if (saved.current && saved.current.mode !== format.id) saved.current = null;
    const own = readBoard(boardKey) || (format.id === 'f7' ? readBoard(OLD_BOARD_KEY) : null);
    if (saved.current && own) try { localStorage.setItem(prevKey, JSON.stringify(own)); } catch {}
    if (!saved.current) saved.current = own?.mode === format.id ? own : false;
  }
  const sv = saved.current || {};
  const [mode, setMode] = useState(format.id);
  const [formation, setFormation] = useState(sv.formation || '2-2-2');
  const [phase, setPhase] = useState(sv.phase || 'atac');
  const [unavailable, setUnavailable] = useState(sv.unavailable || []);
  // Arriben tard: l'alineació automàtica no els posa, però a mà poden ser titulars; surten marcats
  const [late, setLate] = useState(sv.late || []);
  // Jugadors extra: gent de fora de la plantilla, només un nom i una fitxa
  const [extras, setExtras] = useState(sv.extras || []);
  const [extraName, setExtraName] = useState('');
  const roster = [...teamRoster, ...extras.map(name => ({ name, shirtName: name, status: 'actiu', extra: true }))];
  const [showConv, setShowConv] = useState(false);
  const [showRivals, setShowRivals] = useState(!!sv.showRivals);
  const phaseMemo = useRef(sv.phases || {});

  const fieldPct = m => (m === 'f7' ? FORMATIONS_F7[formation] : DEF_PCT[m]);

  const rolesOf = name => {
    const p = DATABASE.roster.find(r => r.name === name);
    return p ? [p.position, ...(p.altPositions || [])] : [];
  };
  const posF7 = (f, ph = phase) => (ph === 'defensa' ? PHASE_F7.defensa.own : FORMATIONS_F7[f]);
  const slotsF7 = (f, ph = phase) => (ph === 'defensa' ? PHASE_F7.defensa.slots : SLOTS_F7[f]);
  const placeF7 = (groups, f, ph) => arrangeBySlots(groups, slotsF7(f, ph), rolesOf)
    .map((name, i) => name && { name, ...pct2svg(posF7(f, ph)[i]) }).filter(Boolean);
  const rivalsFor = (m, ph = phase) => (m === 'f7' ? PHASE_F7[ph].rivals.map(pct2svg) : mkRivals(m));
  const ballFor = (m, ph = phase) => (m === 'f7' ? pct2svg(PHASE_F7[ph].ball) : { x: F.x + F.w / 2, y: F.y + F.h / 2 });
  const buildField = (m, out = []) => m === 'f7'
    ? placeF7([roster.filter(p => p.status === 'actiu' && !out.includes(p.name)).map(p => p.name)], formation)
    : mkField(m, fieldPct(m)).filter(p => !out.includes(p.name) && !baixaNames.has(p.name));

  const [fieldPlayers, setFieldPlayers] = useState(() => sv.fieldPlayers || buildField(format.id));
  const [rivalPos, setRivalPos] = useState(() => sv.rivalPos || rivalsFor(format.id));
  const [ghost, setGhost] = useState(null);
  const [ball, setBall] = useState(() => sv.ball || ballFor(format.id));

  useEffect(() => {
    // Provar un altre format no trepitja l'alineació desada de la temporada
    if (mode !== format.id) return;
    try {
      localStorage.setItem(boardKey, JSON.stringify({
        mode, formation, phase, unavailable, late, extras, showRivals, fieldPlayers, rivalPos, ball, phases: phaseMemo.current,
        teamAt: teamAt.current,
      }));
    } catch {}
  }, [mode, formation, phase, unavailable, late, extras, showRivals, fieldPlayers, rivalPos, ball]);

  const applyBoard = st => {
    phaseMemo.current = st.phases || {};
    setFormation(st.formation || '2-2-2');
    setPhase(st.phase || 'atac');
    setUnavailable(st.unavailable || []);
    setLate(st.late || []);
    setExtras(st.extras || []);
    setShowRivals(!!st.showRivals);
    setFieldPlayers(st.fieldPlayers);
    setRivalPos(st.rivalPos);
    setBall(st.ball);
  };

  // Si hi ha una pissarra de l'equip més nova que l'última que vam veure, es posa
  const teamAt = useRef(sv.teamAt || 0);
  const [teamMsg, setTeamMsg] = useState(null);
  // La que tenies abans d'obrir un enllaç o de rebre la de l'equip es pot recuperar
  const [canUndo, setCanUndo] = useState(() => !!sv.fromLink && !!readBoard(prevKey));
  const recoverMine = () => {
    const own = readBoard(prevKey);
    if (own) applyBoard(own);
    setCanUndo(false);
  };
  useEffect(() => {
    if (sv.fromLink) return;
    fetch(`${import.meta.env.BASE_URL}pissarra.json?t=${Date.now()}`)
      .then(r => (r.ok ? r.json() : null))
      .then(st => {
        if (!st || st.mode !== format.id || !(st.savedAt > teamAt.current)) return;
        teamAt.current = st.savedAt;
        const own = readBoard(boardKey);
        if (sv.fieldPlayers && own) {
          try { localStorage.setItem(prevKey, JSON.stringify(own)); } catch {}
          setCanUndo(true);
        }
        applyBoard(st);
        setTeamMsg("Pissarra de l'equip actualitzada");
        setTimeout(() => setTeamMsg(null), 2500);
      })
      .catch(() => {});
  }, []);

  const [publishing, setPublishing] = useState(false);
  const publishBoard = async () => {
    if (import.meta.env.VITE_PROVA === '1') return window.alert('Mode de prova: la pissarra no es puja.');
    let tk = localStorage.getItem('gh_token');
    if (!tk) {
      tk = window.prompt("Token de GitHub (el mateix de l'Admin):");
      if (!tk) return;
      localStorage.setItem('gh_token', tk.trim());
    }
    if (!window.confirm('Guardar aquesta pissarra per a tothom?')) return;
    setPublishing(true);
    try {
      const phases = { ...phaseMemo.current, [phase]: { fieldPlayers, rivalPos, ball } };
      const st = { mode, formation, phase, unavailable, late, extras, showRivals, fieldPlayers, rivalPos, ball, phases, savedAt: Date.now() };
      const headers = { Authorization: `Bearer ${tk}`, Accept: 'application/vnd.github+json' };
      const cur = await fetch(TEAM_BOARD_API, { headers });
      const sha = cur.ok ? (await cur.json()).sha : undefined;
      const body = { message: "Pissarra de l'equip", content: toB64(JSON.stringify(st, null, 1)).replace(/-/g, '+').replace(/_/g, '/'), sha };
      body.content += '='.repeat((4 - body.content.length % 4) % 4);
      const r = await fetch(TEAM_BOARD_API, { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error((await r.json()).message || r.status);
      teamAt.current = st.savedAt;
      window.alert("Desada per a tothom. En un parell de minuts la veurà tot l'equip.");
    } catch (e) {
      if (/credentials|not accessible|401|403/i.test(String(e.message))) localStorage.removeItem('gh_token');
      window.alert(`No s'ha pogut desar: ${e.message}`);
    }
    setPublishing(false);
  };

  // ── Gravadora de jugades ─────────────────────────────────────────
  const [recording, setRecording] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [pendingDrop, setPendingDrop] = useState(null);
  const lastTap = useRef(null);
  const [frames, setFrames]       = useState([]);
  const [showSave, setShowSave]   = useState(false);
  const [preview, setPreview]     = useState(null);
  const [meta, setMeta]           = useState({ title: '', category: 'pressio' });

  const captureFrame = () => {
    setFrames(prev => [...prev, {
      note: '',
      own:    fieldPlayers.filter(p => p.name).map(p => svg2pct(p)),
      rivals: showRivals ? rivalPos.map(p => svg2pct(p)) : [],
      ball:   svg2pct(ball),
      names:  fieldPlayers.filter(p => p.name).map(p => p.name),
    }]);
  };

  const restoreFrame = (i) => {
    const f = frames[i];
    if (!f) return;
    setFieldPlayers(f.names.map((name, k) => ({ name, ...pct2svg(f.own[k]) })));
    if (f.rivals.length) { setShowRivals(true); setRivalPos(f.rivals.map(pct2svg)); }
    setBall(pct2svg(f.ball));
  };

  const setFrameNote = (i, note) =>
    setFrames(prev => prev.map((f, k) => k === i ? { ...f, note } : f));

  const removeFrame = (i) => setFrames(prev => prev.filter((_, k) => k !== i));

  const buildDrill = () => {
    const first = frames[0];
    const roles = (first?.names || []).map(n => {
      const info = getInfo(n);
      return (info?.shirtName || n.split(' ')[0]).slice(0, 5);
    });
    return {
      id: `${slugify(meta.title)}-${Date.now().toString(36).slice(-4)}`,
      title: meta.title.trim() || 'Jugada sense nom',
      category: meta.category,
      mode,
      roles,
      summary: '',
      keys: [],
      steps: withAutoArrows(frames.map(f => ({
        note: f.note || '',
        own: f.own, rivals: f.rivals, ball: f.ball,
      }))),
    };
  };

  const saveDrill = () => {
    const drill = buildDrill();
    saveCustomDrill(drill);
    setShowSave(false);
    setRecording(false);
    setFrames([]);
    setMeta({ title: '', category: 'pressio' });
    window.alert('Jugada desada. La trobaràs a la pestanya Jugades.');
  };

  const exportDrill = () => {
    const json = drillToJson(buildDrill());
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${slugify(meta.title || 'jugada')}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    navigator.clipboard?.writeText(json).catch(() => {});
  };

  // Radi adaptatiu per mòbil
  const adaptiveR = isMobile ? R * 1.2 : R;
  const adaptiveBR = isMobile ? BR * 1.15 : BR;
  const minDist = adaptiveR * 2 + 3;

  const getInfo = useCallback(name => roster.find(p => p.name === name), [roster]);
  const benchPlayers = roster.filter(p => !fieldPlayers.some(fp => fp.name === p.name || fp.sub === p.name) && !unavailable.includes(p.name) && !late.includes(p.name));
  const latePlayers = roster.filter(p => late.includes(p.name) && !fieldPlayers.some(fp => fp.name === p.name || fp.sub === p.name));
  const hasSubs = fieldPlayers.some(p => p.sub);
  // Els suplents passen a titulars i els titulars a suplents
  const swapSubs = () => setFieldPlayers(prev => {
    const next = prev.map(p => p.sub ? { ...p, name: p.sub, sub: p.name || undefined } : p);
    const moved = new Set(next.filter((p, i) => prev[i].sub).map(p => p.name));
    return next.map((p, i) => !prev[i].sub && p.name && moved.has(p.name) ? { ...p, name: null, sub: p.name } : p);
  });
  const resolveDrop = asSub => {
    const { name, idx, fromIdx } = pendingDrop;
    setFieldPlayers(prev => {
      if (asSub) return prev.map((p, i) => i === idx ? { ...p, sub: name } : p);
      // Dos del camp: es canvien de posició (cada suplent es queda a la seva casella)
      if (fromIdx != null) return prev.map((p, i) => i === idx ? { ...p, name } : i === fromIdx ? { ...p, name: prev[idx].name } : p);
      return prev.map((p, i) => i === idx ? { ...p, name, sub: p.sub === name ? undefined : p.sub } : p);
    });
    setPendingDrop(null);
  };
  const removeSub = idx => setFieldPlayers(prev => prev[idx].name
    ? prev.map((p, i) => i === idx ? { ...p, sub: undefined } : p)
    : prev.filter((_, i) => i !== idx));

  const toSvg = useCallback((cx, cy) => {
    // Amb la matriu del dibuix: a l'ordinador el camp queda centrat amb marges i el rectangle de l'element no serveix
    const { x, y } = new DOMPoint(cx, cy).matrixTransform(svgRef.current.getScreenCTM().inverse());
    return { x, y };
  }, []);

  const switchMode = m => {
    setMode(m);
    setFieldPlayers(buildField(m, [...unavailable, ...late]));
    setRivalPos(rivalsFor(m));
    setGhost(null); fieldDrag.current = null; benchDrag.current = null;
    setBall(ballFor(m));
  };

  const shareBoard = async () => {
    const st = { mode, formation, phase, unavailable, late, extras, showRivals,
      fieldPlayers: fieldPlayers.map(rnd), rivalPos: rivalPos.map(rnd), ball: rnd(ball) };
    const url = `${window.location.origin}${window.location.pathname}${SHARE_PREFIX}${toB64(JSON.stringify(st))}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Alineació, Real Tiesada', url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); window.alert("Enllaç copiat. Obre'l al mòbil i tindràs aquesta pissarra."); }
    catch { window.prompt('Copia aquest enllaç:', url); }
  };

  const reset = () => {
    phaseMemo.current = {};
    setFieldPlayers(buildField(mode, [...unavailable, ...late]));
    setRivalPos(rivalsFor(mode));
    setGhost(null); fieldDrag.current = null; benchDrag.current = null;
    setBall(ballFor(mode));
  };

  // Atac ↔ defensa: cada jugador conserva la seva casella i canvia de lloc
  // Si a l'altra fase ja hi havia una disposició amb els mateixos jugadors, es recupera tal qual
  const lineupKey = fp => fp.map(p => `${p.name || ''}/${p.sub || ''}`).sort().join('|');
  const switchPhase = ph => {
    if (ph === phase) return;
    phaseMemo.current = { ...phaseMemo.current, [phase]: { fieldPlayers, rivalPos, ball } };
    const prev = phaseMemo.current[ph];
    setPhase(ph);
    if (prev && lineupKey(prev.fieldPlayers) === lineupKey(fieldPlayers)) {
      setFieldPlayers(prev.fieldPlayers);
      setRivalPos(prev.rivalPos);
      setBall(prev.ball);
      return;
    }
    setFieldPlayers(cur => assignSlots(cur, slotsF7(formation, ph), posF7(formation, ph), rolesOf));
    setRivalPos(rivalsFor('f7', ph));
    setBall(ballFor('f7', ph));
  };

  const switchFormation = f => {
    setFormation(f);
    if (phase !== 'atac') { setPhase('atac'); setRivalPos(rivalsFor('f7', 'atac')); setBall(ballFor('f7', 'atac')); }
    // Primer els que ja són al camp; si falta algú d'una posició, surt de la banqueta
    setFieldPlayers(prev => {
      const onField = prev.map(p => p.name).filter(Boolean);
      const bench = roster.filter(p => p.status === 'actiu' && !onField.includes(p.name) && !unavailable.includes(p.name) && !late.includes(p.name)).map(p => p.name);
      const subOf = Object.fromEntries(prev.filter(p => p.sub).map(p => [p.name, p.sub]));
      const subs = Object.values(subOf);
      return placeF7([onField, bench.filter(n => !subs.includes(n))], f, 'atac')
        .map(p => subOf[p.name] ? { ...p, sub: subOf[p.name] } : p);
    });
  };

  // Treu algú del camp; si era titular i tenia suplent, entra el suplent
  const takeOff = name => setFieldPlayers(fp => fp.map(p => {
    if (p.name === name) {
      const enters = p.sub && !fp.some(q => q.name === p.sub);
      return enters ? { ...p, name: p.sub, sub: undefined } : { ...p, name: null };
    }
    return p.sub === name ? { ...p, sub: undefined } : p;
  }).filter(p => p.name || p.sub));

  // Convocatòria: 've', 'tard' o 'no'
  const statusOf = name => unavailable.includes(name) ? 'no' : late.includes(name) ? 'tard' : 've';
  const setStatus = (name, st) => {
    setUnavailable(prev => st === 'no' ? [...new Set([...prev, name])] : prev.filter(n => n !== name));
    setLate(prev => st === 'tard' ? [...new Set([...prev, name])] : prev.filter(n => n !== name));
    // Qui arriba tard es queda on és, marcat: només surt del camp qui no ve
    if (st === 'no') takeOff(name);
  };

  const addExtra = () => {
    let name = extraName.trim().replace(/\s+/g, ' ');
    const taken = n => [...DATABASE.roster, ...roster].some(p => p.name.toLowerCase() === n.toLowerCase());
    if (!name) { let i = 1; while (taken(`Extra ${i}`)) i++; name = `Extra ${i}`; }
    const base = name;
    for (let i = 2; taken(name); i++) name = `${base} ${i}`;
    setExtras(prev => [...prev, name]);
    setExtraName('');
  };
  const removeExtra = name => {
    takeOff(name);
    setExtras(prev => prev.filter(n => n !== name));
    setLate(prev => prev.filter(n => n !== name));
  };

  // ── Drag jugadors propis ─────────────────────────────────────────
  const onOwnDown = useCallback((idx, e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = toSvg(e.clientX, e.clientY);
    const p = fieldPlayers[idx];
    fieldDrag.current = { type:'own', idx, pid:e.pointerId, ox:x-p.x, oy:y-p.y, from: { x: p.x, y: p.y } };
  }, [fieldPlayers, toSvg]);
  
  const onOwnMove = useCallback((idx, e) => {
    const d = fieldDrag.current;
    if (!d || d.type!=='own' || d.idx!==idx || d.pid!==e.pointerId) return;
    const { x, y } = toSvg(e.clientX, e.clientY);
    const nx = clamp(x-d.ox, F.x+adaptiveR, F.x+F.w-adaptiveR);
    const ny = clamp(y-d.oy, F.y+adaptiveR, F.y+F.h-adaptiveR);
    setFieldPlayers(prev => prev.map((p,i) => i===idx ? {...p,x:nx,y:ny} : p));
  }, [toSvg, adaptiveR]);
  
  const onOwnUp = useCallback(e => {
    const d = fieldDrag.current;
    if (!d || d.type!=='own' || d.pid!==e.pointerId) return;
    const { idx } = d;
    fieldDrag.current = null;
    // Doble toc sense arrossegar: surt del camp (si tenia suplent, entra ell).
    // Un sol toc no fa res: així no se'n treu cap sense voler
    const { x: ux, y: uy } = toSvg(e.clientX, e.clientY);
    const tap = Math.hypot(ux - d.ox - d.from.x, uy - d.oy - d.from.y) < 3;
    const prevTap = lastTap.current;
    lastTap.current = tap ? { idx, t: Date.now() } : null;
    const doubleTap = tap && prevTap && prevTap.idx === idx && Date.now() - prevTap.t < 400;
    if (tap && !doubleTap) {
      setFieldPlayers(prev => prev.map((p, i) => i === idx ? { ...p, ...d.from } : p));
      return;
    }
    if (!recording && doubleTap) {
      lastTap.current = null;
      setFieldPlayers(prev => {
        const out = prev[idx].name;
        return prev
          .map((p, i) => i === idx ? (p.sub && !prev.some(q => q.name === p.sub) ? { ...p, name: p.sub, sub: undefined, ...d.from } : null) : p)
          .filter(Boolean)
          .map(p => p.sub === out ? { ...p, sub: undefined } : p)
          .filter(p => p.name || p.sub);
      });
      return;
    }
    {
      const me = fieldPlayers[idx];
      let ti = -1, td = adaptiveR * 2.2;
      fieldPlayers.forEach((p, i) => { const dd = Math.hypot(p.x - me.x, p.y - me.y); if (i !== idx && p.name && dd < td) { td = dd; ti = i; } });
      if (ti !== -1 && me.name) {
        setFieldPlayers(prev => prev.map((p, i) => i === idx ? { ...p, ...d.from } : p));
        setPendingDrop({ name: me.name, idx: ti, fromIdx: idx, cx: e.clientX, cy: e.clientY });
        return;
      }
    }
    setFieldPlayers(prev => {
      const others = [...prev.filter((_,i) => i!==idx), ...rivalPos];
      const moved = resolveCollisions(prev[idx], others, minDist);
      const nx = clamp(moved.x, F.x+adaptiveR, F.x+F.w-adaptiveR);
      const ny = clamp(moved.y, F.y+adaptiveR, F.y+F.h-adaptiveR);
      return prev.map((p,i) => i===idx ? {...p, x:nx, y:ny} : p);
    });
  }, [rivalPos, adaptiveR, recording, toSvg, fieldPlayers]);

  // ── Drag rivals ──────────────────────────────────────────────────
  const onRivDown = useCallback((idx, e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = toSvg(e.clientX, e.clientY);
    const p = rivalPos[idx];
    fieldDrag.current = { type:'rival', idx, pid:e.pointerId, ox:x-p.x, oy:y-p.y };
  }, [rivalPos, toSvg]);
  
  const onRivMove = useCallback((idx, e) => {
    const d = fieldDrag.current;
    if (!d || d.type!=='rival' || d.idx!==idx || d.pid!==e.pointerId) return;
    const { x, y } = toSvg(e.clientX, e.clientY);
    const nx = clamp(x-d.ox, F.x+adaptiveR, F.x+F.w-adaptiveR);
    const ny = clamp(y-d.oy, F.y+adaptiveR, F.y+F.h-adaptiveR);
    setRivalPos(prev => prev.map((p,i) => i===idx ? {x:nx,y:ny} : p));
  }, [toSvg, adaptiveR]);
  
  const onRivUp = useCallback(e => {
    const d = fieldDrag.current;
    if (!d || d.type!=='rival' || d.pid!==e.pointerId) return;
    const { idx } = d;
    fieldDrag.current = null;
    setRivalPos(prev => {
      const others = [...prev.filter((_,i) => i!==idx), ...fieldPlayers];
      const moved = resolveCollisions(prev[idx], others, minDist);
      const nx = clamp(moved.x, F.x+adaptiveR, F.x+F.w-adaptiveR);
      const ny = clamp(moved.y, F.y+adaptiveR, F.y+F.h-adaptiveR);
      return prev.map((p,i) => i===idx ? {x:nx, y:ny} : p);
    });
  }, [fieldPlayers, adaptiveR]);

  // ── Drag pilota ──────────────────────────────────────────────────
  const onBallDown = useCallback((e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = toSvg(e.clientX, e.clientY);
    fieldDrag.current = { type:'ball', pid:e.pointerId, ox:x-ball.x, oy:y-ball.y };
  }, [ball, toSvg]);
  
  const onBallMove = useCallback((e) => {
    const d = fieldDrag.current;
    if (!d || d.type!=='ball' || d.pid!==e.pointerId) return;
    const { x, y } = toSvg(e.clientX, e.clientY);
    const nx = clamp(x-d.ox, F.x+BALL_R, F.x+F.w-BALL_R);
    const ny = clamp(y-d.oy, F.y+BALL_R, F.y+F.h-BALL_R);
    setBall({x:nx, y:ny});
  }, [toSvg]);
  
  const onBallUp = useCallback(e => { 
    if (fieldDrag.current?.pid===e.pointerId) fieldDrag.current=null; 
  }, []);

  // ── Drag del banquillo ───────────────────────────────────────────
  const onBenchDown = (name, e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    benchDrag.current = { name, pid:e.pointerId };
    const info = getInfo(name);
    setGhost({ name, photo:info?.photo, x:e.clientX, y:e.clientY });
  };
  const onBenchMove = e => {
    const d = benchDrag.current;
    if (!d || d.pid!==e.pointerId) return;
    setGhost(prev => prev ? {...prev, x:e.clientX, y:e.clientY} : null);
  };
  const onBenchUp = e => {
    const d = benchDrag.current;
    if (!d || d.pid!==e.pointerId) return;
    const name = d.name;
    benchDrag.current = null; setGhost(null);

    const svgEl = svgRef.current;
    if (!svgEl) return;
    const rect = svgEl.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right ||
        e.clientY < rect.top  || e.clientY > rect.bottom) return;

    const { x, y } = toSvg(e.clientX, e.clientY);
    if (x < F.x+adaptiveR || x > F.x+F.w-adaptiveR || y < F.y+adaptiveR || y > F.y+F.h-adaptiveR) return;

    let nearIdx = -1, nearDist = adaptiveR * 3;
    fieldPlayers.forEach((p, i) => {
      const dist = Math.hypot(p.x-x, p.y-y);
      if (dist < nearDist) { nearDist=dist; nearIdx=i; }
    });

    const full = fieldPlayers.filter(p => p.name).length >= MODES[mode].n;
    if (nearIdx === -1 && !full) {
      setFieldPlayers(prev => [...prev, { name, x, y }]);
      return;
    }
    if (nearIdx === -1 || !fieldPlayers[nearIdx].name) {
      let nd = Infinity;
      fieldPlayers.forEach((p,i) => { const dist=Math.hypot(p.x-x,p.y-y); if(p.name && dist<nd){nd=dist;nearIdx=i;} });
    }
    if (nearIdx !== -1) setPendingDrop({ name, idx: nearIdx, cx: e.clientX, cy: e.clientY });
  };

  const nomCurt = (p, n = 9) => (p?.shirtName || p?.name?.split(' ')[0] || '').slice(0, n);
  const renderBench = p => (
    <div key={p.name} className="flex flex-col items-center gap-1 w-14 shrink-0 cursor-grab select-none" style={{ touchAction: isMobile ? 'pan-x' : 'none' }}
      onPointerDown={e => onBenchDown(p.name, e)} onPointerMove={onBenchMove} onPointerUp={onBenchUp} onPointerCancel={onBenchUp}>
      <span className="rounded-full p-[2px] border-2 pointer-events-none" style={{ borderStyle: p.extra ? 'dashed' : 'solid', borderColor: late.includes(p.name) ? LATE_COLOR : '#E5C07B' }}><Cara p={p} size={44} className="block"/></span>
      <span className="text-[13px] font-semibold leading-tight truncate max-w-full">{nomCurt(p, 8)}</span>
      {p.status === 'lesionat' && <span className="text-xs text-garnet-clar leading-none">lesionat</span>}
    </div>
  );
  const EINA = 'min-h-[44px] px-3 rounded-lg inline-flex items-center justify-center gap-2 font-semibold transition-colors';
  const OPCIO = 'w-full min-h-[48px] px-4 text-left flex items-center gap-3 font-semibold hover:bg-ink-700';
  const Finestra = ({ titol, onClose, children, peu }) => (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/75" onClick={e => e.target === e.currentTarget && onClose()} onKeyDown={e => e.key === 'Escape' && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={titol} className="w-full md:max-w-lg max-h-[92dvh] flex flex-col bg-ink-850 rounded-t-2xl md:rounded-2xl">
        <div className="flex items-center justify-between pl-5 pr-2 pt-3"><h2 className="font-display font-extrabold text-3xl">{titol}</h2><button type="button" autoFocus aria-label="Tancar" onClick={onClose} className="w-11 h-11 flex items-center justify-center"><X className="w-5 h-5"/></button></div>
        <div className="px-5 pb-5 pt-2 overflow-y-auto flex-1">{children}</div>
        {peu && <div className="px-5 py-4 border-t border-ratlla pb-[max(1rem,env(safe-area-inset-bottom))]">{peu}</div>}
      </div>
    </div>
  );

  return (
    <div>
      {teamMsg && <div role="status" className="fixed bottom-3 md:bottom-8 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-lg bg-crema text-ink-950 font-semibold whitespace-nowrap">{teamMsg}</div>}
      {canUndo && <button type="button" onClick={recoverMine} className="mb-3 min-h-[44px] inline-flex items-center gap-2 text-gold font-semibold"><Undo2 className="w-[18px] h-[18px]"/>Recuperar la meva pissarra d'abans</button>}

      <div className="flex items-center gap-1.5 md:gap-2 md:flex-wrap mb-2 md:mb-3 mob:-mx-2">
        <button type="button" onClick={() => goBack('/tactica')} aria-label="Tornar a les jugades" className="md:hidden w-11 h-11 shrink-0 flex items-center justify-center text-sorra"><ArrowLeft className="w-6 h-6"/></button>
        {mode === 'f7' && <div role="group" aria-label="Fase" className="flex rounded-lg bg-ink-800">{[['atac', 'Atac'], ['defensa', 'Defensa']].map(([k, l]) => <button key={k} type="button" aria-pressed={phase === k} onClick={() => switchPhase(k)} className={`${EINA} ${phase === k ? 'bg-crema text-ink-950' : 'text-sorra hover:text-crema'}`}>{l}</button>)}</div>}
        {mode === 'f7' && <label><span className="sr-only">Sistema</span><select value={formation} onChange={e => switchFormation(e.target.value)} className="min-h-[44px] rounded-lg bg-ink-800 px-2 md:px-3 text-[16px] font-semibold tabular-nums">{Object.keys(FORMATIONS_F7).map(k => <option key={k} value={k}>{k}</option>)}</select></label>}
        <div className="flex items-center gap-1 ml-auto">
          {hasSubs && <button type="button" onClick={swapSubs} title="Els suplents entren i els titulars surten" className={`${EINA} mob:hidden text-blau hover:bg-ink-800`}><ArrowLeftRight className="w-5 h-5"/><span className="hidden sm:inline">Canviar</span><span className="sr-only sm:hidden">Canviar suplents i titulars</span></button>}
          <button type="button" onClick={() => setShowConv(true)} className={`${EINA} mob:hidden hover:bg-ink-800`}><Users className="w-5 h-5"/><span className="sr-only sm:not-sr-only">Convocats</span></button>
          <button type="button" aria-pressed={showRivals} onClick={() => setShowRivals(v => !v)} className={`${EINA} mob:hidden hover:bg-ink-800 ${showRivals ? '' : 'text-pols'}`}><span aria-hidden className={`w-4 h-4 rounded-full border-2 border-garnet-clar ${showRivals ? 'bg-garnet' : ''}`}/><span className="sr-only sm:not-sr-only">Rivals</span></button>
          <div className="relative">
            <button type="button" aria-expanded={showMore} aria-label="Més opcions" onClick={() => setShowMore(v => !v)} className={`${EINA} hover:bg-ink-800`}><MoreHorizontal className="w-5 h-5"/></button>
            {showMore && <>
              <div className="fixed inset-0 z-30" onClick={() => setShowMore(false)}/>
              <div className="absolute right-0 top-full mt-1 z-40 w-72 bg-ink-800 rounded-xl py-2 shadow-2xl shadow-black/60" onClick={() => setShowMore(false)}>
                <button type="button" onClick={() => setShowConv(true)} className={`${OPCIO} md:hidden`}><Users className="w-5 h-5"/>Convocats</button>
                <button type="button" onClick={() => setShowRivals(v => !v)} className={`${OPCIO} md:hidden`}><span aria-hidden className={`w-5 h-5 rounded-full border-2 border-garnet-clar ${showRivals ? 'bg-garnet' : ''}`}/>{showRivals ? 'Amagar els rivals' : 'Ensenyar els rivals'}</button>
                <button type="button" onClick={publishBoard} disabled={publishing} className={`${OPCIO} text-gold`}><Users className="w-5 h-5"/>Desar per a tot l'equip</button>
                <button type="button" onClick={shareBoard} className={OPCIO}><Send className="w-5 h-5"/>Enviar enllaç</button>
                <button type="button" onClick={() => setRecording(v => !v)} className={OPCIO}><Video className="w-5 h-5"/>{recording ? 'Parar de gravar' : 'Gravar una jugada'}</button>
                <button type="button" onClick={reset} className={OPCIO}><RotateCcw className="w-5 h-5"/>Tornar a començar</button>
                <div role="group" aria-label="Camp" className="flex gap-1 px-3 pt-2 mt-2 border-t border-ink-600" onClick={e => e.stopPropagation()}>{Object.entries(MODES).map(([k, { label }]) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => switchMode(k)} className={`flex-1 min-h-[44px] rounded-lg text-sm font-semibold ${mode === k ? 'bg-crema text-ink-950' : 'text-sorra hover:bg-ink-700'}`}>{label}</button>)}</div>
              </div></>}
          </div>
        </div>
        {publishing && <span role="status" className="text-gold font-semibold">Desant…</span>}
      </div>

      <div className="md:grid md:grid-cols-[minmax(0,1fr)_17rem] md:gap-10">
        <div className="-mx-4 md:mx-0" style={{ touchAction: 'pan-y' }}>
          <svg ref={svgRef} viewBox={`0 0 ${VB_W} ${VB_H}`} width="100%" className="select-none block mx-auto md:rounded-xl" style={{ touchAction: 'pan-y', maxWidth: isMobile ? `calc((100svh - 204px) * ${VB_W / VB_H})` : '100%', maxHeight: isMobile ? undefined : 'calc(100vh - 150px)' }}>
            <defs><filter id="ballGlow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="1.8" result="coloredBlur"/><feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
            <rect width={VB_W} height={VB_H} fill="#0D0B0B" rx={8}/>
            <rect x={F.x} y={F.y} width={F.w} height={F.h} fill="#1c3d1c"/>
            <FieldLines mode={mode}/>
            {showRivals && rivalPos.map((pos, i) => <RivalToken key={`r-${i}`} pos={pos} idx={i} onDown={onRivDown} onMove={onRivMove} onUp={onRivUp} adaptiveR={adaptiveR}/>)}
            {fieldPlayers.map((p, i) => !p.name ? (
              <circle key={`e-${i}`} cx={p.x} cy={p.y} r={adaptiveR} fill="rgba(0,0,0,0.25)" stroke={SUB_COLOR} strokeWidth={1.5} strokeDasharray="3 3"/>
            ) : (
              <OwnToken key={`o-${i}-${p.name}`} p={p} idx={i} info={getInfo(p.name)} late={late.includes(p.name)} onDown={onOwnDown} onMove={onOwnMove} onUp={onOwnUp} adaptiveR={adaptiveR}/>
            ))}
            {fieldPlayers.map((p, i) => p.sub && (
              <SubToken key={`s-${i}-${p.sub}`} p={p} info={getInfo(p.sub)} late={late.includes(p.sub)} adaptiveR={adaptiveR}
                others={[...fieldPlayers.filter((_, j) => j !== i), ...(showRivals ? rivalPos : [])]} moves={fieldPlayers.some(fp => fp.name === p.sub)} onRemove={() => removeSub(i)}/>
            ))}
            {pendingDrop && fieldPlayers[pendingDrop.idx] && <circle cx={fieldPlayers[pendingDrop.idx].x} cy={fieldPlayers[pendingDrop.idx].y} r={adaptiveR + 7} fill="none" stroke="#fff" strokeWidth={2.5} strokeDasharray="5 4"/>}
            <Ball ball={ball} onDown={onBallDown} onMove={onBallMove} onUp={onBallUp}/>
          </svg>
        </div>

        <div className="mt-1 md:mt-0 space-y-6 min-w-0">
          <section>
            <div className="flex items-center justify-between gap-2 min-h-[44px] md:mb-1">
              <h2 className="font-display font-bold text-xl md:text-2xl">{benchPlayers.length ? `Banqueta (${benchPlayers.length})` : 'Tots al camp'}</h2>
              {recording ? <Boto className="md:hidden !min-h-[40px]" onClick={captureFrame}><Camera className="w-[18px] h-[18px]"/>Capturar ({frames.length})</Boto>
                : hasSubs && <button type="button" onClick={swapSubs} className="md:hidden min-h-[44px] inline-flex items-center gap-2 font-semibold text-blau"><ArrowLeftRight className="w-[18px] h-[18px]"/>Entren els suplents</button>}
            </div>
            <div className="flex md:flex-wrap gap-3 overflow-x-auto no-scrollbar pb-1">
              {benchPlayers.map(renderBench)}{isMobile && latePlayers.map(renderBench)}
              <button type="button" onClick={() => setShowConv(true)} className="flex flex-col items-center gap-1 w-14 shrink-0 text-sorra hover:text-gold"><span className="w-[52px] h-[52px] rounded-full border-2 border-dashed border-current flex items-center justify-center"><Plus className="w-5 h-5"/></span><span className="text-[13px] font-semibold">Extra</span></button>
            </div>
          </section>
          {!isMobile && latePlayers.length > 0 && <section><h2 className="font-display font-bold text-2xl mb-3" style={{ color: LATE_COLOR }}>Arriben tard</h2><div className="flex md:flex-wrap gap-3 overflow-x-auto no-scrollbar pb-1">{latePlayers.map(renderBench)}</div></section>}
          {unavailable.length > 0 && <p className="text-sorra"><b className="text-crema">No venen: </b>{unavailable.map(n => nomCurt(getInfo(n) || { name: n }, 14)).join(', ')}</p>}
          <p className="text-pols max-w-prose">Arrossega un jugador damunt d'un altre per canviar-los o fer-lo suplent. Doble toc per treure'l del camp.</p>
        </div>
      </div>

      {recording && (
        <section className="mt-8 border-t-2 border-garnet pt-5">
          <h2 className="font-display font-extrabold text-3xl">Gravant una jugada</h2>
          <p className="text-sorra max-w-prose mt-1">Col·loca les fitxes i prem «Capturar fase». Repeteix-ho per a cada moment: el moviment i les fletxes surten sols.</p>
          <div className="flex gap-2 flex-wrap my-4">
            <Boto onClick={captureFrame}><Camera className="w-[18px] h-[18px]"/>Capturar fase</Boto>
            <Boto tone="quiet" className="disabled:opacity-40" disabled={frames.length < 2} onClick={() => setPreview(buildDrill())}>Previsualitzar</Boto>
            <Boto tone="quiet" className="disabled:opacity-40" disabled={frames.length < 2} onClick={() => setShowSave(true)}>Desar</Boto>
          </div>
          <ol>{frames.map((f, i) => (
            <li key={i} className="flex items-center gap-2 border-t border-ratlla min-h-[56px]">
              <button type="button" onClick={() => restoreFrame(i)} aria-label={`Tornar a posar la fase ${i + 1} al camp`} className="w-11 h-11 shrink-0 font-display font-extrabold text-2xl text-gold">{i + 1}</button>
              <input value={f.note} onChange={e => setFrameNote(i, e.target.value)} aria-label={`Què passa a la fase ${i + 1}`} placeholder="Què passa en aquesta fase?" className="flex-1 min-w-0 min-h-[44px] bg-transparent text-[16px] placeholder:text-pols"/>
              <button type="button" onClick={() => removeFrame(i)} aria-label={`Esborrar la fase ${i + 1}`} className="w-11 h-11 shrink-0 flex items-center justify-center text-pols hover:text-garnet-clar"><Trash2 className="w-5 h-5"/></button>
            </li>))}</ol>
        </section>
      )}

      {preview && Finestra({ titol: 'Previsualització', onClose: () => setPreview(null), children: <DrillPlayer drill={preview} autoPlay estret/> })}

      {showSave && Finestra({ titol: 'Desar la jugada', onClose: () => setShowSave(false), children: <div className="space-y-5">
        <label className="block"><span className="block text-sorra mb-1">Nom</span><input value={meta.title} onChange={e => setMeta(m => ({ ...m, title: e.target.value }))} placeholder="Pressió alta al seu treta" className="w-full min-h-[48px] rounded-lg bg-ink-800 px-3 text-[16px] placeholder:text-pols"/></label>
        <div role="group" aria-label="De quin tipus" className="flex flex-wrap gap-2">{Object.entries(DRILL_CATEGORIES).map(([k, c]) => <button key={k} type="button" aria-pressed={meta.category === k} onClick={() => setMeta(m => ({ ...m, category: k }))} className={`${EINA} ${meta.category === k ? 'bg-crema text-ink-950' : 'bg-ink-800 text-sorra'}`}>{c.label}</button>)}</div>
        <p className="text-sorra">Es desa en aquest aparell i surt a Jugades. Perquè la vegi tot l'equip, baixa el fitxer i afegeix-lo a <code>src/drills.js</code>.</p>
      </div>, peu: <div className="flex gap-3"><Boto tone="quiet" onClick={exportDrill}><Download className="w-[18px] h-[18px]"/>Fitxer</Boto><Boto className="flex-1" onClick={saveDrill}>Desar</Boto></div> })}

      {pendingDrop && (() => {
        const target = fieldPlayers[pendingDrop.idx]?.name, short = n => getInfo(n)?.shirtName || n.split(' ')[0], intern = pendingDrop.fromIdx != null, a = short(pendingDrop.name), b = short(target);
        const left = Math.min(Math.max(pendingDrop.cx - 145, 8), window.innerWidth - 298);
        // Que no tapi el titular: a sota si és a dalt de la pantalla, a sobre si és a baix
        const top = pendingDrop.cy < window.innerHeight / 2 ? Math.min(pendingDrop.cy + 34, window.innerHeight - 190) : Math.max(pendingDrop.cy - 34 - 160, 8);
        return (
          <div className="fixed inset-0 z-[9998]" onClick={() => setPendingDrop(null)}>
            <div role="dialog" aria-label={`${a} i ${b}`} className="absolute w-[290px] bg-ink-800 rounded-xl py-2 shadow-2xl shadow-black/70" style={{ left, top }} onClick={e => e.stopPropagation()}>
              <button type="button" autoFocus onClick={() => resolveDrop(false)} className="w-full px-4 py-3 text-left hover:bg-ink-700"><b className="block text-gold text-lg leading-tight">{intern ? 'Intercanviar posicions' : 'Substituir'}</b><span className="text-sorra">{intern ? `${a} i ${b} es canvien de lloc` : `Entra ${a}, ${b} va a la banqueta`}</span></button>
              <button type="button" onClick={() => resolveDrop(true)} className="w-full px-4 py-3 text-left hover:bg-ink-700"><b className="block text-blau text-lg leading-tight">Suplent</b><span className="text-sorra">{intern ? `Quan surti ${b}, ${a} passa al seu lloc` : `${a} queda de suplent de ${b}`}</span></button>
            </div>
          </div>
        );
      })()}

      {ghost && <div className="fixed z-[9999] pointer-events-none rounded-full p-[2px] border-2 border-gold bg-ink-950" style={{ left: ghost.x - 30, top: ghost.y - 30 }}><Cara p={getInfo(ghost.name) || { name: ghost.name }} size={52} className="block"/></div>}

      {showConv && Finestra({ titol: 'Convocatòria', onClose: () => setShowConv(false), children: <>
        <p className="text-sorra mb-2">Qui arriba tard surt marcat en taronja. També el pots posar de titular o de suplent.</p>
        {roster.map(p => { const st = statusOf(p.name); return (
          <div key={p.name} className="flex items-center gap-3 border-t border-ratlla min-h-[60px]">
            <Cara p={p} size={38} className={st === 'no' ? 'opacity-40 grayscale' : ''}/>
            <span className={`flex-1 min-w-0 font-display font-bold text-xl truncate ${st === 'no' ? 'text-pols line-through' : ''}`}>{p.shirtName || p.name}{p.status === 'lesionat' && <span className="ml-2 font-sans font-normal text-sm text-garnet-clar">lesionat</span>}</span>
            <div role="group" aria-label={p.name} className="flex shrink-0">
              {[['ve', 'Ve', '#E5C07B'], ['tard', 'Tard', LATE_COLOR], ...(p.extra ? [] : [['no', 'No', '#EE6C56']])].map(([k, l, c]) => <button key={k} type="button" onClick={() => setStatus(p.name, k)} aria-pressed={st === k} className="min-w-[46px] min-h-[44px] px-2 rounded-lg font-semibold text-pols hover:text-crema" style={st === k ? { background: c, color: '#0D0B0B' } : undefined}>{l}</button>)}
              {p.extra && <button type="button" onClick={() => removeExtra(p.name)} aria-label={`Treure ${p.name}`} className="w-[46px] h-11 flex items-center justify-center text-pols hover:text-garnet-clar"><X className="w-5 h-5"/></button>}
            </div>
          </div>); })}
      </>, peu: <>
        <form onSubmit={e => { e.preventDefault(); addExtra(); }} className="flex gap-2 mb-3"><input value={extraName} onChange={e => setExtraName(e.target.value)} maxLength={12} placeholder="Jugador de fora (nom)" aria-label="Nom del jugador extra" className="flex-1 min-w-0 min-h-[48px] rounded-lg bg-ink-800 px-3 text-[16px] placeholder:text-pols"/><Boto type="submit" tone="quiet">Afegir</Boto></form>
        <Boto className="w-full" onClick={() => setShowConv(false)}>Fet</Boto></> })}
    </div>
  );
}
