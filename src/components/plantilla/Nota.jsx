// D'on surt la nota: 70 de base, més o menys el que fa cada bloc
import React from 'react';
import { ChevronDown } from 'lucide-react';
import { defenseType } from '../../defensa.js';
import { coma } from '../../portada.js';
import { H2 } from '../ui.jsx';

const NOM = { atac: 'Atac', defensa: 'Defensa', equip: 'Equip' };
const FRASE = { atac: 'Gols, assistències, xuts i passes clau.', defensa: 'Robatoris, recuperacions, talls, pressions i salvades.', equip: 'Gols a favor menys gols en contra mentre juga. Compta a les dues notes.' };
const sig = (v, d = 1) => `${v >= 0.05 ? '+' : v <= -0.05 ? '−' : ''}${coma(Math.abs(v), d)}`;
const to = (v) => v > 0.05 ? 'text-verd' : v < -0.05 ? 'text-garnet-clar' : 'text-sorra';
// Diferència amb la mitjana, en proporció a la seva mida
const mots = (v, m) => { const r = (v - m) / Math.max(Math.abs(m), 0.3); return r > 0.5 ? 'molt per sobre' : r > 0.1 ? 'per sobre' : r < -0.5 ? 'molt per sota' : r < -0.1 ? 'per sota' : 'a la mitjana'; };

export default function Nota({ ex, rating, rol }) {
  const dalt = ex.notes.atac >= ex.notes.defensa ? 'atac' : 'defensa', pc = (k) => Math.round(ex.pesos[k] * 100);
  return (
    <div className="space-y-5">
      <section>
        <H2>{rating} de nota, {rol.toLowerCase()}</H2>
        <p className="text-sorra max-w-prose">Té una nota d'atac i una de defensa, i es veu la més alta. Tothom surt de 70, la mitjana de l'equip.{rol === 'Polivalent' && ' És polivalent perquè totes dues són bones.'}</p>
        <div className="grid md:grid-cols-2 gap-x-14 gap-y-8 mt-4">{['atac', 'defensa'].map(k => (
          <div key={k}><div className="flex items-end gap-4"><b className={`font-display font-black text-6xl md:text-8xl leading-[0.8] tabular-nums ${k === dalt ? 'text-gold' : ''}`}>{ex.notes[k]}</b><span className="text-[15px] font-semibold">{NOM[k]}</span></div>
            <p className="mt-4 text-[15px] tabular-nums">70 de base, <b className={to(ex.punts[k])}>{sig(ex.punts[k])}</b> {k === 'atac' ? "d'atac" : 'de defensa'}, <b className={to(ex.punts.equip)}>{sig(ex.punts.equip)}</b> d'equip</p></div>))}</div>
      </section>
      <section><H2>Què hi suma i què hi resta</H2>
        {['atac', 'defensa', 'equip'].map(k => (
          <details key={k} open={k === dalt} className="group border-t border-ratlla">
            <summary className="min-h-[48px] py-3 flex items-center gap-3 cursor-pointer list-none"><span className="flex-1"><b className="font-display text-xl">{NOM[k]}</b><span className="block text-sorra leading-snug">{FRASE[k]}</span></span><b className={`font-display text-[1.45rem] tabular-nums ${to(ex.punts[k])}`}>{sig(ex.punts[k])}</b><ChevronDown className="w-5 h-5 text-pols transition-transform group-open:rotate-180"/></summary>
            <div className="pb-5">
              {k === 'defensa' && !ex.defensaApuntada && <p className="text-sorra">No hi ha defensa apuntada d'ell: compta com la mitjana.</p>}
              {k === 'equip' ? ex.mesures.filter(x => x.bloc === k).map(x => <Linia key={x.nom} nom={x.nom} v={x.v} m={x.m}/>)
                : (k === 'atac' || ex.defensaApuntada) && <>
                  {ex.detall[k].map(d => <Linia key={d.key} nom={`${d.n} ${(d.nom || defenseType(d.key)?.label || '').toLowerCase()}`} sub={`cada una val ${String(d.pes).replace('.', ',')}`} v={d.v} m={d.m} pts={d.pts}/>)}
                  {(() => { const aj = ex.punts[k] - ex.detall[k].reduce((a, d) => a + d.pts, 0); return Math.abs(aj) >= 0.05 && <Linia nom="Ajust per pocs minuts" pts={aj}/>; })()}
                  <Linia fort nom="Total" v={ex.sac[k].v} m={ex.sac[k].m} pts={ex.punts[k]}/></>}
            </div>
          </details>))}
      </section>
      <p className="text-pols max-w-prose">Les xifres són gols equivalents per 50 minuts jugats, així no guanya qui juga més. La nota d'atac és {pc('atac')} % atac i {pc('equip')} % equip; la de defensa, {pc('defensa')} % defensa i {pc('equip')} % equip.{ex.confDef < 1 && ' La defensa encara pesa poc: hi ha pocs partits apuntats.'}</p>
    </div>
  );
}

const Linia = ({ nom, sub, v, m, pts, fort }) => (
  <div className={`flex items-center gap-3 py-2 ${fort ? 'border-t border-ratlla mt-1 font-semibold' : ''}`}>
    <span className="flex-1 min-w-0">{nom}{sub && <span className="block text-sm text-pols">{sub}</span>}</span>
    {v != null && <span className="text-right text-sm text-sorra leading-tight tabular-nums"><b className="text-crema text-base">{String(v).replace('.', ',')}</b> {mots(v, m)}<span className="block text-pols">la mitjana és {String(m).replace('.', ',')}</span></span>}
    {pts != null && <b className={`w-14 text-right font-display text-xl tabular-nums ${to(pts)}`}>{sig(pts)}</b>}
  </div>
);
