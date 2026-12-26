import React, { useEffect, useState } from 'react';
import { marcador } from '../portada.js';
import { BASE } from './ui.jsx';

// Quan s'obre un partit guanyat: les ratlles pugen i el marcador ho omple tot.
// Es veu un cop per partit i aparell; la primera de la temporada té el seu títol
export default function VictoryOverlay({ match, first }) {
  const [estat, setEstat] = useState(null);

  useEffect(() => {
    setEstat(null);
    if (!match) return;
    const key = `rt:victoria:${match.id}`;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch { /* sense memòria: es mostra */ }
    setEstat('dins');
    const t1 = setTimeout(() => setEstat('surt'), 2600), t2 = setTimeout(() => setEstat(null), 3000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [match?.id]);

  if (!estat || !match) return null;
  const { gf, ga } = marcador(match);
  return (
    <button type="button" onClick={() => setEstat(null)} aria-label="Tancar la celebració"
      className={`fosc fixed inset-0 z-[9990] w-full overflow-hidden bg-ink-950 text-left transition-opacity duration-300 ${estat === 'surt' ? 'opacity-0 pointer-events-none' : ''}`}>
      <span className="ratlles animate-ratlles absolute inset-0 [--w:12.5vw] md:[--w:6.25vw]"/>
      <span className="absolute inset-0 flex flex-col justify-center px-5 md:px-[12vw]">
        <img src={`${BASE}escut.svg`} alt="" className="animate-puja w-16 h-20 object-contain object-left"/>
        <span className="animate-puja block mt-6" style={{ animationDelay: '80ms' }}><span className="block font-display font-black text-6xl md:text-8xl leading-[0.9]">Victòria</span><span className="block text-xl mt-2">{first ? 'La primera de la temporada, ' : ''}contra {match.opponent}</span></span>
        <b className="animate-puja block font-display font-black text-verd leading-[0.8] tabular-nums whitespace-nowrap mt-5 text-[min(46vw,50vh)] -ml-1" style={{ animationDelay: '160ms' }}>{gf}–{ga}</b>
      </span>
    </button>
  );
}
