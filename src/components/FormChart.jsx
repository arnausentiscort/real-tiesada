import React, { useState } from 'react';
import { curt } from '../forma.js';

// Una columna per jornada. `rows`: [{ match, valor, color, label }]; valor null = sense dada.
// `line`: valors d'una línia damunt de les columnes. Tocar una jornada en diu el detall a sota
export default function FormChart({ rows, max, line, detail, refValue, refLabel, height = 96, ariaLabel, onOpen }) {
  const last = rows.map((r, i) => (r.valor != null ? i : -1)).filter(i => i >= 0).pop() ?? rows.length - 1;
  const [active, setActive] = useState(last);
  if (!rows.length) return null;
  const top = max || Math.max(...rows.map(r => r.valor || 0), refValue || 0, 0.1) * 1.1;
  const y = v => 100 - (v / top) * 100;
  const x = i => ((i + 0.5) / rows.length) * 100;
  const pts = (line || []).map((v, i) => (v == null ? null : `${x(i)},${y(v)}`)).filter(Boolean);
  const r = rows[active];
  return (
    <div>
      <div className="relative" style={{ height }} role="group" aria-label={ariaLabel}>
        <div className="absolute inset-0 flex">
          {rows.map((row, i) => (
            <button key={row.match.id} type="button"
              onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}
              aria-label={`${curt(row.match)}: ${row.valor == null ? 'sense dada' : row.label}`}
              className={`flex-1 min-w-0 h-full flex items-end justify-center rounded-t ${i === active ? 'bg-white/5' : ''}`}>
              {row.valor == null
                ? <span className="w-2 h-px bg-white/20"/>
                : <span className="w-[62%] max-w-[28px] rounded-t transition-[height] duration-500"
                    style={{ height: `${Math.max(2, (row.valor / top) * 100)}%`, background: row.color, opacity: i === active ? 1 : 0.72 }}/>}
            </button>
          ))}
        </div>
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1="0" x2="100" y1="100" y2="100" stroke="rgba(255,255,255,0.15)" vectorEffect="non-scaling-stroke"/>
          {refValue != null && <line x1="0" x2="100" y1={y(refValue)} y2={y(refValue)} stroke="rgba(255,255,255,0.35)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke"/>}
          {pts.length > 1 && <polyline points={pts.join(' ')} fill="none" stroke="#1a1a1a" strokeWidth="5" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>}
          {pts.length > 1 && <polyline points={pts.join(' ')} fill="none" stroke="#F5F5F5" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>}
        </svg>
      </div>
      <div className="flex mt-1">
        {rows.map((row, i) => (
          <span key={row.match.id} className={`flex-1 min-w-0 text-center text-[11px] sm:text-[11px] tabular-nums ${i === active ? 'text-white font-bold' : 'text-gray-500'}`}>{curt(row.match)}{row.tag && <span className="block text-gray-400">{row.tag}</span>}</span>
        ))}
      </div>
      {refValue != null && refLabel && <p className="mt-1 text-[11px] text-gray-500">┄ {refLabel}</p>}
      {r && (
        <div className="mt-2 pt-2 border-t border-white/8 flex items-center gap-2 min-h-[44px]">
          <p className="flex-1 text-xs text-gray-400 leading-snug">
            <b className="text-white">{curt(r.match)} · {r.match.opponent}</b> <span className="text-gray-500">({r.match.result})</span><br/>
            {detail(r, active)}
          </p>
          {onOpen && (
            <button type="button" onClick={() => onOpen(r.match)}
              className="shrink-0 min-h-[44px] px-3 rounded-xl text-xs font-bold text-[#E5C07B] bg-[#E5C07B]/10 border border-[#E5C07B]/25">
              Veure partit
            </button>
          )}
        </div>
      )}
    </div>
  );
}
