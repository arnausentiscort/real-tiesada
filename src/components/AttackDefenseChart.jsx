import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useSeason } from '../SeasonContext.jsx';
import { buildRatings } from '../rating.js';

const BASE = import.meta.env.BASE_URL;

const PLAYER_COLORS = {
  "Arnau Sentis": "#E5C07B", "Roger Miro": "#61AFEF", "Joan Medina": "#98C379", "Pau Ibañez": "#C678DD",
  "Roi Seoane": "#E06C75", "Oriol Tomas": "#56B6C2", "Paco Montero": "#D19A66", "Andreu Cases": "#ABB2BF",
  "Chengzhi Li": "#BE5046", "Ivan Mico": "#21C7A8", "Marc Farreras": "#F0A500", "Coro": "#E5C07B",
  "Lluc": "#61AFEF", "Serginho": "#C0392B",
};
const DOT_POP = `@keyframes dotPop2 { 0% { transform: scale(0); opacity: 0; } 65% { transform: scale(1.25); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }`;

function useInView(threshold = 0.15) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setInView(true); }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return [ref, inView];
}

const sName = (roster, name) => roster.find(p => p.name === name)?.shirtName || name.split(' ')[0];

// Atac (eix Y) contra Defensa (eix X): els dos en gols equivalents per 50 minuts (el mateix que fa servir la nota de la plantilla).
export default function AttackDefenseChart() {
  const { db: DATABASE } = useSeason();
  const [hovered, setHovered] = useState(null);
  const [ref, inView] = useInView();

  const { data, mA, mD } = useMemo(() => {
    const R = buildRatings(DATABASE);
    const rows = DATABASE.roster.filter(p => R[p.name]).map(p => {
      const e = R[p.name].explica;
      return { name: p.name, photo: p.photo, x: e.sac.defensa.v, y: e.sac.atac.v, rating: R[p.name].rating, rol: R[p.name].rol,
               notaA: e.notes.atac, notaD: e.notes.defensa, mins: R[p.name].minuts || 0, jugat: R[p.name].rating != null };
    }).filter(p => p.jugat);
    const any = R[rows[0]?.name]?.explica;
    return { data: rows, mA: any?.sac.atac.m ?? 0, mD: any?.sac.defensa.m ?? 0 };
  }, [DATABASE]);

  const W = 480, H = 300;
  const PAD = { top: 28, right: 24, bottom: 38, left: 38 };
  const IW = W - PAD.left - PAD.right, IH = H - PAD.top - PAD.bottom;
  const domX = Math.max(...data.map(p => p.x), mD * 2, 1) * 1.12;
  const domY = Math.max(...data.map(p => p.y), mA * 2, 1) * 1.12;
  const toX = (x) => PAD.left + (x / domX) * IW;
  const toY = (y) => PAD.top + IH - (y / domY) * IH;
  const R_ = 11;
  const xMid = toX(mD), yMid = toY(mA);
  const xTicks = [0, +(domX / 2).toFixed(1), +domX.toFixed(1)].map(v => +v.toFixed(1));
  const yTicks = [0, +(domY / 2).toFixed(1), +domY.toFixed(1)].map(v => +v.toFixed(1));
  const photoPlayers = data.filter(p => p.photo);

  return (
    <div ref={ref} className="bg-[#1E1E1E] rounded-2xl border border-white/5 p-5">
      <style>{DOT_POP}</style>
      <div className="mb-4">
        <h3 className="text-sm font-black text-[#E5C07B]">⚔️ Atac i Defensa</h3>
        <p className="text-[10px] text-gray-600 mt-0.5">
          Defensa (eix X) · Atac (eix Y), en gols equivalents per 50 min. Les línies són la mitjana de l'equip.
        </p>
      </div>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', overflow: 'visible' }}>
        <defs>
          {photoPlayers.map((p, i) => (
            <clipPath key={p.name} id={`ad-clip-${i}`}><circle cx={toX(p.x)} cy={toY(p.y)} r={R_} /></clipPath>
          ))}
        </defs>
        <rect x={PAD.left} y={PAD.top} width={IW} height={IH} fill="rgba(0,0,0,0.25)" rx="6" />
        {/* Quadrants amb la mitjana de l'equip al mig */}
        <rect x={xMid} y={PAD.top} width={PAD.left + IW - xMid} height={yMid - PAD.top} fill="rgba(229,192,123,0.06)" />
        <rect x={PAD.left} y={PAD.top} width={xMid - PAD.left} height={yMid - PAD.top} fill="rgba(192,57,43,0.04)" />
        <rect x={xMid} y={yMid} width={PAD.left + IW - xMid} height={PAD.top + IH - yMid} fill="rgba(97,175,239,0.04)" />
        <line x1={xMid} y1={PAD.top} x2={xMid} y2={PAD.top + IH} stroke="rgba(255,255,255,0.10)" strokeWidth="1" strokeDasharray="3,5" />
        <line x1={PAD.left} y1={yMid} x2={PAD.left + IW} y2={yMid} stroke="rgba(255,255,255,0.10)" strokeWidth="1" strokeDasharray="3,5" />
        <text x={xMid + 5} y={PAD.top + 11} fontSize="7.5" fill="rgba(229,192,123,0.5)" fontWeight="bold">Polivalents</text>
        <text x={PAD.left + 4} y={PAD.top + 11} fontSize="7.5" fill="rgba(192,57,43,0.6)" fontWeight="bold">Davanters</text>
        <text x={xMid + 5} y={PAD.top + IH - 6} fontSize="7.5" fill="rgba(97,175,239,0.6)" fontWeight="bold">Defenses</text>
        <line x1={PAD.left} y1={PAD.top + IH} x2={PAD.left + IW} y2={PAD.top + IH} stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
        <line x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={PAD.top + IH} stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
        {xTicks.map(v => (
          <g key={`x${v}`}>
            <line x1={toX(v)} y1={PAD.top + IH} x2={toX(v)} y2={PAD.top + IH + 4} stroke="rgba(255,255,255,0.2)" />
            <text x={toX(v)} y={PAD.top + IH + 13} textAnchor="middle" fontSize="9" fill="rgba(255,255,255,0.35)">{v}</text>
          </g>
        ))}
        <text x={PAD.left + IW / 2} y={H - 2} textAnchor="middle" fontSize="8.5" fill="rgba(97,175,239,0.7)" fontWeight="bold">Defensa (gols eq. per 50 min)</text>
        {yTicks.map(v => (
          <g key={`y${v}`}>
            <line x1={PAD.left - 4} y1={toY(v)} x2={PAD.left} y2={toY(v)} stroke="rgba(255,255,255,0.2)" />
            <text x={PAD.left - 7} y={toY(v) + 3} textAnchor="end" fontSize="9" fill="rgba(255,255,255,0.35)">{v}</text>
          </g>
        ))}
        <text x={11} y={PAD.top + IH / 2} textAnchor="middle" fontSize="8.5" fill="rgba(229,192,123,0.7)" fontWeight="bold"
          transform={`rotate(-90, 11, ${PAD.top + IH / 2})`}>Atac</text>

        {data.map((p, i) => {
          const cx = toX(p.x), cy = toY(p.y);
          const color = PLAYER_COLORS[p.name] || '#888';
          const isHov = hovered?.name === p.name;
          const idx = photoPlayers.findIndex(d => d.name === p.name);
          const anim = { transformBox: 'fill-box', transformOrigin: 'center',
            animation: inView ? `dotPop2 0.55s cubic-bezier(0.34,1.56,0.64,1) ${i * 55}ms both` : 'none' };
          return (
            <g key={p.name} style={{ cursor: 'pointer' }} onMouseEnter={() => setHovered(p)} onMouseLeave={() => setHovered(null)}
              onClick={() => setHovered(h => h?.name === p.name ? null : p)}>
              {isHov && <circle cx={cx} cy={cy} r={R_ + 7} fill={color} opacity={0.14} style={{ pointerEvents: 'none' }} />}
              {p.photo && idx !== -1 ? (
                <>
                  <circle cx={cx} cy={cy} r={R_ + 1.5} fill="none" stroke={color} strokeWidth={isHov ? 2.5 : 1.5} opacity={isHov ? 1 : 0.7} style={anim} />
                  <image href={`${BASE}${p.photo}`} x={cx - R_} y={cy - R_} width={R_ * 2} height={R_ * 2}
                    clipPath={`url(#ad-clip-${idx})`} preserveAspectRatio="xMidYMin slice" style={anim} />
                </>
              ) : (
                <>
                  <circle cx={cx} cy={cy} r={R_} fill={`${color}20`} stroke={color} strokeWidth={isHov ? 2.5 : 1.5} style={anim} />
                  <text x={cx} y={cy + R_ * 0.32} textAnchor="middle" fontSize={R_ * 0.65} fill={color} fontWeight="bold" style={{ ...anim, pointerEvents: 'none' }}>{p.name[0]}</text>
                </>
              )}
              <text x={cx} y={cy + R_ + 10} textAnchor="middle" fontSize="7.5" fill={isHov ? color : 'rgba(255,255,255,0.45)'}
                fontWeight={isHov ? 'bold' : 'normal'} style={{ ...anim, pointerEvents: 'none' }}>{sName(DATABASE.roster, p.name)}</text>
            </g>
          );
        })}

        {hovered && (() => {
          const cx = toX(hovered.x), cy = toY(hovered.y);
          const color = PLAYER_COLORS[hovered.name] || '#888';
          const TW = 126, TH = 78;
          const tx = cx + R_ + 10 > PAD.left + IW - TW ? cx - R_ - 10 - TW : cx + R_ + 10;
          const ty = Math.max(PAD.top + 2, Math.min(cy - 20, PAD.top + IH - TH - 2));
          const rows = [['Nota', hovered.rating], ['Rol', hovered.rol], ['Nota d\'atac', hovered.notaA], ['Nota de defensa', hovered.notaD]];
          return (
            <g style={{ pointerEvents: 'none' }}>
              <rect x={tx} y={ty} width={TW} height={TH} rx="6" fill="#141414" stroke={color} strokeWidth="1" strokeOpacity="0.55" fillOpacity="0.97" />
              <text x={tx + 8} y={ty + 14} fontSize="10" fontWeight="bold" fill={color}>{sName(DATABASE.roster, hovered.name)}</text>
              {rows.map(([label, val], j) => (
                <g key={label}>
                  <text x={tx + 8} y={ty + 28 + j * 13} fontSize="8.5" fill="rgba(255,255,255,0.38)">{label}</text>
                  <text x={tx + TW - 8} y={ty + 28 + j * 13} fontSize="8.5" fill="rgba(255,255,255,0.85)" textAnchor="end">{val}</text>
                </g>
              ))}
            </g>
          );
        })()}
      </svg>
    </div>
  );
}
