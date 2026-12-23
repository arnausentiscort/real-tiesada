// Editar una cosa ja apuntada: el mateix formulari per a totes, amb els camps que toquen
import React, { useMemo, useState } from 'react';
import { ChevronDown, Trash2 } from 'lucide-react';
import { DEFENSE_TYPES } from '../../defensa.js';
import { lineupAt, normTime, toSec, sameSet } from './matchTime.js';
import { addEvent, dropEvent, bySec, playersInText } from './model.js';
import { Btn, Chips, Field, Tile, TimeField, inputCls } from './kit.jsx';
import { PitchClickable, GoalClickable } from './Camp.jsx';

export const MOMENTS = [{ id: 'bona', label: 'Bona' }, { id: 'dolenta', label: 'Dolenta' }, { id: 'tactica', label: 'Tàctica' }, { id: 'clip', label: 'Clip' }];
const SHOT = [{ id: 'porta', label: 'A porta' }, { id: 'fora', label: 'Fora' }, { id: 'pal', label: 'Al pal' }];
const MAP = { xut: 'shots', pas: 'keyPasses', regat: 'dribbles', defensa: 'defense' };
export const TITLE = { gol: 'Gol a favor', golC: 'Gol en contra', xut: 'Xut', pas: 'Passa clau', regat: 'Regat', defensa: 'Defensa', parada: 'Aturada',
  canvi: 'Canvi', inici: 'Alineació inicial', final: 'Final del partit', targeta: 'Targeta', moment: 'Moment de la crònica' };

// Qui és al camp: es toca per posar i treure. `prev` marca qui entra i qui surt
export function Alineacio({ value, onChange, roster, fieldN, prev }) {
  const { goalkeeper, onPitch } = value;
  const full = onPitch.length >= fieldN;
  const [entra, setEntra] = useState(null); // amb el camp ple: primer qui entra, després qui surt
  const toggle = (n) => {
    if (entra && onPitch.includes(n)) { onChange({ goalkeeper, onPitch: onPitch.map(x => (x === n ? entra : x)) }); return setEntra(null); }
    if (onPitch.includes(n)) return onChange({ goalkeeper, onPitch: onPitch.filter(x => x !== n) });
    if (full) return setEntra(entra === n ? null : n);
    onChange({ goalkeeper, onPitch: [...onPitch, n] });
  };
  const setGk = (n) => onChange({ goalkeeper: n, onPitch: onPitch.filter(x => x !== n) });
  const inn = prev ? onPitch.filter(n => !prev.onPitch.includes(n)) : [], out = prev ? prev.onPitch.filter(n => !onPitch.includes(n)) : [];
  const sn = (n) => roster.find(p => p.name === n)?.shirtName || n;
  return (
    <div className="space-y-3">
      <Field label="Porter">
        <select value={goalkeeper} onChange={e => setGk(e.target.value)} className={inputCls}>
          <option value="">Tria'l…</option>
          {roster.map(p => <option key={p.name} value={p.name}>{p.shirtName}</option>)}
        </select>
      </Field>
      <div>
        <p className="text-sm text-sorra mb-1.5">Al camp <span className={onPitch.length === fieldN ? 'text-gold' : 'text-garnet-clar font-semibold'}>{onPitch.length} de {fieldN}</span>{full && <span className={entra ? 'text-blau' : 'text-pols'}> · {entra ? `entra ${sn(entra)}: toca qui surt` : 'per canviar-ne un, toca el que entra'}</span>}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-1.5">
          {roster.filter(p => p.name !== goalkeeper).map(p => (
            <Tile key={p.name} compact name={p.shirtName} num={p.number} onClick={() => toggle(p.name)}
              state={onPitch.includes(p.name) ? 'sel' : entra === p.name ? 'from' : 'dim'}/>
          ))}
        </div>
      </div>
      {(inn.length > 0 || out.length > 0) && (
        <p className="text-[15px] text-sorra">
          {inn.length > 0 && <>Entra <b className="text-gold">{inn.map(sn).join(', ')}</b></>}{inn.length > 0 && out.length > 0 && ' · '}
          {out.length > 0 && <>surt <b className="text-garnet-clar">{out.map(sn).join(', ')}</b></>}
        </p>
      )}
    </div>
  );
}

const Who = ({ label, value, onChange, players, sn, optional }) => (
  <div>
    <p className="text-sm text-sorra mb-1.5">{label}{optional && <span className="text-pols"> · opcional</span>}</p>
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-1.5">
      {players.map(n => <Tile key={n} compact name={sn(n)} state={value === n ? 'sel' : null} onClick={() => onChange(value === n && optional ? null : n)}/>)}
    </div>
  </div>
);

export default function Editor({ item, match, roster, fieldN, format, now, onSave, onDelete, onClose }) {
  const { kind, ref, player } = item;
  const sn = (n) => roster.find(p => p.name === n)?.shirtName || n;
  const [d, setD] = useState(() => ({
    ...ref, time: normTime(ref.time) || '00:00', player: player || ref.player || ref.gk || '',
    r: ref.post ? 'pal' : ref.onTarget ? 'porta' : 'fora', goalkeeper: ref.goalkeeper || '', onPitch: (ref.onPitch || []).filter(p => p !== ref.goalkeeper),
  }));
  const set = (p) => setD(x => ({ ...x, ...p }));
  const [all, setAll] = useState(false);
  const [more, setMore] = useState(!!(ref.shotPos || ref.goalPos));

  const subs = match.subs || [];
  const auto = kind === 'gol' || kind === 'golC' ? lineupAt(subs, d.time) : null;
  const lineup = d._manual || !auto ? d : auto;
  const prev = useMemo(() => {
    if (kind !== 'canvi') return null;
    const b = subs.filter(s => s !== ref && !s._isBreak && toSec(s.time) < toSec(d.time));
    return b.length ? lineupAt(b, d.time) : null;
  }, [d.time]);
  // De qui es pot triar: els que hi eren; la resta, a un toc
  const on = kind === 'gol' || kind === 'golC' ? lineup : lineupAt(subs, d.time);
  const here = on ? [...on.onPitch, on.goalkeeper].filter(Boolean) : [];
  const names = roster.filter(p => p.status !== 'baixa' || p.name === d.player).map(p => p.name);
  const pick = here.length && !all ? [...new Set([...here, ...[d.player, d.scorer, d.assist].filter(Boolean)])] : names;

  const favor = kind === 'gol';
  const ok = kind === 'gol' ? !!d.scorer : kind === 'canvi' || kind === 'inici' ? d.goalkeeper && d.onPitch.length > 0 && d.onPitch.length <= fieldN
    : kind === 'moment' ? !!d.text?.trim() : ['golC', 'final'].includes(kind) ? true : !!d.player;

  const save = () => {
    if (!ok) return;
    onSave((m) => {
      const swap = (list, x) => [...list.filter(i => i !== ref), x].sort(bySec);
      if (kind === 'gol' || kind === 'golC') {
        const { r, player: _p, ...g } = d;
        return { ...m, goals: m.goals.map(x => x === ref ? { ...g, _located: true, goalkeeper: lineup.goalkeeper, onPitch: lineup.onPitch } : x).sort(bySec) };
      }
      if (kind === 'canvi' || kind === 'inici') return { ...m, subs: swap(m.subs, { ...ref, time: d.time, goalkeeper: d.goalkeeper, onPitch: d.onPitch, _isBreak: false }) };
      if (kind === 'final') return { ...m, subs: swap(m.subs, { ...ref, time: d.time }) };
      if (kind === 'targeta') return { ...m, cards: swap(m.cards, { ...ref, time: d.time, player: d.player, color: d.color }) };
      if (kind === 'moment') return { ...m, moments: swap(m.moments, { ...ref, time: d.time, text: d.text.trim(), type: d.type, players: d.players || [] }) };
      if (kind === 'parada') {
        const s = { ...(m.savesManual || {}) };
        if (d.player !== ref.gk) { s[ref.gk] = Math.max(0, (s[ref.gk] || 0) - 1); if (!s[ref.gk]) delete s[ref.gk]; s[d.player] = (s[d.player] || 0) + 1; }
        return { ...m, savesManual: s, _saveLog: swap(m._saveLog, { time: d.time, gk: d.player }) };
      }
      const key = MAP[kind];
      const { player: _p, r, goalkeeper: _g, onPitch: _o, onTarget: _t, post: _q, ...ev } = d;
      if (kind === 'xut') { ev.onTarget = d.r === 'porta'; if (d.r === 'pal') ev.post = true; }
      return addEvent(dropEvent(m, key, player, ref), key, d.player, ev);
    }, `${TITLE[kind]} del ${d.time}`);
  };

  return (
    <form className="space-y-5" onSubmit={e => { e.preventDefault(); save(); }}
      onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}>
      <h2 className="font-display font-bold text-3xl leading-none">{TITLE[kind]}</h2>
      <TimeField value={d.time} onChange={t => set({ time: t })} now={now}/>

      {favor && <Who label="Qui l'ha marcat" value={d.scorer} players={pick} sn={sn} onChange={n => set({ scorer: n, assist: d.assist === n ? null : d.assist })}/>}
      {favor && <Who label="Assistència" optional value={d.assist} players={pick.filter(n => n !== d.scorer)} sn={sn} onChange={n => set({ assist: n })}/>}
      {['xut', 'pas', 'regat', 'defensa', 'targeta', 'parada'].includes(kind) &&
        <Who label={kind === 'parada' ? 'Porter' : 'Qui'} value={d.player} players={pick} sn={sn} onChange={n => set({ player: n })}/>}
      {here.length > 0 && !['canvi', 'inici', 'final', 'golC', 'moment'].includes(kind) &&
        <button type="button" onClick={() => setAll(a => !a)} className="min-h-[44px] text-[15px] text-sorra hover:text-crema underline underline-offset-4">{all ? 'Només els que hi eren' : 'No hi és? Ensenya\'ls tots'}</button>}
      {kind === 'xut' && <Chips options={SHOT} value={d.r} onChange={r => set({ r })}/>}
      {kind === 'defensa' && <Chips options={DEFENSE_TYPES.map(t => ({ id: t.key, label: t.label }))} value={d.type} onChange={type => set({ type })}/>}
      {kind === 'targeta' && <Chips options={[{ id: 'yellow', label: 'Groga' }, { id: 'red', label: 'Vermella' }]} value={d.color} onChange={color => set({ color })}/>}

      {(kind === 'gol' || kind === 'golC') && (auto && !d._manual
        ? <p className="text-[15px] text-sorra leading-relaxed">Hi eren {[...auto.onPitch, auto.goalkeeper].map(sn).join(', ')} <span className="text-pols">(canvi del {auto.time})</span>.{' '}
            <button type="button" className="underline underline-offset-4 hover:text-crema" onClick={() => set({ _manual: true, ...auto, time: d.time })}>No és això</button></p>
        : <div className="space-y-3">
            <Alineacio value={{ goalkeeper: d.goalkeeper, onPitch: d.onPitch }} onChange={v => set({ ...v, _manual: true })} roster={roster} fieldN={fieldN}/>
            {auto && !sameSet(auto.onPitch, d.onPitch) && <Btn tone="bare" className="px-0" onClick={() => set({ _manual: false })}>Torna a la del canvi del {auto.time}</Btn>}
          </div>)}
      {(kind === 'canvi' || kind === 'inici') && <Alineacio value={d} onChange={set} roster={roster.filter(p => p.status !== 'baixa')} fieldN={fieldN} prev={prev}/>}

      {(kind === 'gol' || kind === 'golC') && <Field label="Com ha anat" hint="surt a la crònica">
        <textarea rows={3} value={d.notes || ''} onChange={e => set({ notes: e.target.value })} className={`${inputCls} py-2.5`}/></Field>}
      {kind === 'moment' && <>
        <Field label="Què ha passat"><textarea rows={4} autoFocus value={d.text} onChange={e => set({ text: e.target.value })} className={`${inputCls} py-2.5`}/></Field>
        <Chips options={MOMENTS} value={d.type || 'bona'} onChange={type => set({ type })}/>
        <PlayersToggle value={d.players || []} onChange={players => set({ players })} roster={roster} suggest={playersInText(d.text, roster)}/>
      </>}
      {favor && <div>
        <button type="button" onClick={() => setMore(x => !x)} aria-expanded={more} className="min-h-[44px] w-full flex items-center justify-between text-[15px] font-semibold text-sorra hover:text-crema border-t border-ratlla">
          On va ser: camp i porteria<ChevronDown className={`w-5 h-5 transition-transform ${more ? 'rotate-180' : ''}`}/></button>
        {more && <div className="space-y-5 pt-3">
          <PitchClickable format={format} points={d.pts || { assist: null, conduct: null, shot: null }} onChange={pts => {
            const xy = (p) => (p ? { x: p.x, y: p.y } : null);
            set({ pts, shotPos: xy(pts.shot), assistPos: xy(pts.assist), conductPos: xy(pts.conduct), zone: pts.shot?.zone || pts.conduct?.zone || '' });
          }}/>
          <GoalClickable format={format} value={d.goalPos} onChange={goalPos => set({ goalPos })}/>
        </div>}
      </div>}

      <div className="flex gap-2 sticky bottom-0 bg-ink-900 py-3 -mb-3 border-t border-ratlla">
        <Btn tone="gold" type="submit" className="flex-1" disabled={!ok}>Desar</Btn>
        <Btn tone="quiet" onClick={onClose}>Deixar-ho</Btn>
        <Btn tone="bad" aria-label="Esborrar" title="Esborrar" className="px-3" onClick={onDelete}><Trash2 className="w-5 h-5"/></Btn>
      </div>
    </form>
  );
}

// Jugadors d'un moment: els que surten al text ja venen marcats
export function PlayersToggle({ value, onChange, roster, suggest = [] }) {
  const [all, setAll] = useState(false);
  const base = [...new Set([...value, ...suggest])];
  const list = all ? [...base, ...roster.filter(p => p.status !== 'baixa').map(p => p.name).filter(n => !base.includes(n))] : base;
  const sn = (n) => roster.find(p => p.name === n)?.shirtName || n;
  return (
    <div className="flex flex-wrap gap-1.5 items-center">
      {list.map(n => (
        <button key={n} type="button" aria-pressed={value.includes(n)} onClick={() => onChange(value.includes(n) ? value.filter(x => x !== n) : [...value, n])}
          className={`min-h-[44px] px-3 rounded-lg font-display font-bold uppercase text-lg leading-none ${value.includes(n) ? 'bg-gold text-ink-950' : 'bg-ink-800 text-sorra hover:text-crema'}`}>{sn(n)}</button>
      ))}
      <button type="button" onClick={() => setAll(a => !a)} className="min-h-[44px] px-3 text-[15px] text-sorra hover:text-crema">{all ? 'Menys' : base.length ? 'Algú més' : 'Marcar jugadors'}</button>
    </div>
  );
}

export const removeItem = ({ kind, ref, player }) => (m) => {
  const drop = (l) => (l || []).filter(x => x !== ref);
  if (kind === 'gol' || kind === 'golC') return { ...m, goals: drop(m.goals) };
  if (['canvi', 'inici', 'final'].includes(kind)) return { ...m, subs: drop(m.subs) };
  if (kind === 'targeta') return { ...m, cards: drop(m.cards) };
  if (kind === 'moment') return { ...m, moments: drop(m.moments) };
  if (kind === 'parada') {
    const s = { ...(m.savesManual || {}) }, n = (s[ref.gk] || 0) - 1;
    if (n > 0) s[ref.gk] = n; else delete s[ref.gk];
    return { ...m, savesManual: s, _saveLog: drop(m._saveLog) };
  }
  return dropEvent(m, MAP[kind], player, ref);
};
