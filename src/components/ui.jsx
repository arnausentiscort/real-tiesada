// Les peces que es repeteixen a tota la web
import React, { useEffect, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { goBack } from '../router.js';
import { COLOR_R, marcador } from '../portada.js';

export const BASE = import.meta.env.BASE_URL;
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// L'escut d'un equip; si apuntamelo no en té, les inicials
export function Escut({ equip, size = 28, className = '' }) {
  if (!equip) return null;
  const st = { width: size, height: size };
  const src = equip.nosaltres ? 'escut.svg' : equip.escut;
  if (src) return <img src={BASE + src} alt="" loading="lazy" style={st} className={`object-contain shrink-0 ${className}`}/>;
  const inicials = equip.nom.split(/\s+/).filter(w => !/^fc$/i.test(w)).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return <span aria-hidden style={{ ...st, fontSize: size * 0.5 }} className={`rounded-full shrink-0 flex items-center justify-center font-display font-bold bg-ink-700 text-crema ${className}`}>{inicials}</span>;
}
export const NOSALTRES = { nom: 'Real Tiesada', nosaltres: true };
export const equipPerNom = (rivals, nom) => (rivals && nom && rivals.equips.find(e => norm(e.nom) === norm(nom))) || null;

// Les fotos són sobre negre pur: amb `lighten` el jugador surt del fons i no d'una caixa
export function Foto({ p, cel, className = '', pos = 'center 12%', eager }) {
  const src = (cel && p?.photoCel) || p?.photo;
  if (!src) return <span aria-hidden className={`flex items-center justify-center font-display font-bold text-ink-600 text-[1.7rem] ${className}`}>{(p?.shirtName || p?.name || '?')[0]}</span>;
  return <img src={BASE + src} alt="" loading={eager ? 'eager' : 'lazy'} className={`object-cover [.fosc_&]:mix-blend-lighten ${className}`} style={{ objectPosition: pos }}/>;
}
export const Cara = ({ p, size = 36, className = '' }) => (
  <span className={`shrink-0 rounded-full overflow-hidden bg-black ${className}`} style={{ width: size, height: size }}>
    {p?.photo ? <img src={BASE + p.photo} alt="" loading="lazy" className="w-full h-full object-cover" style={{ objectPosition: '50% 6%', transform: 'scale(2.1)', transformOrigin: '50% 9%' }}/>
      : <span className="w-full h-full flex items-center justify-center font-display font-bold text-pols" style={{ fontSize: size * 0.5 }}>{(p?.shirtName || p?.name || '?')[0]}</span>}
  </span>
);

// Les ratlles granes de la samarreta, que es fonen cap amunt
export const Ratlles = ({ className = '', style }) => <div aria-hidden className={`ratlles pointer-events-none ${className}`} style={style}/>;

export const Resultat = ({ m, className = '' }) => { const { gf, ga, r } = marcador(m); return <span className={`font-display font-bold tabular-nums whitespace-nowrap ${COLOR_R[r]} ${className}`}>{gf}–{ga}</span>; };
export const Forma = ({ forma, className = '' }) => (
  <span role="img" className={`inline-flex items-center gap-1 align-middle ${className}`} aria-label={`Últims: ${(forma || []).join(', ')}`}>
    {(forma || []).map((r, i) => <i key={i} className={`w-2 h-2 rounded-full ${{ V: 'bg-[#2FA56B]', E: 'bg-[#E0A21B]', D: 'bg-[#D2432F]' }[r]}`}/>)}
  </span>
);

export const Capcalera = ({ children, sub, dreta }) => (
  <header className="flex items-end justify-between gap-4 mb-3">
    <div className="min-w-0"><h1 className="font-display font-extrabold text-[2rem] md:text-6xl leading-[0.9] text-crema">{children}</h1>{sub && <p className="text-sorra mt-2">{sub}</p>}</div>{dreta}
  </header>
);
export const H2 = ({ children, dreta, className = '' }) => (
  <div className={`flex items-baseline justify-between gap-3 mb-3 ${className}`}><h2 className="font-display font-bold text-[1.45rem] leading-none text-crema">{children}</h2>{dreta}</div>
);
export const Pestanyes = ({ items, value, onChange, label, className = '' }) => {
  const ref = useRef(null);
  useEffect(() => { const c = ref.current, b = c?.querySelector('[aria-pressed="true"]'); if (b) c.scrollLeft = b.offsetLeft - c.offsetLeft - (c.clientWidth - b.offsetWidth) / 2; }, [value]);
  return <div ref={ref} role="group" aria-label={label} className={`flex md:gap-1 overflow-x-auto no-scrollbar border-b border-ratlla ${className}`}>
    {items.map(([id, l]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
      className={`min-h-[44px] px-2 md:px-3 text-[14.5px] md:text-base first:pl-0 whitespace-nowrap font-semibold border-b-2 -mb-px transition-colors ${value === id ? 'text-crema border-garnet' : 'text-pols border-transparent hover:text-crema'}`}>{l}</button>)}
  </div>;
};
export const Tornar = ({ to, children }) => (
  <button type="button" onClick={() => goBack(to)} className="min-h-[44px] -ml-1 pr-3 inline-flex items-center gap-1.5 text-sorra hover:text-crema font-semibold"><ArrowLeft className="w-5 h-5"/>{children}</button>
);
export const Boto = ({ tone = 'gold', className = '', children, ...p }) => (
  <button type="button" {...p} className={`min-h-[44px] px-5 rounded-lg font-semibold inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98] ${tone === 'gold' ? 'bg-garnet text-white hover:bg-[#a52f22] [.fosc_&]:bg-gold [.fosc_&]:text-ink-950 [.franja_&]:!bg-white [.franja_&]:!text-black' : 'bg-ink-800 text-crema hover:bg-ink-700'} ${className}`}>{children}</button>
);
// Victòries, empats, derrotes i gols
export function Xifres({ T }) {
  return <dl className="grid grid-cols-5 gap-x-2">{[[T.v, 'victòries', 'text-verd'], [T.e, T.e === 1 ? 'empat' : 'empats', 'text-empat'], [T.d, 'derrotes', 'text-garnet-clar'], [T.gf, 'a favor', ''], [T.ga, 'en contra', 'text-sorra']].map(([v, l, c]) =>
    <div key={l} className="flex flex-col-reverse"><dt className="text-sorra mt-1.5 text-[14px] sm:text-base">{l}</dt><dd className={`font-display font-black text-[2rem] sm:text-6xl md:text-8xl leading-[0.85] tabular-nums ${c}`}>{v}</dd></div>)}</dl>;
}
