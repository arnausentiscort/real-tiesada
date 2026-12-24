import React, { useState, useRef, useEffect, useLayoutEffect, useMemo, useCallback, memo } from 'react';
import { Pause, Play, Repeat, SkipBack, SkipForward } from 'lucide-react';
import { VB_W, VB_H, F, pct2svg, FieldLines } from './pitch/FieldLines.jsx';
import { buildTimeline } from '../drills.js';

const TR = 14;      // radi token
const BALL_R = 6.5;

const ARROW_STYLE = {
  run:   { color: '#E5C07B', dash: null,    width: 2.6 },
  pass:  { color: '#ffffff', dash: '7 5',   width: 2.2 },
  press: { color: '#C0392B', dash: null,    width: 3   },
  carry: { color: '#7BC0A0', dash: '3 4',   width: 2.4 },
  opt:   { color: '#3DDC84', dash: null,    width: 2.4 },  // moviment possible cap a un espai
  no:    { color: '#E06B5E', dash: '5 4',   width: 2.4 },  // moviment que no: et trepitges amb un company
};
const NOM = { run: 'es mou', pass: 'passada', press: 'pressió', carry: 'conducció', opt: "cap a l'espai", no: 'això no' };
const BT = 'w-11 h-11 flex items-center justify-center rounded-lg hover:bg-ink-800';
const SPACE = '#3DDC84';

// "Ningú es mou *fins a la passada*": el que va entre asteriscs, subratllat
const emphasize = (txt = '') => txt.split(/(\*[^*]+\*)/g).map((part, i) =>
  part.startsWith('*') && part.endsWith('*')
    ? <span key={i} className="text-[#E5C07B] underline decoration-[#E5C07B] decoration-2 underline-offset-4">{part.slice(1, -1)}</span>
    : part);

const ease = k => (k < 0.5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3) / 2);
const lerp  = (a, b, k) => a + (b - a) * k;
const lerp2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const lerpArr = (a = [], b = [], k) => b.map((p, i) => (a[i] ? lerp2(a[i], p, k) : p));

function frameAt(steps, timeline, t) {
  const { segs } = timeline;
  let seg = segs[segs.length - 1];
  for (const s of segs) { if (t < s.holdEnd) { seg = s; break; } }
  const i = seg.i;
  if (i > 0 && t < seg.travelEnd) {
    const k = ease((t - seg.travelStart) / (seg.travelEnd - seg.travelStart));
    const a = steps[i-1], b = steps[i];
    return {
      own:    lerpArr(a.own, b.own, k),
      rivals: lerpArr(a.rivals, b.rivals, k),
      ball:   lerp2(a.ball, b.ball, k),
      display: i - 1,
      moving: true,
    };
  }
  const s = steps[i];
  return { own: s.own, rivals: s.rivals, ball: s.ball, display: i, moving: false };
}

// ── Fletxa amb punta ─────────────────────────────────────────────
const Arrow = memo(function Arrow({ a, idx, dim }) {
  const st = ARROW_STYLE[a.type] || ARROW_STYLE.run;
  const p1 = pct2svg(a.from), p2 = pct2svg(a.to);
  const dx = p2.x - p1.x, dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  // separa la fletxa del centre de les fitxes
  const ux = dx / len, uy = dy / len;
  const s = { x: p1.x + ux * (TR + 2), y: p1.y + uy * (TR + 2) };
  const e = { x: p2.x - ux * 6, y: p2.y - uy * 6 };
  // corba lleugera per llegibilitat
  const mx = (s.x + e.x) / 2 - uy * len * 0.12;
  const my = (s.y + e.y) / 2 + ux * len * 0.12;
  const mid = { x: 0.25*s.x + 0.5*mx + 0.25*e.x, y: 0.25*s.y + 0.5*my + 0.25*e.y };
  return (
    <g opacity={dim ? 0.25 : 0.95}>
      <path d={`M${s.x} ${s.y} Q${mx} ${my} ${e.x} ${e.y}`}
        fill="none" stroke={st.color} strokeWidth={st.width} strokeLinecap="round"
        strokeDasharray={st.dash || undefined}
        markerEnd={`url(#ah-${a.type})`}>
        {st.dash && !dim && (
          <animate attributeName="stroke-dashoffset" from="24" to="0" dur="0.8s" repeatCount="indefinite"/>
        )}
      </path>
      {a.label && !dim && (
        <text x={mid.x} y={mid.y - 6} textAnchor="middle" fontSize={9} fontWeight="bold"
          fill={st.color} stroke="#121212" strokeWidth={3} paintOrder="stroke">
          {a.label}
        </text>
      )}
    </g>
  );
});

// k: escala de la fitxa (drill.tokenScale). Al córner amb zoom, les fitxes de
// mida normal tapaven les posicions
const scaleAt = (x, y, k) => (k === 1 ? undefined : `translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`);

const OwnToken = memo(function OwnToken({ pos, role, hot, k = 1 }) {
  const { x, y } = pct2svg(pos);
  return (
    <g transform={scaleAt(x, y, k)}>
      <circle cx={x} cy={y+2.5} r={TR+2} fill="rgba(0,0,0,0.4)"/>
      {hot && (
        <circle cx={x} cy={y} r={TR+5} fill="none" stroke="#E5C07B" strokeWidth={2} opacity={0.6}>
          <animate attributeName="r" values={`${TR+3};${TR+8};${TR+3}`} dur="1.4s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0.7;0;0.7" dur="1.4s" repeatCount="indefinite"/>
        </circle>
      )}
      <circle cx={x} cy={y} r={TR} fill="#1E1E1E" stroke="#E5C07B" strokeWidth={2.4}/>
      <text x={x} y={y} textAnchor="middle" dominantBaseline="central"
        fontSize={role.length > 4 ? 7.5 : role.length > 3 ? 9 : 10.5} fontWeight="900" fill="#E5C07B">{role}</text>
    </g>
  );
});

const RivalToken = memo(function RivalToken({ pos, idx, k = 1 }) {
  const { x, y } = pct2svg(pos);
  return (
    <g transform={scaleAt(x, y, k)}>
      <circle cx={x} cy={y+2.5} r={TR+2} fill="rgba(0,0,0,0.4)"/>
      <circle cx={x} cy={y} r={TR} fill="#C0392B" fillOpacity={0.9} stroke="#ff6b6b" strokeWidth={1.6} strokeOpacity={0.7}/>
      <text x={x} y={y} textAnchor="middle" dominantBaseline="central"
        fontSize={9} fontWeight="bold" fill="#fff">R{idx+1}</text>
    </g>
  );
});

// ── Reproductor ──────────────────────────────────────────────────
export default function DrillPlayer({ drill, autoPlay = false, estret }) {
  const steps = drill?.steps || [];
  const timeline = useMemo(() => buildTimeline(steps), [drill]);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(true);
  const raf = useRef(null);
  const last = useRef(0);
  const tRef = useRef(0);

  useEffect(() => { tRef.current = 0; setT(0); setPlaying(autoPlay); }, [drill?.id]);

  useEffect(() => {
    if (!playing) return;
    last.current = performance.now();
    const tick = (now) => {
      const dt = (now - last.current) * speed;
      last.current = now;
      let next = tRef.current + dt;
      if (next >= timeline.total) {
        if (loop) next = 0;
        else { next = timeline.total; tRef.current = next; setT(next); setPlaying(false); return; }
      }
      tRef.current = next;
      setT(next);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing, speed, loop, timeline.total]);

  const seek = useCallback((ms) => {
    const v = Math.max(0, Math.min(timeline.total, ms));
    tRef.current = v; setT(v);
  }, [timeline.total]);

  const frame = frameAt(steps, timeline, t);
  const step  = steps[frame.display] || steps[0];
  const ballSvg = pct2svg(frame.ball || [50,50]);

  // travelEnd, no travelStart: a l'inici de la transicio encara es dibuixa
  // la fase anterior, i saltar a la fase 4 ensenyava la 3.
  const gotoStep = (i) => { seek(timeline.segs[i].travelEnd); };
  const prevStep = () => gotoStep(Math.max(0, frame.display - (frame.moving ? 0 : 1)));
  const nextStep = () => gotoStep(Math.min(steps.length - 1, frame.display + 1));

  const onKey = (e) => {
    if (e.key === ' ')          { e.preventDefault(); setPlaying(p => !p); }
    if (e.key === 'ArrowRight') { e.preventDefault(); nextStep(); }
    if (e.key === 'ArrowLeft')  { e.preventDefault(); prevStep(); }
  };

  if (!drill) return null;

  // drill.view.y = [des de, fins a] en % del camp: les jugades d'estratègia
  // passen totes a l'àrea i amb el camp sencer quedaven en un racó il·legible
  const vy0 = drill.view ? Math.max(0, F.y + (drill.view.y[0] / 100) * F.h - 6) : 0;
  const vy1 = drill.view ? Math.min(VB_H, F.y + (drill.view.y[1] / 100) * F.h + 26) : VB_H;
  const vbH = vy1 - vy0;
  
  // Al mòbil, amb la frase a dalt i la barra de navegació a baix, el camp a
  // una alçada fixa quedava tallat per sota segons el telèfon: es mesura
  // l'espai que hi ha de debò entre el camp i la barra (64 px + marge)
  const pitchRef = useRef(null);
  const [fitH, setFitH] = useState(null);
  useLayoutEffect(() => {
    const measure = () => {
      if (!pitchRef.current || window.innerWidth >= 768) { setFitH(null); return; }
      const top = pitchRef.current.getBoundingClientRect().top + window.scrollY;
      setFitH(Math.max(260, window.innerHeight - top - (estret ? 140 : 108)));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [drill?.id]);

  // Al telèfon les fitxes i els rols han de ser més grans per llegir-se
  const tk = (drill.tokenScale || 1) * (fitH ? 1.25 : 1);

  return (
    <div className={`space-y-2.5 ${estret ? '' : 'lg:space-y-0 lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-x-14 lg:grid-rows-[auto_auto_1fr]'}`} tabIndex={0} onKeyDown={onKey} style={{ outline: 'none' }}>

      {/* La frase de la fase, gran i DAMUNT del camp: sota no la llegia ningú. *així* = subratllat */}
      {steps.some(x => x.note) && <p key={frame.display} aria-live={playing ? 'off' : 'polite'} className="min-h-[3.2em] lg:min-h-[5.2em] flex items-center font-semibold text-lg md:text-2xl lg:text-3xl leading-snug lg:col-start-2 lg:row-start-1"><span>{emphasize(step?.note)}</span></p>}

      {/* Camp */}
      <div className="rounded-xl overflow-hidden bg-ink-950 mx-auto w-full lg:col-start-1 lg:row-start-1 lg:row-span-3"
        ref={pitchRef}
        style={{ maxWidth: fitH ? `${fitH * VB_W / vbH}px` : `calc(min(70vh, 640px) * ${VB_W / vbH})` }}>
        <svg viewBox={`0 ${vy0} ${VB_W} ${vbH}`} width="100%" className="block select-none cursor-pointer" onClick={() => setPlaying(p => !p)}>
          <defs>
            {Object.entries(ARROW_STYLE).map(([k, st]) => (
              <marker key={k} id={`ah-${k}`} viewBox="0 0 10 10" refX="8" refY="5"
                markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M0,1 L9,5 L0,9 z" fill={st.color}/>
              </marker>
            ))}
            <filter id="drillBallGlow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="1.6" result="b"/>
              <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>

          <rect width={VB_W} height={VB_H} fill="#0a0a0a"/>
          <rect x={F.x} y={F.y} width={F.w} height={F.h} fill="#1c3d1c"/>
          <FieldLines mode={drill.mode}/>

          {/* Amb zoom, el nom de sota quedava darrere del porter i el 1P */}
          {!drill.view && <text x={F.x+F.w/2} y={F.y+F.h-10} textAnchor="middle" fontSize={9}
            fill="rgba(229,192,123,0.35)" fontWeight="bold" letterSpacing={1}>REAL TIESADA</text>}
          {!drill.view && <text x={F.x+F.w/2} y={F.y+18} textAnchor="middle" fontSize={9}
            fill="rgba(192,57,43,0.35)" fontWeight="bold" letterSpacing={1}>RIVAL</text>}

          {/* Espais lliures (rectangles), en % del camp */}
          {(step?.rects || []).map((r, i) => {
            const a = pct2svg([r.x0, r.y0]), b = pct2svg([r.x1, r.y1]);
            return (
              <g key={`r-${frame.display}-${i}`} opacity={frame.moving ? 0.3 : 0.9}>
                <rect x={a.x} y={a.y} width={b.x - a.x} height={b.y - a.y} rx={4}
                  fill="rgba(61,220,132,0.12)" stroke={SPACE} strokeWidth={1.6} strokeDasharray="6 4"/>
                {r.label && (
                  <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 + 3} textAnchor="middle" fontSize={8.5} fontWeight="bold"
                    fill="#9ff0c2" stroke="#121212" strokeWidth={3} paintOrder="stroke">{r.label}</text>
                )}
              </g>
            );
          })}

          {/* Zona destacada */}
          {step?.zone && (() => {
            const c = pct2svg([step.zone.cx, step.zone.cy]);
            const r = (step.zone.r / 100) * F.w;
            return (
              <g opacity={frame.moving ? 0.35 : 0.75}>
                <circle cx={c.x} cy={c.y} r={r} fill="rgba(192,57,43,0.13)"
                  stroke="rgba(192,57,43,0.55)" strokeWidth={1.5} strokeDasharray="6 5"/>
                {step.zone.label && (
                  <text x={c.x} y={c.y - r - 5} textAnchor="middle" fontSize={9} fontWeight="bold"
                    fill="#ff8f85" stroke="#121212" strokeWidth={3} paintOrder="stroke">
                    {step.zone.label}
                  </text>
                )}
              </g>
            );
          })()}

          {/* Fletxes de la fase actual */}
          {(step?.arrows || []).map((a, i) => (
            <Arrow key={`a-${frame.display}-${i}`} a={a} idx={i} dim={frame.moving}/>
          ))}

          {(frame.rivals || []).map((p, i) => <RivalToken key={`r${i}`} pos={p} idx={i} k={tk}/>)}
          {(frame.own || []).map((p, i) => (
            <OwnToken key={`o${i}`} pos={p} role={(step?.roles || drill.roles)[i] || String(i+1)}
              hot={!frame.moving && (step?.highlight || []).includes(i)} k={tk}/>
          ))}

          <circle cx={ballSvg.x} cy={ballSvg.y} r={BALL_R * tk} fill="#fff" fillOpacity={0.95}
            stroke="#FFD700" strokeWidth={1.2} filter="url(#drillBallGlow)"/>
        </svg>
      </div>

      <div className="flex items-center gap-1 max-w-xl mx-auto lg:mx-0 lg:w-full lg:col-start-2 lg:mt-6">
        <button type="button" onClick={prevStep} aria-label="Fase anterior" className={BT}><SkipBack className="w-5 h-5"/></button>
        <button type="button" onClick={() => setPlaying(p => !p)} aria-label={playing ? 'Parar' : 'Reproduir'} className="w-14 h-14 rounded-full bg-gold text-ink-950 flex items-center justify-center hover:bg-[#f0d298]">{playing ? <Pause className="w-6 h-6" fill="currentColor"/> : <Play className="w-6 h-6 ml-0.5" fill="currentColor"/>}</button>
        <button type="button" onClick={nextStep} aria-label="Fase següent" className={BT}><SkipForward className="w-5 h-5"/></button>
        <span className="ml-2 text-sorra tabular-nums">{frame.display + 1} de {steps.length}</span>
        <button type="button" onClick={() => setLoop(l => !l)} aria-pressed={loop} aria-label="Repetir sense parar" className={`${BT} ml-auto ${loop ? 'text-gold' : 'text-pols'}`}><Repeat className="w-5 h-5"/></button>
        <button type="button" onClick={() => setSpeed(v => ({ 0.5: 1, 1: 1.5, 1.5: 0.5 })[v])} aria-label={`Velocitat ${speed}. Canviar`} className={`${BT} font-semibold tabular-nums`}>{String(speed).replace('.', ',')}×</button>
      </div>
      <div className="max-w-xl mx-auto lg:mx-0 lg:w-full lg:col-start-2 lg:mt-3">
        <input type="range" aria-label="Moment de la jugada" min={0} max={timeline.total} value={t} step={10} onChange={e => { setPlaying(false); seek(Number(e.target.value)); }} className="block w-full h-8 accent-gold cursor-pointer"/>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-sorra mt-1">{[...new Set(steps.flatMap(x => (x.arrows || []).map(a => a.type)))].map(k => ARROW_STYLE[k] && <span key={k} className="flex items-center gap-1.5"><svg width="22" height="6" aria-hidden><line x1="1" x2="21" y1="3" y2="3" stroke={ARROW_STYLE[k].color} strokeWidth="2.5" strokeDasharray={ARROW_STYLE[k].dash || undefined}/></svg>{NOM[k]}</span>)}</p>
      </div>
    </div>
  );
}
