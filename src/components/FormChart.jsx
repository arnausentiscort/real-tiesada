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
              className={`flex-1 min-w-0 h-full flex items-end justify-center rounded-t ${i === active ? 'bg-ink-800' : ''}`}>
              {row.valor == null
                ? <span className="w-2 h-px bg-ink-600"/>
                : <span className="w-[62%] max-w-[28px] rounded-t transition-[height] duration-500"
                    style={{ height: `${Math.max(2, (row.valor / top) * 100)}%`, background: row.color, opacity: i === active ? 1 : 0.72 }}/>}
            </button>
          ))}
        </div>
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1="0" x2="100" y1="100" y2="100" stroke="rgb(var(--ratlla))" vectorEffect="non-scaling-stroke"/>
          {refValue != null && <line x1="0" x2="100" y1={y(refValue)} y2={y(refValue)} stroke="rgb(var(--pols))" strokeDasharray="3 3" vectorEffect="non-scaling-stroke"/>}
          {pts.length > 1 && <polyline points={pts.join(' ')} fill="none" stroke="rgb(var(--ink-850))" strokeWidth="5" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>}
          {pts.length > 1 && <polyline points={pts.join(' ')} fill="none" stroke="rgb(var(--crema))" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>}
        </svg>
      </div>
      <div className="flex mt-1">
        {rows.map((row, i) => (
          <span key={row.match.id} className={`flex-1 min-w-0 text-center text-[13px] md:text-base tabular-nums ${i === active ? 'text-crema font-bold' : 'text-pols'}`}>{curt(row.match)}{row.tag && <span className="block">{row.tag}</span>}</span>
        ))}
      </div>
      {refValue != null && refLabel && <p className="mt-1 text-sm text-pols">Línia de punts: {refLabel}</p>}
      {r && (
        <div className="mt-2 pt-3 border-t border-ratlla flex items-center gap-2 min-h-[44px]">
          <p className="flex-1 text-sorra leading-snug">
            <b className="text-crema">{curt(r.match)}, {r.match.opponent}</b> {r.match.result.replace(/\s*-\s*/, '–')}<br/>
            {detail(r, active)}
          </p>
          {onOpen && (
            <button type="button" onClick={() => onOpen(r.match)}
              className="shrink-0 min-h-[44px] px-2 font-semibold text-gold">
              Veure partit
            </button>
          )}
        </div>
      )}
    </div>
  );
}
