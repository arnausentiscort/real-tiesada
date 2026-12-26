import React, { useEffect, useState } from 'react';
import { BASE } from './ui.jsx';

// Arrencada curta: ratlles, escut i nom. Tocar la salta
export default function LoadingScreen({ onDone }) {
  const [surt, setSurt] = useState(false);
  useEffect(() => {
    const quiet = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const t1 = setTimeout(() => setSurt(true), quiet ? 200 : 900), t2 = setTimeout(onDone, quiet ? 400 : 1150);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  return (
    <div onClick={onDone} className={`fosc fixed inset-0 z-[9999] overflow-hidden bg-ink-950 cursor-pointer transition-opacity duration-200 ${surt ? 'opacity-0' : ''}`}>
      <div className="ratlles animate-ratlles absolute inset-0 [--w:12.5vw] md:[--w:6.25vw]"/>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <img src={`${BASE}escut.svg`} alt="" className="animate-puja w-32 h-40 object-contain"/>
        <h1 className="animate-puja mt-6 font-display font-black text-6xl leading-none" style={{ animationDelay: '90ms' }}>Real Tiesada</h1>
      </div>
    </div>
  );
}
