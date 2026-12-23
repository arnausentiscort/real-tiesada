// La llista: de cada partit, què hi ha i què falta
import React from 'react';
import { Check, Minus, Plus, ChevronRight } from 'lucide-react';
import { completeness, matchToForm } from './model.js';
import { readDraft } from './usePartit.js';
import { Btn } from './kit.jsx';

const llista = (l) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} i ${l[l.length - 1]}`;
const fa = (at) => { const m = Math.round((Date.now() - at) / 60000); return m < 1 ? 'ara mateix' : m < 60 ? `fa ${m} min` : m < 1440 ? `fa ${Math.round(m / 60)} h` : `fa ${Math.round(m / 1440)} dies`; };
const Marca = ({ ok }) => ok === true ? <Check className="w-[18px] h-[18px] text-gold" strokeWidth={2.5}/> : ok === 'mig' ? <span className="w-2.5 h-2.5 rounded-full border-2 border-gold"/> : <Minus className="w-4 h-4 text-ink-600"/>;

export default function Partits({ db, season, published, onOpen, onNew, pendingCal }) {
  const rows = [...(db.matches || [])].reverse().map(m => {
    const form = published.get(m.id) || matchToForm(m), d = readDraft(m.id);
    const work = d?.v ? d.match : form;
    return { m, form, draft: d?.v ? d : null, ...completeness(work, season.id), result: work.result || m.result };
  });
  // El que toca: el partit més nou que no està acabat, o l'esborrany a mitges
  const main = rows.find(r => r.draft) || rows.slice(0, 3).find(r => r.falten.length);
  const heads = rows[0]?.parts || [];
  const nou = readDraft('nou');
  const col = (r) => { const [a, b] = r.split('-').map(Number); return a > b ? 'text-gold' : a < b ? 'text-garnet-clar' : 'text-crema'; };
  return (
    <div className="max-w-6xl mx-auto px-4 lg:px-8 py-6 lg:py-10">
      {main && (
        <section className="grid md:grid-cols-[auto_1fr_auto] gap-x-8 gap-y-4 items-center pb-8 lg:pb-10">
          <p className={`font-display font-extrabold text-7xl lg:text-8xl leading-[0.8] tabular-nums whitespace-nowrap ${col(main.result)}`}>{main.result.replace(/\s*-\s*/, '–')}</p>
          <div>
            <h2 className="font-display font-bold text-3xl lg:text-4xl leading-none">{main.m.opponent}</h2>
            <p className="text-sorra mt-2 text-[17px] leading-snug max-w-[52ch]">{main.m.jornada}, {main.m.date}. {main.falten.length ? <>Falten <span className="text-crema">{llista(main.falten.map(f => f.falta))}</span>.</> : 'No hi falta res.'}
              {main.draft && <span className="text-gold"> Tens canvis sense pujar, de {fa(main.draft.at)}.</span>}</p>
          </div>
          <Btn tone="gold" className="min-h-[52px] px-6 text-[17px] w-full md:w-auto" onClick={() => onOpen(main.m)}>{main.draft ? 'Continuar' : 'Apuntar el partit'}</Btn>
        </section>
      )}
      <div className="flex items-center justify-between gap-3 border-t border-ratlla pt-5 pb-2">
        <h2 className="font-display font-bold text-2xl leading-none">Partits del {season.label}</h2>
        <Btn onClick={() => onNew()}><Plus className="w-4 h-4"/>{nou?.v ? 'Continuar el nou' : pendingCal[0] ? `Partit nou: ${pendingCal[0].opponent}` : 'Partit nou'}</Btn>
      </div>
      <div className="hidden lg:grid grid-cols-[52px_72px_1fr_repeat(var(--n),72px)_24px] text-sm text-pols h-9 items-end pb-1.5" style={{ '--n': heads.length }}>
        <span/><span/><span/>{heads.map(h => <span key={h.id} className="text-center">{h.label}</span>)}<span/>
      </div>
      <ul>
        {rows.map(r => (
          <li key={r.m.id} className="border-t border-ratlla/70">
            <button type="button" onClick={() => onOpen(r.m)} style={{ '--n': r.parts.length }}
              className="w-full text-left grid grid-cols-[44px_64px_1fr_24px] lg:grid-cols-[52px_72px_1fr_repeat(var(--n),72px)_24px] items-center min-h-[60px] py-2 hover:bg-ink-850 transition-colors">
              <span className="font-display font-semibold text-lg text-pols">{r.m.jornada.replace('Jornada ', 'J')}</span>
              <span className={`font-display font-bold text-2xl tabular-nums ${col(r.result)}`}>{r.result.replace(/\s*-\s*/, '–')}</span>
              <span className="min-w-0 pr-3">
                <span className="block font-semibold text-[17px] truncate">{r.m.opponent}</span>
                {r.draft ? <span className="block text-sm text-gold">Sense pujar, {fa(r.draft.at)}</span>
                  : <span className="lg:hidden block text-sm text-pols truncate">{r.falten.length ? `Falten ${llista(r.falten.map(f => f.falta))}` : 'Complet'}</span>}
              </span>
              {r.parts.map(p => <span key={p.id} title={`${p.label}: ${p.ok === true ? (p.n ?? 'hi és') : `falta ${p.falta}`}`} className="hidden lg:flex justify-center"><Marca ok={p.ok}/></span>)}
              <ChevronRight className="w-5 h-5 text-pols"/>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
