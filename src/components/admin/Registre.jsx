// Tot el que hi ha apuntat, per ordre. Clicar el minut hi porta; clicar la línia l'edita.
import React, { useMemo, useState } from 'react';
import { TriangleAlert, X } from 'lucide-react';
import { defenseType } from '../../defensa.js';
import { normTime, toSec } from './matchTime.js';
import { bySec, isPending, pendingGoals } from './model.js';
import { ICON } from './kit.jsx';

export function buildItems(match, sn) {
  const out = [], subs = [...(match.subs || [])].sort(bySec), pend = new Set(pendingGoals(match));
  subs.forEach((s, i) => {
    if (s._isBreak) return out.push({ kind: 'final', ref: s, t: s.time, text: 'Final del partit' });
    const field = s.onPitch.filter(x => x !== s.goalkeeper), prev = subs.slice(0, i).reverse().find(x => !x._isBreak);
    if (!prev) return out.push({ kind: 'inici', ref: s, t: s.time, text: `Surten ${field.map(sn).join(', ')} i ${sn(s.goalkeeper)} de porter` });
    const pf = prev.onPitch.filter(x => x !== prev.goalkeeper);
    const inn = field.filter(x => !pf.includes(x)), outp = pf.filter(x => !field.includes(x)), next = subs.slice(i + 1).find(x => !x._isBreak);
    const quick = next && toSec(next.time) - toSec(s.time) < 60 && (inn.some(x => !next.onPitch.includes(x)) || outp.some(x => next.onPitch.includes(x)));
    const txt = [inn.length && `Entra ${inn.map(sn).join(', ')}`, outp.length && `surt ${outp.map(sn).join(', ')}`, prev.goalkeeper !== s.goalkeeper && `${sn(s.goalkeeper)} a porteria`].filter(Boolean).join(' · ');
    out.push({ kind: 'canvi', ref: s, t: s.time, text: txt || 'Cap diferència amb l\'anterior', warn: quick ? 'es desfà en menys d\'un minut' : !txt ? 'no canvia ningú' : null });
  });
  (match.goals || []).forEach(g => {
    const f = g.type === 'favor', on = [...(g.onPitch || []), g.goalkeeper], p = pend.has(g);
    out.push({ kind: f ? 'gol' : 'golC', ref: g, t: g.time, pending: p, text: f ? (g.scorer ? `Gol d'${sn(g.scorer)}${g.assist ? `, assistència de ${sn(g.assist)}` : ''}` : 'Gol a favor, falta dir de qui') : `Gol en contra${g.notes ? `. ${g.notes}` : ''}`,
      warn: p ? null : !(g.onPitch || []).length ? 'sense alineació' : f && g.scorer && !on.includes(g.scorer) ? `${sn(g.scorer)} no hi era` : g.assist && !on.includes(g.assist) ? `${sn(g.assist)} no hi era` : null });
  });
  const evs = (key, kind, text) => Object.entries(match[key] || {}).forEach(([p, l]) => l.forEach(e => out.push({ kind, ref: e, player: p, t: e.time, text: text(e, p) })));
  evs('shots', 'xut', (e, p) => `Xut d'${sn(p)}, ${e.post ? 'al pal' : e.onTarget ? 'a porta' : 'fora'}`);
  evs('keyPasses', 'pas', (_, p) => `Passi clau d'${sn(p)}`);
  evs('dribbles', 'regat', (_, p) => `Regat d'${sn(p)}`);
  evs('defense', 'defensa', (e, p) => `${defenseType(e.type)?.label || e.type} d'${sn(p)}`);
  (match.cards || []).forEach(c => out.push({ kind: 'targeta', ref: c, t: c.time, text: `${c.color === 'red' ? 'Vermella' : 'Groga'} per a ${sn(c.player)}` }));
  (match.moments || []).forEach(m => out.push({ kind: 'moment', ref: m, t: m.time, text: m.text }));
  (match._saveLog || []).forEach(s => out.push({ kind: 'parada', ref: s, t: s.time, text: `Aturada d'${sn(s.gk)}` }));
  // "d'IBÁÑEZ" però "de CORO"
  return out.map(x => ({ ...x, text: x.text.replace(/d'(?=[^AEIOUÀÈÉÍÒÓÚH])/g, 'de ') })).sort((a, b) => (toSec(b.t) ?? 0) - (toSec(a.t) ?? 0));
}

const FILTERS = [
  { id: 'tot', label: 'Tot' }, { id: 'gols', label: 'Gols', k: ['gol', 'golC'] }, { id: 'canvis', label: 'Canvis', k: ['canvi', 'inici', 'final'] },
  { id: 'atac', label: 'Atac', k: ['xut', 'pas', 'regat'] }, { id: 'defensa', label: 'Defensa', k: ['defensa', 'parada'] }, { id: 'cronica', label: 'Crònica', k: ['moment', 'targeta'] },
];
export default function Registre({ items, current, onSeek, onEdit, onDelete }) {
  const [f, setF] = useState('tot');
  const ks = FILTERS.find(x => x.id === f).k;
  const list = useMemo(() => items.filter(i => !ks || ks.includes(i.kind)), [items, f]);
  return (
    <section aria-label="Apuntat">
      <div className="flex gap-1 overflow-x-auto no-scrollbar border-b border-ratlla">
        {FILTERS.map(x => {
          const n = x.k ? items.filter(i => x.k.includes(i.kind)).length : items.length;
          return <button key={x.id} type="button" aria-pressed={f === x.id} onClick={() => setF(x.id)}
            className={`min-h-[44px] px-3 whitespace-nowrap text-[15px] font-semibold border-b-2 -mb-px transition-colors ${f === x.id ? 'text-crema border-gold' : 'text-pols border-transparent hover:text-crema'}`}>{x.label} <span className="tabular-nums font-normal opacity-70">{n}</span></button>;
        })}
      </div>
      <ul>
        {list.map((it, i) => {
          const Icon = ICON[it.kind];
          const col = it.kind === 'gol' ? 'text-gold' : it.kind === 'golC' ? 'text-garnet-clar' : it.kind === 'targeta' && it.ref.color === 'red' ? 'text-garnet-clar' : 'text-pols';
          return (
            <li key={i} className={`flex items-center border-b border-ratlla/60 ${it.ref === current ? 'bg-ink-800' : 'hover:bg-ink-850'}`}>
              <button type="button" onClick={() => onSeek(it)} aria-label={`Anar al ${it.t}`}
                className={`w-14 min-h-[44px] shrink-0 text-left pl-1 font-display font-semibold text-lg tabular-nums ${it.pending ? 'text-pols' : 'text-gold'}`}>{it.pending ? `~${parseInt(it.t, 10)}'` : normTime(it.t) || it.t}</button>
              <button type="button" onClick={() => onEdit(it)} className="flex-1 min-w-0 min-h-[44px] py-2 flex items-start gap-2.5 text-left">
                <Icon className={`w-[18px] h-[18px] mt-0.5 shrink-0 ${col}`} strokeWidth={2}/>
                <span className="text-[15px] leading-snug min-w-0">
                  <span className="line-clamp-2">{it.text}</span>
                  {isPending(it.ref) && it.pending && <span className="text-pols text-sm">Falta el segon exacte</span>}
                  {it.warn && <span className="flex items-center gap-1 text-sm text-garnet-clar"><TriangleAlert className="w-3.5 h-3.5"/>{it.warn}</span>}
                </span>
              </button>
              <button type="button" onClick={() => onDelete(it)} aria-label={`Esborrar: ${it.text}`} className="w-11 h-11 shrink-0 flex items-center justify-center text-pols hover:text-garnet-clar"><X className="w-4 h-4"/></button>
            </li>
          );
        })}
      </ul>
      {!list.length && <p className="py-8 text-center text-pols">{items.length ? 'Res d\'això, encara.' : 'Encara no hi ha res. Comença per qui surt de titular.'}</p>}
    </section>
  );
}
