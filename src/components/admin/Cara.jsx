import React from 'react';

const BASE = import.meta.env.BASE_URL;
export const Cara = ({ p, size = 36, className = '' }) => (
  <span className={`shrink-0 rounded-full overflow-hidden bg-black ${className}`} style={{ width: size, height: size }}>
    {p?.photo ? <img src={BASE + p.photo} alt="" loading="lazy" className="w-full h-full object-cover" style={{ objectPosition: '50% 6%', transform: 'scale(2.1)', transformOrigin: '50% 9%' }}/>
      : <span className="w-full h-full flex items-center justify-center font-display font-bold text-pols" style={{ fontSize: size * 0.5 }}>{(p?.shirtName || p?.name || '?')[0]}</span>}
  </span>
);
