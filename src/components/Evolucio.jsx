// El partit en una ratlla: la diferència de gols minut a minut. Per damunt guanyem, per sota perdem
import React, { useId, useMemo } from 'react';
import { evolucio } from '../portada.js';

export default function Evolucio({ match, alt = 96, minuts = 50, className = '' }) {
  const id = useId();
  const d = useMemo(() => {
    const ev = evolucio(match);
    if (!ev.length) return null;
    const fi = Math.max(minuts * 60, ev.at(-1).t + 30), dif = ev.map(e => e.a - e.b), up = Math.max(1, ...dif), dn = Math.min(-1, ...dif);
    const x = (t) => (t / fi) * 1000, y = (v) => 6 + ((up - v) / (up - dn)) * 88;
    let p = `M0 ${y(0)}`, prev = 0;
    ev.forEach((e, i) => { p += `H${x(e.t)}V${y(dif[i])}`; prev = dif[i]; });
    return { line: `${p}H1000`, area: `${p}H1000V${y(0)}H0Z`, zero: y(0), ev, x, y, dif, prev };
  }, [match, minuts]);
  if (!d) return null;
  const { a, b } = d.ev.at(-1);
  return (
    <figure className={className}>
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="block w-full" style={{ height: alt }} role="img" aria-label={`Evolució del marcador fins al ${a} a ${b}`}>
        <defs>
          <clipPath id={`${id}u`}><rect x="0" y="-5" width="1000" height={d.zero + 5}/></clipPath>
          <clipPath id={`${id}d`}><rect x="0" y={d.zero} width="1000" height="110"/></clipPath>
        </defs>
        {[['u', 'rgb(var(--verd))'], ['d', '#C0392B']].map(([k, c]) => <g key={k} clipPath={`url(#${id}${k})`}><path d={d.area} fill={c} opacity=".28"/><path d={d.line} fill="none" stroke={c === '#C0392B' ? 'rgb(var(--garnet-clar))' : c} strokeWidth="2.5" vectorEffect="non-scaling-stroke"/></g>)}
        <line x1="0" x2="1000" y1={d.zero} y2={d.zero} stroke="rgb(var(--crema))" strokeOpacity=".28" vectorEffect="non-scaling-stroke"/>
      </svg>
      <figcaption className="flex justify-between text-sm text-pols tabular-nums mt-1"><span>0'</span><span>{Math.round(minuts / 2)}'</span><span>{minuts}'</span></figcaption>
    </figure>
  );
}
