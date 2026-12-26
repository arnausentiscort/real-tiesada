// Peces petites de l'admin: tot es fa clicant, amb 44 px de toc com a mínim
import React, { useEffect, useState } from 'react';
import { Goal, Crosshair, Send, Shuffle, Shield, Hand, ArrowLeftRight, RectangleVertical, MessageSquareText, Flag, ClipboardList } from 'lucide-react';
import { readTime, fmt } from './model.js';
import { toSec } from './matchTime.js';
import { Cara } from './Cara.jsx';

export const ICON = { gol: Goal, golC: Goal, xut: Crosshair, pas: Send, regat: Shuffle, defensa: Shield, parada: Hand, porter: Hand, canvi: ArrowLeftRight,
  inici: ClipboardList, targeta: RectangleVertical, moment: MessageSquareText, final: Flag };

const TONE = {
  gold:  'bg-gold text-ink-950 hover:bg-[#f0d298] font-bold',
  quiet: 'bg-ink-800 text-crema hover:bg-ink-700 font-semibold',
  bare:  'text-sorra hover:text-crema hover:bg-ink-800 font-semibold',
  bad:   'bg-garnet/20 text-garnet-clar hover:bg-garnet/30 font-semibold',
};
export function Btn({ tone = 'quiet', className = '', children, ...p }) {
  return (
    <button type="button" {...p}
      className={`min-h-[44px] px-4 rounded-lg text-[15px] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-35 disabled:pointer-events-none ${TONE[tone]} ${className}`}>
      {children}
    </button>
  );
}
export const IconBtn = ({ label, className = '', children, ...p }) => (
  <button type="button" aria-label={label} title={label} {...p}
    className={`w-11 h-11 shrink-0 rounded-lg inline-flex items-center justify-center text-sorra hover:text-crema hover:bg-ink-800 transition-colors disabled:opacity-30 disabled:pointer-events-none ${className}`}>{children}</button>
);

export const inputCls = 'w-full min-h-[44px] bg-ink-900 border border-ratlla rounded-lg px-3 text-[16px] text-crema placeholder:text-pols outline-none focus:border-gold/70 transition-colors';
export const Field = ({ label, hint, children }) => (
  <label className="block">
    <span className="block text-sm text-sorra mb-1.5">{label}{hint && <span className="text-pols"> · {hint}</span>}</span>
    {children}
  </label>
);

// Fitxa d'un jugador: la cara (si hi cap), el nom de la samarreta i el dorsal
export function Tile({ name, num, p, state, onClick, disabled, compact }) {
  const cls = {
    sel:  'bg-gold text-ink-950',
    from: 'bg-blau text-ink-950',
    gk:   'bg-ink-800 text-blau hover:bg-ink-700',
    out:  'bg-garnet text-white',
    dim:  'bg-ink-850 text-pols',
  }[state] || 'bg-ink-800 text-crema hover:bg-ink-700';
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={state === 'sel' || state === 'from'}
      className={`${compact ? 'min-h-[44px] px-3 baix:min-h-[40px]' : 'min-h-[52px] px-2.5 lg:min-h-[64px] lg:px-2 baix:min-h-[50px]'} rounded-lg flex items-center gap-2 text-left transition-colors active:scale-[0.98] disabled:opacity-30 ${cls}`}>
      {p && <Cara p={p} size={44} className="hidden lg:block pointer-events-none baix:!w-9 baix:!h-9"/>}
      <span className={p ? 'flex-1 min-w-0 flex lg:block items-center gap-2' : 'contents'}>
        <span className={`font-display font-bold uppercase flex-1 block ${compact ? 'leading-none truncate text-lg' : 'leading-[0.95] line-clamp-2 text-lg lg:text-[21px]'}`}>{name}</span>
        {num != null && <span className="font-display font-semibold text-base leading-none opacity-60 tabular-nums">{num}</span>}
      </span>
    </button>
  );
}

export function Chips({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(o => (
        <button key={String(o.id)} type="button" onClick={() => onChange(o.id)} aria-pressed={value === o.id}
          className={`min-h-[44px] px-3.5 rounded-lg text-[15px] font-semibold transition-colors ${value === o.id ? 'bg-gold text-ink-950' : 'bg-ink-800 text-sorra hover:text-crema'}`}>{o.label}</button>
      ))}
    </div>
  );
}

// Un minut: escrit com surti ("1211", "12:11"), amb ±1 s o agafant el del vídeo
export function TimeField({ value, onChange, now, autoFocus }) {
  const [txt, setTxt] = useState(value);
  useEffect(() => { if (readTime(txt) !== value) setTxt(value); }, [value]);
  const ok = !!readTime(txt);
  const step = (d) => { const v = fmt(Math.max(0, (toSec(value) ?? 0) + d)); setTxt(v); onChange(v); };
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" onClick={() => step(-1)} aria-label="Un segon menys" className="w-11 h-11 rounded-lg bg-ink-800 hover:bg-ink-700 text-lg">−</button>
      <input value={txt} inputMode="numeric" autoFocus={autoFocus} aria-label="Minut" onFocus={e => e.target.select()}
        onChange={e => { setTxt(e.target.value); const n = readTime(e.target.value); if (n && /\d{4}|:\d{2}$/.test(e.target.value)) onChange(n); }}
        onBlur={() => { const n = readTime(txt); if (n) { setTxt(n); onChange(n); } }}
        className={`w-24 h-11 text-center rounded-lg bg-ink-900 border font-display font-bold text-2xl tabular-nums outline-none ${ok ? 'border-ratlla focus:border-gold/70' : 'border-garnet'}`}/>
      <button type="button" onClick={() => step(1)} aria-label="Un segon més" className="w-11 h-11 rounded-lg bg-ink-800 hover:bg-ink-700 text-lg">+</button>
      {now && now !== value && <Btn tone="bare" className="px-3 whitespace-nowrap" onClick={() => { setTxt(now); onChange(now); }}>Ara ({now})</Btn>}
    </div>
  );
}
