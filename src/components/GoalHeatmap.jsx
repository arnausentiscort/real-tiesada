import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Pause, Play } from 'lucide-react';
import { Boto, Capcalera, H2, Tornar } from './ui.jsx';
import { useSeason } from '../SeasonContext.jsx';
import { FORMATS, getMatchFormat } from '../formats.js';
import GoalFrame from './pitch/GoalFrame.jsx';
import Pitch from './pitch/Pitch.jsx';

const ACCENT = '#E5C07B';
const BASE = import.meta.env.BASE_URL;

const PLAYER_COLORS = {
  'Arnau Sentis': '#E5C07B', 'Roger Miro':   '#61AFEF',
  'Oriol Tomas':  '#98C379', 'Paco Montero': '#E06C75',
  'Andreu Cases': '#C678DD', 'Pau Ibañez':   '#56B6C2',
  'Joan Medina':  '#D19A66', 'Roi Seoane':   '#BE5046',
  'Ivan Mico':    '#ABB2BF', 'Marc Farreras':'#4EC9B0',
  'Chengzhi Li':  '#F0A500',
};

// ── Bezier helpers ────────────────────────────────────────────────
function bezierCP(from, to, kick = 28) {
  return {
    x: (from.x + to.x) / 2,
    y: (from.y + to.y) / 2 - kick,
  };
}
function bezierAt(t, p0, cp, p1) {
  const mt = 1 - t;
  return {
    x: mt*mt*p0.x + 2*mt*t*cp.x + t*t*p1.x,
    y: mt*mt*p0.y + 2*mt*t*cp.y + t*t*p1.y,
  };
}
function bezierPathD(p0, cp, p1) {
  return `M${p0.x},${p0.y} Q${cp.x},${cp.y} ${p1.x},${p1.y}`;
}

// ── Jitter ────────────────────────────────────────────────────────
function jitter(goals) {
  const THRESH = 18;
  const result = goals.map(g => ({...g, _sx:g.shotPos?.x, _sy:g.shotPos?.y, _gx:g.goalPos?.x, _gy:g.goalPos?.y}));
  const offsets = [[0,0],[14,-10],[-14,10],[10,16],[-10,-16],[18,0],[-18,0],[0,18],[0,-18]];
  result.forEach((g,i) => {
    if (!g.shotPos) return;
    let gi = 0;
    for (let j=0;j<i;j++) {
      if (!result[j].shotPos) continue;
      const dx=result[j]._sx-g.shotPos.x, dy=result[j]._sy-g.shotPos.y;
      if (Math.sqrt(dx*dx+dy*dy)<THRESH) gi++;
    }
    if (gi>0) { const o=offsets[gi%offsets.length]; g._sx=g.shotPos.x+o[0]; g._sy=g.shotPos.y+o[1]; }
  });
  result.forEach((g,i) => {
    if (!g.goalPos) return;
    let gi = 0;
    for (let j=0;j<i;j++) {
      if (!result[j].goalPos) continue;
      const dx=result[j]._gx-g.goalPos.x, dy=result[j]._gy-g.goalPos.y;
      if (Math.sqrt(dx*dx+dy*dy)<THRESH) gi++;
    }
    if (gi>0) { const o=offsets[gi%offsets.length]; g._gx=g.goalPos.x+o[0]; g._gy=g.goalPos.y+o[1]; }
  });
  return result;
}

function getVideoUrl(matches, goal) {
  const match = matches.find(m => m.id === goal.matchId);
  if (!match) return null;
  const [min, sec] = (goal.time||'0:0').split(':').map(Number);
  const secs = Math.max(0, min*60+(sec||0)-1);
  if (match.vimeoId)   return `https://vimeo.com/${match.vimeoId}#t=${secs}s`;
  if (match.youtubeId) return `https://www.youtube.com/watch?v=${match.youtubeId}&t=${secs}s`;
  return null;
}
const getDorsal = (roster, name) => roster.find(r=>r.name===name)?.number ?? null;
const getShirt  = (roster, name) => roster.find(r=>r.name===name)?.shirtName || name?.split(' ')[0] || '?';

// ── Hook: pilota amb bezier, trail, spin i fase 2 cap a porteria ──
function useBallAnimation(goal) {
  const [ballPos,    setBallPos]    = useState(null);
  const [trail,      setTrail]      = useState([]);
  const [spin,       setSpin]       = useState(0);
  const [impact,     setImpact]     = useState(false);
  const [goalRipple, setGoalRipple] = useState(false);
  const rafRef   = useRef(null);
  const trailRef = useRef([]);
  const spinRef  = useRef(0);

  const animate = useCallback(() => {
    if (!goal?._sx) return;
    const A    = goal.assistPos;
    const C    = goal.conductPos;
    const S    = { x: goal._sx, y: goal._sy };
    const GOAL = { x: 782, y: 210 }; // centre porteria rival al PitchSVG

    // Fase 1: assist/conducció → shotPos
    const segs1 = [];
    if (A && C) {
      segs1.push({ p0:A, cp:bezierCP(A,C,22), p1:C, dur:480 });
      segs1.push({ p0:C, cp:bezierCP(C,S,16), p1:S,  dur:340 });
    } else if (A) {
      segs1.push({ p0:A, cp:bezierCP(A,S,30), p1:S, dur:560 });
    } else if (C) {
      segs1.push({ p0:C, cp:bezierCP(C,S,18), p1:S, dur:370 });
    }

    // Fase 2: shotPos → porteria (arc lleuger)
    const goalCP = { x: (S.x + GOAL.x) / 2, y: (S.y + GOAL.y) / 2 - 20 };
    const seg2   = { p0: S, cp: goalCP, p1: GOAL, dur: 430 };

    let phase = segs1.length ? 1 : 2;
    let segIdx = 0, startTime = null, lastPos = null;

    setImpact(false); setGoalRipple(false);
    if (phase === 2) { setBallPos({ ...S }); setImpact(true); }

    const tick = (ts) => {
      if (!startTime) startTime = ts;

      // Transició fase 1 → fase 2
      if (phase === 1 && !segs1[segIdx]) {
        setBallPos({ ...S }); setImpact(true);
        phase = 2; startTime = null; lastPos = null;
        trailRef.current = [];
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const seg  = phase === 1 ? segs1[segIdx] : seg2;
      const t    = Math.min((ts - startTime) / seg.dur, 1);
      const ease = t < 0.5 ? 4*t*t*t : 1 - (-2*t+2)**3/2;
      const pos  = bezierAt(ease, seg.p0, seg.cp, seg.p1);

      if (lastPos) {
        const d = Math.sqrt((pos.x-lastPos.x)**2 + (pos.y-lastPos.y)**2);
        spinRef.current = (spinRef.current + d * 9) % 360;
        setSpin(spinRef.current);
      }
      lastPos = pos;
      trailRef.current = [...trailRef.current.slice(-9), { x: pos.x, y: pos.y }];
      setBallPos({ x: pos.x, y: pos.y });
      setTrail([...trailRef.current]);

      if (t >= 1) {
        if (phase === 1) { segIdx++; startTime = null; rafRef.current = requestAnimationFrame(tick); }
        else {
          // Fase 2 acabada → ripple + desaparèixer
          setGoalRipple(true);
          setTrail([]);
          setTimeout(() => setBallPos(null), 650);
        }
      } else {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    trailRef.current = []; spinRef.current = 0;
    setTimeout(() => { rafRef.current = requestAnimationFrame(tick); }, 200);
  }, [goal]);

  useEffect(() => {
    setBallPos(null); setTrail([]); setSpin(0); setImpact(false); setGoalRipple(false);
    trailRef.current = []; spinRef.current = 0;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (goal) animate();
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [goal, animate]);

  return { ballPos, trail, spin, impact, goalRipple };
}

// ── CSS animations (string injectable in SVG defs) ────────────────
const SVG_ANIMATIONS = `
  @keyframes goalPop   { 0%{opacity:0;transform:scale(0.2)} 65%{transform:scale(1.25)} 100%{opacity:1;transform:scale(1)} }
  @keyframes drawPath  { from{stroke-dashoffset:1} to{stroke-dashoffset:0} }
  @keyframes svgRipple { 0%{opacity:0.65;transform:scale(1)} 100%{opacity:0;transform:scale(4.5)} }
  @keyframes netFlash  { 0%{opacity:0.35} 60%{opacity:0.5} 100%{opacity:0.07} }
  @keyframes impactPop { 0%{opacity:0.8;transform:scale(0.5)} 100%{opacity:0;transform:scale(3.5)} }
  @keyframes floatNum  { 0%{opacity:0;transform:translateY(4px)} 100%{opacity:0.7;transform:translateY(0)} }
  @keyframes bigRipple { 0%{opacity:0.85;transform:scale(1)} 100%{opacity:0;transform:scale(9)} }
  @keyframes ballSink  { 0%{opacity:1;transform:scale(1)} 80%{opacity:0.4;transform:scale(0.3)} 100%{opacity:0;transform:scale(0.05)} }
  @media (prefers-reduced-motion: reduce) { svg * { animation-duration: 1ms !important; animation-iteration-count: 1 !important; animation-delay: 0s !important; } }
  @keyframes netBurst  { 0%{opacity:0;fill-opacity:0.18} 25%{opacity:1;fill-opacity:0.45} 100%{opacity:0;fill-opacity:0} }
`;

// ── Hook: pilota al GoalSVG — paràbola des del centre → goalPos ───
function useGoalBallAnimation(goal, format) {
  const [frame,  setFrame]  = useState(null);
  const [ripple, setRipple] = useState(false);
  const rafRef   = useRef(null);
  const trailRef = useRef([]);

  useEffect(() => {
    setFrame(null); setRipple(false);
    trailRef.current = [];
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (!goal?.goalPos) return;

    // Escala respecte al camp de fs5 (referència original) — un camp
    // més alt (f7) allarga l'arc de la paràbola i la pilota d'aproximació.
    const scale = format.pitch.h / FORMATS.fs5.pitch.h;

    const GP = goal.goalPos;
    const p0 = { x: format.goal.w / 2, y: format.goal.h / 2 }; // centre del camp (GoalSVG coords)
    const p1 = { x: GP.x, y: GP.y };
    // Paràbola: punt de control ben per sobre del punt mig (trajectòria d'arc alt)
    const cp = {
      x: (p0.x + p1.x) / 2,
      y: Math.min(p0.y, p1.y) - 90 * scale,
    };

    const FLY_DUR  = 680;
    const SINK_DUR = 500;
    let startTime = null;
    let sinking   = false;
    let sinkStart = null;

    const tick = (ts) => {
      if (!startTime) startTime = ts;

      if (!sinking) {
        const rawT = Math.min((ts - startTime) / FLY_DUR, 1);
        const ease = rawT < 0.5 ? 4*rawT*rawT*rawT : 1 - Math.pow(-2*rawT+2, 3)/2;
        const pos  = bezierAt(ease, p0, cp, p1);
        // Mida decreix en apropar-se (perspectiva)
        const r = (9 - rawT * 2) * scale;
        trailRef.current = [...trailRef.current.slice(-8), { x: pos.x, y: pos.y }];
        setFrame({ x: pos.x, y: pos.y, r, alpha: 1, trail: [...trailRef.current] });

        if (rawT >= 1) {
          sinking = true; sinkStart = ts;
          setRipple(true);
          trailRef.current = [];
        }
        rafRef.current = requestAnimationFrame(tick);
      } else {
        const sinkT = Math.min((ts - sinkStart) / SINK_DUR, 1);
        const ease  = sinkT * sinkT;
        const r     = 7 * (1 - ease * 0.93);
        const alpha = 1 - ease;
        if (r > 0.4) {
          setFrame({ x: GP.x, y: GP.y, r, alpha, trail: [] });
          rafRef.current = requestAnimationFrame(tick);
        } else {
          setFrame(null);
        }
      }
    };

    setTimeout(() => { rafRef.current = requestAnimationFrame(tick); }, 200);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [goal, format]);

  return { frame, ripple };
}

// ── Camp SVG ──────────────────────────────────────────────────────
function PitchSVG({ goals, activeGoal, setActiveGoal, format, roster }) {
  const activeGoalData = activeGoal !== null ? goals[activeGoal] : null;
  const { ballPos, trail, spin, impact, goalRipple } = useBallAnimation(activeGoalData);

  const activeColor = activeGoalData ? (PLAYER_COLORS[activeGoalData.scorer] || ACCENT) : ACCENT;
  const A  = activeGoalData?.assistPos;
  const C  = activeGoalData?.conductPos;
  const S  = activeGoalData ? { x: activeGoalData._sx, y: activeGoalData._sy } : null;
  const PITCH_GOAL = { x: 782, y: 210 };

  // Bezier paths per al trajecte actiu
  const pathAssist  = A && (C||S) ? bezierPathD(A, bezierCP(A, C||S, 22), C||S) : null;
  const pathConduct = C && S       ? bezierPathD(C, bezierCP(C, S,    16), S)    : null;
  const pathShot    = !C && A && S ? null : null; // ja cobert per pathAssist si no hi ha C

  // Gradient id únic per cada gol actiu
  const gradId = `tg-${activeGoal}`;
  const gradFrom = A || C || S;

  return (
    <Pitch format={format}>
      <defs>
        <style>{SVG_ANIMATIONS}</style>

        {/* Gradient del trajecte actiu */}
        {S && gradFrom && (
          <linearGradient id={gradId} gradientUnits="userSpaceOnUse"
            x1={gradFrom.x} y1={gradFrom.y} x2={S.x} y2={S.y}>
            <stop offset="0%"   stopColor={activeColor} stopOpacity="0.1"/>
            <stop offset="100%" stopColor={activeColor} stopOpacity="0.85"/>
          </linearGradient>
        )}

        <radialGradient id="ballgrad" cx="35%" cy="30%">
          <stop offset="0%"   stopColor="#fff"/>
          <stop offset="55%"  stopColor="#e8e8e8"/>
          <stop offset="100%" stopColor="#b0b0b0"/>
        </radialGradient>
        <filter id="softglow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="blur"/>
          <feComposite in="SourceGraphic" in2="blur" operator="over"/>
        </filter>
      </defs>

      {/* Calor de fons — blobs acumulats */}
      {goals.map((g,i) => g._sx && (
        <circle key={`heat-${i}`} cx={g._sx} cy={g._sy} r="30"
          fill={PLAYER_COLORS[g.scorer]||ACCENT} opacity="0.055"/>
      ))}

      {/* Gols inactius — pilota real amb dorsal */}
      {goals.map((g, idx) => {
        if (!g._sx || idx === activeGoal) return null;
        const color  = PLAYER_COLORS[g.scorer] || ACCENT;
        const dorsal = getDorsal(roster, g.scorer);
        const num    = idx + 1;
        return (
          <g key={idx} onClick={() => setActiveGoal(idx === activeGoal ? null : idx)}
            style={{cursor:'pointer', opacity: activeGoal !== null ? 0.55 : 1, transition:'opacity 0.3s'}}>
            {/* Traces molt discretes */}
            {g.assistPos && <line x1={g.assistPos.x} y1={g.assistPos.y} x2={g._sx} y2={g._sy} stroke={color} strokeWidth="0.7" strokeDasharray="3,4" opacity="0.15"/>}
            {g.conductPos && <line x1={g.conductPos.x} y1={g.conductPos.y} x2={g._sx} y2={g._sy} stroke={color} strokeWidth="0.7" strokeDasharray="2,3" opacity="0.15"/>}
            {/* Ombra */}
            <ellipse cx={g._sx+1.5} cy={g._sy+2.5} rx="6" ry="3.5" fill="rgba(0,0,0,0.25)"/>
            {/* Pilota */}
            <circle cx={g._sx} cy={g._sy} r="8.5" fill={color} opacity="0.82"
              stroke="rgba(255,255,255,0.25)" strokeWidth="1"
              style={{transformOrigin:`${g._sx}px ${g._sy}px`, animation:`goalPop 0.4s cubic-bezier(0.34,1.56,0.64,1) ${idx*0.07}s both`}}/>
            {/* Costura */}
            <path d={`M${g._sx-3.5},${g._sy-1} Q${g._sx},${g._sy-4.5} ${g._sx+3.5},${g._sy-1}`} fill="none" stroke="rgba(0,0,0,0.22)" strokeWidth="0.8"/>
            {/* Dorsal */}
            <text x={g._sx} y={g._sy} textAnchor="middle" dominantBaseline="middle"
              fontSize={dorsal!==null&&dorsal>=10?'4.8':'5.8'} fontWeight="900"
              fill="rgba(0,0,0,0.85)" style={{pointerEvents:'none'}}>
              {dorsal??'?'}
            </text>
            {/* Número del gol */}
            <text x={g._sx} y={g._sy-13} textAnchor="middle"
              fontSize="5.5" fontWeight="bold" fill="rgba(255,255,255,0.5)"
              style={{pointerEvents:'none', animation:`floatNum 0.4s ease ${idx*0.07+0.1}s both`}}>
              #{num}
            </text>
          </g>
        );
      })}

      {/* Gol actiu — trajecte complet + pilota */}
      {activeGoal !== null && S && (() => {
        const g = goals[activeGoal];
        if (!g._sx) return null;

        return (
          <g>
            {/* Aura de focus difuminada */}
            <circle cx={S.x} cy={S.y} r="40" fill={activeColor} opacity="0.07" filter="url(#softglow)"/>

            {/* Trajecte assist — bezier animat */}
            {A && (
              <>
                <path key={`ass-${activeGoal}`}
                  d={pathAssist}
                  fill="none" stroke="#61AFEF" strokeWidth="2" opacity="0.5"
                  pathLength="1" strokeDasharray="1" strokeDashoffset="1"
                  style={{animation:'drawPath 0.55s ease-out 0.1s forwards'}}/>
                <circle cx={A.x} cy={A.y} r="5" fill="#61AFEF" opacity="0.7"
                  style={{animation:`goalPop 0.3s ease 0.1s both`}}/>
              </>
            )}

            {/* Trajecte conducció */}
            {C && S && (
              <>
                <path key={`cnd-${activeGoal}`}
                  d={pathConduct}
                  fill="none" stroke={activeColor} strokeWidth="2" opacity="0.45"
                  strokeDasharray="5,3" pathLength="1"
                  style={{animation:'drawPath 0.4s ease-out 0.3s forwards', strokeDashoffset:'1'}}/>
                <rect x={C.x-3.5} y={C.y-3.5} width="7" height="7" rx="1"
                  fill={activeColor} opacity="0.65" transform={`rotate(45,${C.x},${C.y})`}/>
              </>
            )}

            {/* Gradient path complet (overlay lluminós) */}
            {A && S && (
              <path key={`grd-${activeGoal}`}
                d={bezierPathD(A, bezierCP(A, S, 30), S)}
                fill="none" stroke={`url(#${gradId})`} strokeWidth="1.5" opacity="0.35"
                pathLength="1" strokeDasharray="1" strokeDashoffset="1"
                style={{animation:'drawPath 0.7s ease-out 0.05s forwards'}}/>
            )}

            {/* Punt de tir gran */}
            <circle cx={S.x} cy={S.y} r="14" fill={activeColor}
              stroke="white" strokeWidth="1.5" opacity="0.95"
              style={{filter:`drop-shadow(0 0 8px ${activeColor}70)`, transformOrigin:`${S.x}px ${S.y}px`, animation:'goalPop 0.35s cubic-bezier(0.34,1.56,0.64,1) both'}}/>
            <text x={S.x} y={S.y} textAnchor="middle" dominantBaseline="middle"
              fontSize={getDorsal(roster, g.scorer)!==null&&getDorsal(roster, g.scorer)>=10?'7.5':'8.5'}
              fontWeight="900" fill="rgba(0,0,0,0.9)" style={{pointerEvents:'none'}}>
              {getDorsal(roster, g.scorer)??'?'}
            </text>

            {/* Anells expansius d'impacte */}
            {[0,1,2].map(i => (
              <circle key={`ring-${i}-${activeGoal}`} cx={S.x} cy={S.y} r="10"
                fill="none" stroke={activeColor} strokeWidth="1.5"
                style={{
                  transformOrigin:`${S.x}px ${S.y}px`,
                  animation:`svgRipple 1.4s ease-out ${i*0.32}s infinite`,
                  opacity:0,
                }}/>
            ))}

            {/* Anell d'impacte quan arriba la pilota */}
            {impact && [0,1].map(i => (
              <circle key={`imp-${i}`} cx={S.x} cy={S.y} r="6"
                fill="none" stroke="white" strokeWidth="2"
                style={{
                  transformOrigin:`${S.x}px ${S.y}px`,
                  animation:`impactPop 0.5s ease-out ${i*0.12}s forwards`,
                  opacity:0,
                }}/>
            ))}

            {/* TRAIL de la pilota */}
            {trail.map((pos, i) => {
              const prog = (i+1)/trail.length;
              return (
                <circle key={i} cx={pos.x} cy={pos.y}
                  r={3.5 * prog}
                  fill={activeColor}
                  opacity={0.35 * prog * 0.8}/>
              );
            })}

            {/* PILOTA */}
            {ballPos && (
              <g>
                <ellipse cx={ballPos.x+2} cy={ballPos.y+3.5} rx="5.5" ry="3" fill="rgba(0,0,0,0.3)"/>
                <circle cx={ballPos.x} cy={ballPos.y} r="7.5"
                  fill="url(#ballgrad)" stroke="rgba(0,0,0,0.3)" strokeWidth="0.7"
                  style={{filter: impact ? `drop-shadow(0 0 6px ${activeColor})` : 'none'}}/>
                <g style={{transformOrigin:`${ballPos.x}px ${ballPos.y}px`, transform:`rotate(${spin}deg)`}}>
                  <path d={`M${ballPos.x-3.5},${ballPos.y-1.2} Q${ballPos.x},${ballPos.y-5.5} ${ballPos.x+3.5},${ballPos.y-1.2}`}
                    fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="0.9"/>
                  <path d={`M${ballPos.x-4},${ballPos.y+1.5} Q${ballPos.x},${ballPos.y+5.5} ${ballPos.x+4},${ballPos.y+1.5}`}
                    fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="0.8"/>
                  <path d={`M${ballPos.x},${ballPos.y-7} L${ballPos.x},${ballPos.y+7}`}
                    stroke="rgba(0,0,0,0.15)" strokeWidth="0.6"/>
                </g>
              </g>
            )}

            {/* RIPPLE a la porteria quan la pilota hi arriba */}
            {goalRipple && (
              <g key={`pgr-${activeGoal}-${goalRipple}`}>
                {[0,1,2,3].map(i => (
                  <circle key={i} cx={PITCH_GOAL.x} cy={PITCH_GOAL.y} r="7"
                    fill="none"
                    stroke={i % 2 === 0 ? 'white' : activeColor}
                    strokeWidth={i < 2 ? 2.5 : 1.5}
                    style={{
                      transformOrigin: `${PITCH_GOAL.x}px ${PITCH_GOAL.y}px`,
                      animation: `bigRipple ${0.5+i*0.12}s ease-out ${i*0.1}s forwards`,
                    }}/>
                ))}
                <circle cx={PITCH_GOAL.x} cy={PITCH_GOAL.y} r="11"
                  fill={activeColor}
                  style={{
                    transformOrigin: `${PITCH_GOAL.x}px ${PITCH_GOAL.y}px`,
                    animation: 'netBurst 0.5s ease-out both',
                  }}/>
              </g>
            )}
          </g>
        );
      })()}
    </Pitch>
  );
}

// ── Porteria SVG ──────────────────────────────────────────────────
const GROUND_Y = 185;
function GoalSVG({ goals, activeGoal, setActiveGoal, format, roster }) {
  const activeGoalData = activeGoal !== null ? goals[activeGoal] : null;
  const { frame, ripple } = useGoalBallAnimation(activeGoalData, format);
  const w = format.goal.w;
  const netX = Array.from({ length: 9 }, (_, i) => (w / 10) * (i + 1));

  return (
    <GoalFrame format={format}>
      <defs>
        <style>{SVG_ANIMATIONS}</style>
        <radialGradient id="netbg" cx="50%" cy="0%">
          <stop offset="0%"   stopColor="rgba(255,255,255,0.03)"/>
          <stop offset="100%" stopColor="rgba(0,0,0,0)"/>
        </radialGradient>
        <radialGradient id="goalBallGrad" cx="35%" cy="30%">
          <stop offset="0%"   stopColor="#fff"/>
          <stop offset="55%"  stopColor="#e8e8e8"/>
          <stop offset="100%" stopColor="#b0b0b0"/>
        </radialGradient>
      </defs>

      {/* Interior porteria */}
      <rect x="0" y="0" width={w} height="200" fill="#070707"/>
      <rect x="0" y="0" width={w} height="200" fill="url(#netbg)"/>
      {/* Degradat profunditat */}
      <rect x="0" y="150" width={w} height="50" fill="rgba(0,0,0,0.25)"/>

      {/* 3D perspectiva */}
      <line x1="0" y1="0"   x2="-13"    y2="-13" stroke="#555" strokeWidth="1.8"/>
      <line x1={w} y1="0"   x2={w+13}  y2="-13" stroke="#555" strokeWidth="1.8"/>
      <line x1="0" y1="200" x2="-13"    y2="187" stroke="#444" strokeWidth="1.4"/>
      <line x1={w} y1="200" x2={w+13}  y2="187" stroke="#444" strokeWidth="1.4"/>
      <line x1="-13"    y1="-13" x2={w+13} y2="-13" stroke="#555" strokeWidth="1.5"/>
      <line x1="-13"    y1="-13" x2="-13"    y2="187" stroke="#444" strokeWidth="1"/>
      <line x1={w+13}  y1="-13" x2={w+13}  y2="187" stroke="#444" strokeWidth="1"/>

      {/* Xarxa */}
      {netX.map(x=>(
        <line key={`nv-${x}-${ripple}`} x1={x} y1="0" x2={x} y2="200"
          stroke="rgba(255,255,255,0.06)" strokeWidth="0.5"
          style={ripple ? {animation:'netFlash 0.7s ease-out both'} : {}}/>
      ))}
      {[40,80,120,160].map(y=>(
        <line key={`nh-${y}-${ripple}`} x1="0" y1={y} x2={w} y2={y}
          stroke="rgba(255,255,255,0.06)" strokeWidth="0.5"
          style={ripple ? {animation:`netFlash 0.7s ease-out ${y*0.002}s both`} : {}}/>
      ))}
      {/* Diagonals perspectiva xarxa */}
      {netX.map(x=>(
        <line key={`nd-${x}`} x1={x} y1="0" x2={x-13} y2="-13"
          stroke="rgba(255,255,255,0.03)" strokeWidth="0.4"/>
      ))}

      {/* Gols */}
      {goals.map((g, idx) => {
        if (!g._gx) return null;
        const isActive = activeGoal === idx;
        const isGround = g._gy >= GROUND_Y;
        const dorsal   = getDorsal(roster, g.scorer);
        const color    = PLAYER_COLORS[g.scorer] || ACCENT;
        const num      = idx + 1;

        return (
          <g key={idx} onClick={() => setActiveGoal(isActive?null:idx)} style={{cursor:'pointer',
            opacity: !isActive && activeGoal !== null ? 0.45 : 1, transition:'opacity 0.3s'}}>
            {isActive && (
              <>
                {/* Halo glow */}
                <circle cx={g._gx} cy={g._gy} r="28" fill={color} opacity="0.15"
                  style={{filter:`blur(6px)`}}/>
                {/* Anells */}
                {[0,1,2].map(i => (
                  <circle key={i} cx={g._gx} cy={g._gy} r="10" fill="none"
                    stroke={color} strokeWidth="1.2"
                    style={{
                      transformOrigin:`${g._gx}px ${g._gy}px`,
                      animation:`svgRipple 1.5s ease-out ${i*0.35}s infinite`,
                      opacity:0,
                    }}/>
                ))}
              </>
            )}
            {/* Ombra */}
            {isGround && <ellipse cx={g._gx+1} cy={g._gy+2.5} rx={isActive?10:6} ry={isActive?5:3} fill="rgba(0,0,0,0.35)"/>}
            {/* Pilota / punt */}
            <circle cx={g._gx} cy={g._gy}
              r={isActive?15:10}
              fill={isActive ? color : 'rgba(255,255,255,0.88)'}
              stroke={isActive ? 'white' : 'rgba(0,0,0,0.15)'}
              strokeWidth={isActive?2:1}
              style={{
                transformOrigin:`${g._gx}px ${g._gy}px`,
                animation:`goalPop 0.45s cubic-bezier(0.34,1.56,0.64,1) ${idx*0.09+0.1}s both`,
                filter: isActive ? `drop-shadow(0 0 8px ${color}90)` : 'none',
              }}/>
            {/* Costura si actiu */}
            {isActive && (
              <path d={`M${g._gx-5},${g._gy-1.5} Q${g._gx},${g._gy-7} ${g._gx+5},${g._gy-1.5}`}
                fill="none" stroke="rgba(0,0,0,0.3)" strokeWidth="1"/>
            )}
            {/* Dorsal */}
            <text x={g._gx} y={g._gy+(isGround?-0.5:0)}
              textAnchor="middle" dominantBaseline="middle"
              fontSize={dorsal!==null&&dorsal>=10?(isActive?8:6):(isActive?9.5:7)}
              fontWeight="900"
              fill={isActive?'rgba(0,0,0,0.9)':'#111'}
              style={{pointerEvents:'none',
                animation:`goalPop 0.45s cubic-bezier(0.34,1.56,0.64,1) ${idx*0.09+0.1}s both`}}>
              {dorsal??'?'}
            </text>
            {/* Número gol */}
            {!isActive && (
              <text x={g._gx} y={g._gy-15} textAnchor="middle"
                fontSize="5.5" fill="rgba(255,255,255,0.4)" style={{pointerEvents:'none'}}>
                #{num}
              </text>
            )}
          </g>
        );
      })}

      {/* ── Pilota animada — r i alpha via RAF, sense CSS ── */}
      {frame && activeGoalData && (() => {
        const color = PLAYER_COLORS[activeGoalData.scorer] || ACCENT;
        const { x, y, r, alpha, trail } = frame;
        const isSinking = alpha < 0.98;
        return (
          <g>
            {trail.map((pos, i) => {
              const prog = (i + 1) / trail.length;
              return <circle key={i} cx={pos.x} cy={pos.y} r={3.5*prog} fill={color} opacity={0.22*prog}/>;
            })}
            {r > 4 && <ellipse cx={x+1.5} cy={y+2.5} rx={r*0.6} ry={r*0.28} fill="rgba(0,0,0,0.3)" opacity={alpha*0.8}/>}
            <circle cx={x} cy={y} r={r}
              fill="url(#goalBallGrad)"
              stroke={isSinking ? color : 'rgba(0,0,0,0.25)'}
              strokeWidth={isSinking ? 1.5 : 0.6}
              opacity={alpha}
              style={{filter: isSinking ? `drop-shadow(0 0 ${10*alpha}px ${color})` : 'none'}}/>
            {r > 5 && (
              <path d={`M${x-r*0.44},${y-r*0.17} Q${x},${y-r*0.72} ${x+r*0.44},${y-r*0.17}`}
                fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="0.8" opacity={alpha}/>
            )}
          </g>
        );
      })()}

      {/* ── Ripple gran en arribar ── */}
      {ripple && activeGoalData?.goalPos && (() => {
        const color = PLAYER_COLORS[activeGoalData.scorer] || ACCENT;
        const GP = activeGoalData.goalPos;
        return (
          <g key={`r-${activeGoal}-${ripple}`}>
            {[0,1,2,3].map(i => (
              <circle key={i} cx={GP.x} cy={GP.y} r="8"
                fill="none"
                stroke={i % 2 === 0 ? 'white' : color}
                strokeWidth={i < 2 ? 2.5 : 1.5}
                style={{
                  transformBox: 'fill-box',
                  transformOrigin: 'center',
                  animation: `bigRipple ${0.5+i*0.1}s ease-out ${i*0.1}s forwards`,
                }}/>
            ))}
            <circle cx={GP.x} cy={GP.y} r="16"
              fill={color}
              style={{
                transformBox: 'fill-box',
                transformOrigin: 'center',
                animation: 'netBurst 0.45s ease-out both',
              }}/>
          </g>
        );
      })()}
    </GoalFrame>
  );
}

// ── El gol triat ──────────────────────────────────────────────────
function Detall({ goal, matches, roster }) {
  const videoUrl = getVideoUrl(matches, goal), color = PLAYER_COLORS[goal.scorer] || ACCENT;
  return (
    <div aria-live="polite">
      <p className="text-sorra">{goal.jornada}, contra {goal.opponent}. Minut {goal.time}</p>
      <p className="font-display font-extrabold text-[2rem] leading-none mt-1" style={{ color }}>{getShirt(roster, goal.scorer)}</p>
      {goal.assist && <p className="mt-1">Assistència de {getShirt(roster, goal.assist)}</p>}
      {goal.notes && <p className="text-sorra mt-2 max-w-prose">{goal.notes}</p>}
      {goal.localVideoUrl ? <video src={`${BASE}${goal.localVideoUrl}`} controls className="w-full rounded-lg mt-4"/>
        : videoUrl && <a href={videoUrl} target="_blank" rel="noopener noreferrer" className="mt-4 min-h-[44px] inline-flex items-center gap-2 text-gold font-semibold"><Play className="w-[18px] h-[18px]" fill="currentColor"/>Veure'l al vídeo</a>}
    </div>
  );
}

// ── Component principal ───────────────────────────────────────────
export default function GoalHeatmap() {
  const { db, season } = useSeason();
  const [partit, setPartit] = useState('all'), [jugador, setJugador] = useState('all');
  const [actiu, setActiu] = useState(null), [auto, setAuto] = useState(false);

  // Cada gol porta el format del seu partit: les posicions velles no es mouen
  const tots = useMemo(() => db.matches.flatMap(m => (m.events?.goals || []).filter(g => g.type === 'favor').map(g => ({ ...g, matchId: m.id, jornada: m.jornada, opponent: m.opponent, format: getMatchFormat(m, season) }))), [db, season]);
  const amb = useMemo(() => tots.filter(g => g.shotPos || g.goalPos), [tots]);
  const golejadors = [...new Set(amb.map(g => g.scorer).filter(Boolean))], partits = db.matches.filter(m => amb.some(g => g.matchId === m.id));
  const gols = useMemo(() => jitter(amb.filter(g => (partit === 'all' || g.matchId === partit) && (jugador === 'all' || g.scorer === jugador))), [amb, partit, jugador]);
  const format = gols[0]?.format ?? getMatchFormat(undefined, season);

  useEffect(() => {
    if (!auto || !gols.length) return;
    setActiu(0);
    const t = setInterval(() => setActiu(a => a === null ? 0 : (a + 1) % gols.length), 2400);
    return () => clearInterval(t);
  }, [auto, gols]);

  const tria = (i) => { setAuto(false); setActiu(i); }, filtra = (f) => (e) => { f(e.target.value); setActiu(null); setAuto(false); };
  const cap = 'min-h-[44px] w-full rounded-lg bg-ink-800 px-3 text-[16px] text-crema';
  return (
    <div>
      <Tornar to="/dades">Estadístiques</Tornar>
      <Capcalera sub={amb.length ? 'Des d\'on xutem i per on entra. Toca un gol per veure\'l sencer.' : null}>Mapa de gols</Capcalera>
      {!amb.length ? <p className="text-[15px] text-sorra max-w-prose">Hi ha {tots.length} gols, però cap no té la posició apuntada. Al Split 2 sí que hi són: canvia de temporada a dalt per veure'ls.</p> : <>
        <div className="grid grid-cols-2 md:flex gap-3 items-end mb-3">
          <label className="block md:w-56"><span className="block text-sorra mb-1">Partit</span><select className={cap} value={partit} onChange={filtra(setPartit)}><option value="all">Tots</option>{partits.map(m => <option key={m.id} value={m.id}>{m.jornada}, {m.opponent}</option>)}</select></label>
          <label className="block md:w-56"><span className="block text-sorra mb-1">Jugador</span><select className={cap} value={jugador} onChange={filtra(setJugador)}><option value="all">Tots</option>{golejadors.map(n => <option key={n} value={n}>{getShirt(db.roster, n)}</option>)}</select></label>
          <Boto tone="quiet" className="col-span-2" disabled={!gols.length} onClick={() => { if (auto) setActiu(null); setAuto(!auto); }}>{auto ? <Pause className="w-[18px] h-[18px]"/> : <Play className="w-[18px] h-[18px]"/>}{auto ? 'Parar' : `Veure'ls tots seguits (${gols.length})`}</Boto>
        </div>
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] gap-5">
          <div className="space-y-6 min-w-0">
            <div className="-mx-4 md:mx-0 bg-[#0f1a0f] md:rounded-xl p-2 md:p-4"><PitchSVG goals={gols} activeGoal={actiu} format={format} roster={db.roster} setActiveGoal={tria}/></div>
            {actiu !== null && gols[actiu] && <div className="lg:hidden"><Detall goal={gols[actiu]} matches={db.matches} roster={db.roster}/></div>}
            <div className="max-w-xl"><H2>Per on entra</H2><div className="mt-3 rounded-xl bg-black p-2"><GoalSVG goals={gols} activeGoal={actiu} format={format} roster={db.roster} setActiveGoal={tria}/></div></div>
          </div>
          <div className="hidden lg:block sticky top-24 self-start">{actiu !== null && gols[actiu] ? <Detall goal={gols[actiu]} matches={db.matches} roster={db.roster}/> : <p className="text-sorra text-[15px]">Tria un gol del camp o de la porteria.</p>}</div>
        </div>
        <p className="text-pols mt-6">El número és el dorsal i cada color és un jugador. La línia blava és la passada; la de punts, la conducció.{tots.length > amb.length && ` Falten ${tots.length - amb.length} gols que no tenen la posició apuntada.`}</p>
      </>}
    </div>
  );
}
