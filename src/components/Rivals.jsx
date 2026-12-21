import React from 'react';
import { useSeason } from '../SeasonContext.jsx';
import { goTo } from '../router.js';

const BASE = import.meta.env.BASE_URL;
const MESOS = ['Gen', 'Feb', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Des'];
const dataCurta = d => { const x = new Date(d.replace(' ', 'T')); return `${x.getDate()} ${MESOS[x.getMonth()]}`; };
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// L'escut d'un equip; si apuntamelo no en té, les inicials amb el color de la samarreta
export function Escut({ equip, size = 28, className = '' }) {
  if (!equip) return null;
  const st = { width: size, height: size };
  if (equip.escut) {
    return <img src={BASE + equip.escut} alt="" loading="lazy" style={st}
      className={`object-contain shrink-0 ${className}`} />;
  }
  const inicials = equip.nom.split(/\s+/).filter(w => !/^fc$/i.test(w)).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <span style={{ ...st, background: equip.color || '#333', fontSize: size * 0.38 }}
      className={`rounded-full shrink-0 flex items-center justify-center font-black text-black/70 ${className}`}>
      {inicials}
    </span>
  );
}

// Busca l'equip pel nom tal com surt al calendari o a la classificació
export function equipPerNom(rivals, nom) {
  if (!rivals || !nom) return null;
  return rivals.equips.find(e => norm(e.nom) === norm(nom)) || null;
}

function Forma({ forma }) {
  return (
    <span className="flex gap-[3px]">
      {(forma || []).map((r, i) => (
        <span key={i} className="w-2 h-2 rounded-full"
          style={{ background: r === 'V' ? '#4ade80' : r === 'E' ? '#facc15' : '#f87171' }} />
      ))}
    </span>
  );
}

// Resultat d'un partit vist des d'un equip: V / E / D
const resultat = (p, slug) => {
  const meus = p.a === slug ? p.ga : p.gb, seus = p.a === slug ? p.gb : p.ga;
  return { meus, seus, r: meus > seus ? 'V' : meus < seus ? 'D' : 'E' };
};
const COLOR = { V: 'text-emerald-400', E: 'text-yellow-400', D: 'text-red-400' };
const FONS = { V: 'bg-emerald-400/10', E: 'bg-yellow-400/10', D: 'bg-red-400/10' };

export default function Rivals({ slug }) {
  const { db } = useSeason();
  const R = db.rivals;
  if (!R) {
    return <p className="text-gray-500 text-center py-24">Encara no hi ha dades dels rivals d'aquesta temporada.</p>;
  }
  const equip = slug && R.equips.find(e => e.slug === slug);
  return equip ? <FitxaRival R={R} equip={equip} db={db} /> : <LlistaRivals R={R} />;
}

function LlistaRivals({ R }) {
  const nosaltres = R.equips.find(e => e.nosaltres);
  const altres = R.equips.filter(e => !e.nosaltres);
  return (
    <div className="space-y-6 animate-fade-in">
      <header>
        <h2 className="text-3xl font-black text-white mb-1">Rivals</h2>
        <p className="text-gray-500 text-sm">Fins a la jornada {R.jornada} · font: apuntamelo</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {altres.map(e => {
          const nostres = R.partits.filter(p => (p.a === e.slug || p.b === e.slug) && (p.a === nosaltres?.slug || p.b === nosaltres?.slug));
          return (
            <button key={e.slug} onClick={() => goTo('/rivals/' + e.slug)}
              className="bg-[#1a1a1a] border border-white/5 hover:border-[#E5C07B]/30 rounded-2xl p-4 flex items-center gap-4 text-left transition-colors">
              <Escut equip={e} size={52} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-[#E5C07B] font-black text-sm">#{e.pos}</span>
                  <span className="text-white font-bold truncate">{e.nom}</span>
                </div>
                <p className="text-gray-500 text-xs mt-0.5">
                  {e.pts} pts · {e.pg}V {e.pe}E {e.pp}D · {e.gf}-{e.gc}
                </p>
                <div className="flex items-center gap-3 mt-1.5">
                  <Forma forma={e.forma} />
                  {nostres.map(p => {
                    const { meus, seus, r } = resultat(p, nosaltres.slug);
                    return <span key={p.id} className={`text-[11px] font-bold px-1.5 rounded ${FONS[r]} ${COLOR[r]}`}>J{p.jornada} {meus}-{seus}</span>;
                  })}
                </div>
              </div>
              <span className="text-gray-600 text-lg">›</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-gray-700 text-center">Els requadres de colors són els nostres resultats contra ells.</p>
    </div>
  );
}

function FitxaRival({ R, equip, db }) {
  const perSlug = Object.fromEntries(R.equips.map(e => [e.slug, e]));
  const nosaltres = R.equips.find(e => e.nosaltres);
  const seus = R.partits.filter(p => p.a === equip.slug || p.b === equip.slug).sort((a, b) => b.jornada - a.jornada);
  const contraNosaltres = seus.filter(p => p.a === nosaltres?.slug || p.b === nosaltres?.slug);
  const ara = new Date();
  const proper = (db.calendar || []).find(c => new Date(c.date) > ara && norm(c.opponent) === norm(equip.nom));
  const pj = equip.pj || 1;

  return (
    <div className="space-y-6 animate-fade-in">
      <button onClick={() => goTo('/rivals')} className="text-gray-500 hover:text-white text-sm">‹ Rivals</button>

      {/* Capçalera */}
      <div className="bg-[#1a1a1a] border border-white/5 rounded-2xl p-5 flex items-center gap-5"
        style={equip.color ? { boxShadow: `inset 4px 0 0 ${equip.color}` } : undefined}>
        <Escut equip={equip} size={84} />
        <div className="min-w-0">
          <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">{equip.nom}</h2>
          <p className="text-gray-400 text-sm mt-1">
            <span className="text-[#E5C07B] font-black">{equip.pos}r</span> · {equip.pts} punts · {equip.pj} partits
          </p>
          <div className="mt-2"><Forma forma={equip.forma} /></div>
        </div>
      </div>

      {/* Xifres */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ['Victòries', `${equip.pg}`, `${equip.pe} empats · ${equip.pp} derrotes`],
          ['Gols a favor', (equip.gf / pj).toFixed(1), 'per partit'],
          ['Gols en contra', (equip.gc / pj).toFixed(1), 'per partit'],
          ['Diferència', `${equip.gf - equip.gc > 0 ? '+' : ''}${equip.gf - equip.gc}`, `${equip.gf}-${equip.gc}`],
        ].map(([t, v, s]) => (
          <div key={t} className="bg-[#1a1a1a] border border-white/5 rounded-2xl p-4">
            <p className="text-gray-500 text-xs">{t}</p>
            <p className="text-white text-2xl font-black mt-1">{v}</p>
            <p className="text-gray-600 text-[11px]">{s}</p>
          </div>
        ))}
      </div>

      {/* Contra nosaltres */}
      <section className="bg-[#1a1a1a] border border-white/5 rounded-2xl p-4">
        <h3 className="text-white font-bold mb-3">Contra nosaltres</h3>
        {contraNosaltres.length === 0 && !proper && <p className="text-gray-600 text-sm">Encara no hi hem jugat.</p>}
        <div className="space-y-2">
          {contraNosaltres.map(p => {
            const { meus, seus: ells, r } = resultat(p, nosaltres.slug);
            return (
              <div key={p.id} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${FONS[r]}`}>
                <span className="text-gray-500 text-xs w-16">J{p.jornada} · {dataCurta(p.data)}</span>
                <span className={`font-black ${COLOR[r]}`}>{r === 'V' ? 'Guanyem' : r === 'D' ? 'Perdem' : 'Empat'} {meus}-{ells}</span>
              </div>
            );
          })}
          {proper && (
            <div className="flex items-center gap-3 rounded-xl px-3 py-2 border border-[#E5C07B]/30">
              <span className="text-gray-500 text-xs w-16">{proper.jornada.replace('Jornada ', 'J')}</span>
              <span className="text-[#E5C07B] font-bold">Pròxim: {proper.dateLabel}</span>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-6 items-start">
        {/* Tots els seus partits */}
        <section className="bg-[#1a1a1a] border border-white/5 rounded-2xl p-4">
          <h3 className="text-white font-bold mb-3">Els seus partits</h3>
          <div className="divide-y divide-white/5">
            {seus.map(p => {
              const altre = perSlug[p.a === equip.slug ? p.b : p.a];
              const { meus, seus: ells, r } = resultat(p, equip.slug);
              return (
                <button key={p.id} onClick={() => altre.nosaltres || goTo('/rivals/' + altre.slug)}
                  className="w-full flex items-center gap-3 py-2.5 text-left hover:bg-white/[0.02] rounded-lg px-1">
                  <span className="text-gray-600 text-xs w-8 shrink-0">J{p.jornada}</span>
                  <Escut equip={altre} size={26} />
                  <span className={`flex-1 truncate text-sm ${altre.nosaltres ? 'text-[#E5C07B] font-bold' : 'text-gray-300'}`}>
                    {p.a === equip.slug ? 'vs' : 'a'} {altre.nom}
                  </span>
                  <span className={`w-12 text-center text-xs font-black rounded-md py-0.5 ${FONS[r]} ${COLOR[r]}`}>{meus}-{ells}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Golejadors */}
        <section className="bg-[#1a1a1a] border border-white/5 rounded-2xl p-4">
          <h3 className="text-white font-bold mb-1">Qui marca</h3>
          <p className="text-gray-600 text-xs mb-3">Els que més vigilar</p>
          {equip.golejadors.length === 0 && <p className="text-gray-600 text-sm">Sense gols apuntats.</p>}
          <div className="space-y-2.5">
            {equip.golejadors.map((g, i) => (
              <div key={g.nom} className="flex items-center gap-3">
                <span className={`w-5 text-sm font-black ${i === 0 ? 'text-[#E5C07B]' : 'text-gray-600'}`}>{i + 1}</span>
                <span className="flex-1 text-sm text-white truncate">{g.nom}</span>
                <span className="text-white font-black">{g.gols}</span>
                <span className="text-gray-600 text-[11px] w-16 text-right">en {g.partits} part.</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
