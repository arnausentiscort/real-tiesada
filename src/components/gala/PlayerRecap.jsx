import React, { useEffect, useState } from 'react';
import { player, seasonCard, radar } from '../../gala/stats.js';
import { playerClips } from '../../gala/clips.js';
import { VOTERS } from '../../gala/premis.js';
import ClipPlayer from './ClipPlayer.jsx';

function PlayerPhoto({ p, sizeClass }) {
  const [broken, setBroken] = useState(false);
  const initials = p.name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  if (p.photo && !broken) {
    return (
      <img
        src={`${import.meta.env.BASE_URL}${p.photo}`}
        alt={p.name}
        onError={() => setBroken(true)}
        className={`${sizeClass} rounded-full object-cover ring-2 ring-gold/60`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-ink-800 ring-2 ring-gold/60 flex items-center justify-center font-semibold text-white/85`}
    >
      {initials}
    </div>
  );
}

function RadarChart({ axes }) {
  const cx = 170;
  const cy = 132;
  const radius = 82;
  const count = axes.length;
  const rings = [0.33, 0.66, 1];

  const pointAt = (index, ratio) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
    return [cx + Math.cos(angle) * radius * ratio, cy + Math.sin(angle) * radius * ratio];
  };

  const polygonPoints = (ratioList) =>
    ratioList
      .map((r, i) => pointAt(i, r).map((v) => v.toFixed(1)).join(','))
      .join(' ');

  return (
    <svg viewBox="0 0 340 264" className="w-full max-w-[340px] mx-auto overflow-visible">
      {rings.map((ring) => (
        <polygon
          key={ring}
          points={polygonPoints(axes.map(() => ring))}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
        />
      ))}

      {axes.map((axis, i) => {
        const [x, y] = pointAt(i, 1);
        const [lx, ly] = pointAt(i, 1.24);
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
        const cos = Math.cos(angle);
        const anchor = Math.abs(cos) < 0.25 ? 'middle' : cos > 0 ? 'start' : 'end';

        return (
          <g key={axis.key}>
            <line
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1"
            />
            <text
              x={lx}
              y={ly}
              textAnchor={anchor}
              dominantBaseline="central"
              fill="rgba(255,255,255,0.75)"
              fontSize="13"
            >
              {axis.label}
            </text>
          </g>
        );
      })}

      <polygon
        points={polygonPoints(axes.map((a) => Math.max(0.08, a.value)))}
        fill="rgba(229, 192, 123, 0.28)"
        stroke="#E5C07B"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {axes.map((axis, i) => {
        const [px, py] = pointAt(i, Math.max(0.08, axis.value));
        return <circle key={axis.key} cx={px} cy={py} r="4" fill="#E5C07B" />;
      })}
    </svg>
  );
}

export default function PlayerRecap({ name, pool = VOTERS, compact = false }) {
  const p = player(name);
  const card = seasonCard(name);
  const axes = radar(name, pool);
  const clips = compact ? [] : playerClips(name, 3);
  const [clipIdx, setClipIdx] = useState(0);

  useEffect(() => {
    setClipIdx(0);
  }, [name]);

  useEffect(() => {
    if (clips.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setClipIdx((idx) => (idx + 1) % clips.length);
    }, 12000);
    return () => window.clearInterval(timer);
  }, [clips.length, name]);

  if (compact) {
    return (
      <div className="flex flex-col items-center text-center gap-3">
        <PlayerPhoto p={p} sizeClass="w-24 h-24 sm:w-28 sm:h-28 text-2xl" />
        <p className="text-xl sm:text-2xl font-semibold text-white">{p.name}</p>
      </div>
    );
  }

  const statItems = [
    { label: 'Partits', value: card.matches },
    { label: 'Minuts', value: card.minutes },
    { label: 'Gols', value: card.goals },
    { label: 'Assistències', value: card.assists },
  ];
  if (card.saves > 0) {
    statItems.push({ label: 'Aturades', value: card.saves });
  }

  const activeClip = clips[clipIdx] || null;
  const hasClips = clips.length > 0;

  return (
    <div
      className={`w-full mx-auto grid items-center gap-10 ${
        hasClips ? 'max-w-6xl lg:grid-cols-2' : 'max-w-4xl lg:grid-cols-2'
      }`}
    >
      <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <PlayerPhoto p={p} sizeClass="w-32 h-32 sm:w-40 sm:h-40 text-4xl shrink-0" />
          <div>
            <h2 className="text-4xl sm:text-7xl font-display font-extrabold text-white leading-none">
              {p.name}
            </h2>
            <p className="mt-2 text-lg text-white/65">
              {[
                p.number != null ? `#${p.number}` : null,
                p.shirtName,
                p.position,
              ]
                .filter(Boolean)
                .join(', ')}
            </p>
          </div>
        </div>

        <div className="mt-10 w-full flex flex-wrap justify-center lg:justify-start gap-8">
          {statItems.map((s) => (
            <div key={s.label}>
              <p className="font-display font-black text-6xl sm:text-7xl leading-none text-gold tabular-nums">
                {s.value}
              </p>
              <p className="mt-1 text-sm text-white/60">{s.label}</p>
            </div>
          ))}
        </div>

        {hasClips && (
          <div className="mt-8 w-full max-w-[300px] mx-auto lg:mx-0">
            <RadarChart axes={axes} />
          </div>
        )}
      </div>

      {hasClips ? (
        <div className="w-full">
          <ClipPlayer clip={activeClip} autoplay muted />
          <p className="mt-3 text-base text-white/75 text-center">{activeClip.label}</p>
          {clips.length > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              {clips.map((c, idx) => (
                <button
                  key={`${c.youtubeId}-${c.start}-${idx}`}
                  type="button"
                  onClick={() => setClipIdx(idx)}
                  aria-label={`Clip ${idx + 1}`}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center"
                >
                  <span
                    className={`h-2.5 rounded-full transition-all motion-reduce:transition-none ${
                      idx === clipIdx ? 'w-8 bg-gold' : 'w-2.5 bg-white/25 hover:bg-white/50'
                    }`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="w-full flex items-center justify-center">
          <RadarChart axes={axes} />
        </div>
      )}
    </div>
  );
}
