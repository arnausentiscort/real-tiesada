import React, { useEffect, useState } from 'react';
import { Monitor, Mail, ArrowRight } from 'lucide-react';
import { GALA, VOTERS } from '../../gala/premis.js';
import { status } from '../../gala/api.js';
import { player } from '../../gala/stats.js';
import { Ratlles } from '../ui.jsx';
import { goTo } from '../../router.js';

function VoterAvatar({ name }) {
  const [broken, setBroken] = useState(false);
  const p = player(name);
  const initials = name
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
        alt={name}
        title={name}
        onError={() => setBroken(true)}
        className="w-10 h-10 rounded-full object-cover ring-1 ring-white/15"
      />
    );
  }

  return (
    <div
      title={name}
      className="w-10 h-10 rounded-full bg-ink-800 ring-1 ring-white/15 flex items-center justify-center text-xs font-medium text-white/80"
    >
      {initials}
    </div>
  );
}

export default function GalaHome() {
  const [galaStatus, setGalaStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const res = await status();
        if (!active) return;
        setGalaStatus({
          open: Boolean(res?.open),
          done: Array.isArray(res?.done) ? res.done : [],
        });
        setError('');
      } catch (e) {
        if (active) setError(e.message || 'No s\'ha pogut carregar l\'estat de la gala');
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    const timer = window.setInterval(load, 20000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const done = galaStatus?.done || [];
  const total = VOTERS.length;
  const pct = Math.min(100, Math.round((done.length / Math.max(1, total)) * 100));

  return (
    <div className="relative isolate min-h-screen bg-ink-950 text-crema flex flex-col items-center justify-between px-6 py-10 overflow-hidden">
      <Ratlles className="absolute inset-x-0 bottom-0 h-[70%] opacity-60 -z-10 [--w:12.5vw] md:[--w:6.25vw]"/>
      <div className="w-full max-w-md flex-1 flex flex-col justify-center">
        <img src={`${import.meta.env.BASE_URL}escut.svg`} alt="" className="w-24 h-28 object-contain object-left mb-6"/>
        <h1 className="font-display font-black text-7xl md:text-8xl leading-[0.85]"><span className="block text-4xl font-bold mb-1">Gala del</span><span className="text-gold">{GALA.title}</span></h1>
        <p className="mt-4 text-lg text-sorra">{GALA.dateLabel}</p>

        <div className="w-full mt-12">
          {loading ? (
            <div className="h-20 flex items-center justify-center text-sm text-white/50">
              Carregant…
            </div>
          ) : error ? (
            <p className="text-sm text-garnet-clar">{error}</p>
          ) : (
            <>
              <p className="text-2xl sm:text-3xl font-semibold text-white">
                <span className="text-gold">{done.length}</span> de {total} ja han votat
              </p>

              <div className="mt-4 w-full h-1.5 rounded-full bg-ink-800 overflow-hidden">
                <div
                  className="h-full bg-gold transition-all duration-500 motion-reduce:transition-none"
                  style={{ width: `${pct}%` }}
                />
              </div>

              {done.length > 0 && (
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  {done.map((name) => (
                    <VoterAvatar key={name} name={name} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="w-full mt-12">
          {galaStatus?.open ? (
            <p className="text-lg text-gold font-medium px-4 py-3">
              La votació s'ha tancat. Ens veiem a la gala.
            </p>
          ) : (
            <button
              type="button"
              onClick={() => goTo('/gala/vota')}
              className="w-full min-h-[52px] rounded-2xl bg-gold hover:bg-[#f0d298] active:scale-[0.99] text-ink-950 font-semibold text-lg flex items-center justify-center gap-2 transition-all motion-reduce:transition-none"
            >
              <span>Votar</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      <footer className="w-full max-w-md pt-10 flex items-center justify-center gap-6">
        <button
          type="button"
          onClick={() => goTo('/gala/escenari')}
          className="min-h-[44px] px-3 inline-flex items-center gap-2 text-sm text-sorra hover:text-crema transition-colors"
        >
          <Monitor className="w-4 h-4" />
          <span>Pantalla de la gala</span>
        </button>
        <button
          type="button"
          onClick={() => goTo('/gala/sobre')}
          className="min-h-[44px] px-3 inline-flex items-center gap-2 text-sm text-sorra hover:text-crema transition-colors"
        >
          <Mail className="w-4 h-4" />
          <span>Sóc presentador</span>
        </button>
      </footer>
    </div>
  );
}
