// Les dades del partit que no depenen del minut, i la crònica enganxada de cop
import React, { useMemo, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { bySec, parseChronicle, scoreOf } from './model.js';
import { ytIdOf } from './rellotge.js';
import { Btn, Field, IconBtn, inputCls } from './kit.jsx';

const Bloc = ({ title, hint, children }) => (
  <section className="grid lg:grid-cols-[240px_1fr] gap-x-10 gap-y-4 py-7 border-t border-ratlla first:border-0">
    <div><h2 className="font-display font-bold text-2xl leading-none">{title}</h2>{hint && <p className="text-[15px] text-pols mt-2 leading-snug max-w-prose">{hint}</p>}</div>
    <div className="space-y-4 min-w-0">{children}</div>
  </section>
);

export default function Fitxa({ P, roster, base, isNew, pendingCal, fromCalendar, format }) {
  const { match, edit } = P;
  const set = (k, label) => (e) => { const v = e.target.value; edit(m => ({ ...m, [k]: v }), label, k); };
  const { gf, ga, rf, ra, has } = scoreOf(match);
  const [guest, setGuest] = useState('');
  const saves = match.savesManual || {};
  const setSaves = (n, v) => edit(m => { const s = { ...(m.savesManual || {}) }; if (v == null) delete s[n]; else s[n] = Math.max(0, v); return { ...m, savesManual: s }; }, 'Aturades', `s${n}`);
  const keepers = base.filter(p => p.position === 'Porter' && p.status !== 'baixa').map(p => p.name).concat(Object.keys(saves)).concat((match.subs || []).map(s => s.goalkeeper).filter(Boolean));
  const gks = [...new Set(keepers)];
  const addGuest = () => {
    const n = guest.trim().replace(/\s+/g, ' ');
    if (n && !roster.some(p => p.name === n)) edit(m => ({ ...m, guestPlayers: [...(m.guestPlayers || []), n] }), `Convidat: ${n}`);
    setGuest('');
  };
  const used = (n) => JSON.stringify([match.subs, match.goals, match.moments, match.cards]).includes(`"${n}"`) || ['shots', 'keyPasses', 'dribbles', 'defense'].some(k => match[k]?.[n]) || n in saves;

  const [text, setText] = useState(''), [shift, setShift] = useState('');
  const rows = useMemo(() => parseChronicle(text, roster, parseInt(shift, 10) || 0), [text, shift, roster]);
  const yt = match.youtubeUrl || '';

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-4 lg:py-6">
      {isNew && pendingCal.length > 0 && <Bloc title="Quin partit és" hint="Del calendari: s'omplen sols el rival i la data, i el resultat si ja és a apuntamelo.">
        <div className="flex flex-wrap gap-2">{pendingCal.slice(0, 5).map(c => <Btn key={c.jornada} tone={match.jornada === c.jornada ? 'gold' : 'quiet'} onClick={() => edit(fromCalendar(c), c.jornada)}>{c.jornada.replace('Jornada ', 'J')} {c.opponent}</Btn>)}</div>
      </Bloc>}
      <Bloc title="El partit">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Jornada"><input value={match.jornada} onChange={set('jornada', 'Jornada')} placeholder="Jornada 5" className={inputCls}/></Field>
          <Field label="Data"><input value={match.date} onChange={set('date', 'Data')} placeholder="24 Mar 2026" className={inputCls}/></Field>
          <Field label="Rival"><input value={match.opponent} onChange={set('opponent', 'Rival')} className={inputCls}/></Field>
          <Field label="Resultat" hint="nosaltres primer"><input value={match.result} onChange={set('result', 'Resultat')} placeholder={gf + ga ? `${gf} - ${ga}` : '3 - 2'} className={inputCls}/></Field>
        </div>
        {has && (gf !== rf || ga !== ra) && <p className="text-[15px] text-garnet-clar">Hi ha apuntats {gf} gols a favor i {ga} en contra: no quadra amb el resultat.</p>}
        {gf + ga > 0 && (!has || gf !== rf || ga !== ra) && <Btn onClick={() => edit(m => ({ ...m, result: `${gf} - ${ga}` }), 'Resultat')}>Posar {gf}–{ga}, el que hi ha apuntat</Btn>}
        <Field label="Vídeo de YouTube"><input value={yt} onChange={set('youtubeUrl', 'Vídeo')} placeholder="Enganxa l'enllaç" inputMode="url" className={inputCls}/></Field>
        {yt && !ytIdOf(yt) && <p className="text-[15px] text-garnet-clar">Aquest enllaç no sembla de YouTube.</p>}
        <Field label="Minuts ideals per jugador"><input type="number" step="0.5" min="1" max={format.totalMinutes} value={match.idealMinutesPerPlayer ?? ''} onChange={e => { const v = parseFloat(e.target.value) || null; edit(m => ({ ...m, idealMinutesPerPlayer: v }), 'Minuts ideals', 'ideal'); }} className={`${inputCls} max-w-[140px]`}/></Field>
      </Bloc>
      <Bloc title="Aturades" hint="Si les apuntes una a una mirant el vídeo, ja se sumen soles.">
        <ul className="divide-y divide-ratlla">{gks.map(n => (
          <li key={n} className="flex items-center gap-2 min-h-[56px]">
            <span className="flex-1 font-semibold text-[17px]">{n}</span>
            <IconBtn label={`Una aturada menys de ${n}`} disabled={!(saves[n] > 0)} onClick={() => setSaves(n, saves[n] - 1)}><Minus className="w-5 h-5"/></IconBtn>
            <input inputMode="numeric" value={saves[n] ?? ''} placeholder="–" aria-label={`Aturades de ${n}`} onChange={e => { const v = parseInt(e.target.value, 10); setSaves(n, Number.isNaN(v) ? null : v); }} className="w-12 h-11 bg-transparent text-center font-display font-bold text-3xl tabular-nums outline-none focus:text-gold"/>
            <IconBtn label={`Una aturada més de ${n}`} onClick={() => setSaves(n, (saves[n] || 0) + 1)}><Plus className="w-5 h-5"/></IconBtn>
          </li>))}</ul>
        <select value="" aria-label="Afegir un altre porter" onChange={e => e.target.value && setSaves(e.target.value, 0)} className={inputCls}>
          <option value="">Algú altre ha fet de porter…</option>{roster.filter(p => !gks.includes(p.name)).map(p => <option key={p.name} value={p.name}>{p.name}</option>)}</select>
      </Bloc>
      <Bloc title="Convidats" hint="Gent que no és de la plantilla i ha jugat aquest partit.">
        {(match.guestPlayers || []).length > 0 && <ul className="flex flex-wrap gap-2">{match.guestPlayers.map(n => (
          <li key={n} className="flex items-center bg-ink-800 rounded-lg pl-4 font-semibold">{n}
            <IconBtn label={used(n) ? `${n} té coses apuntades: no es pot treure` : `Treure ${n}`} disabled={used(n)} onClick={() => edit(m => ({ ...m, guestPlayers: m.guestPlayers.filter(x => x !== n) }), `Treure ${n}`)}><X className="w-4 h-4"/></IconBtn></li>))}</ul>}
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); addGuest(); }}><input value={guest} onChange={e => setGuest(e.target.value)} placeholder="Nom i cognom" aria-label="Nom del convidat" className={inputCls}/><Btn type="submit" disabled={!guest.trim()}>Afegir</Btn></form>
      </Bloc>
      <Bloc title="Enganxar la crònica" hint="Si la tens escrita al mòbil, enganxa-la sencera: una línia per moment, amb el minut al davant. Els jugadors es marquen sols pel nom.">
        <textarea rows={5} value={text} onChange={e => setText(e.target.value)} aria-label="Crònica" placeholder={'05:20 Recupera Chengzhi i xuta fora\n07:00 Bona parada de Ribes'} className={`${inputCls} py-2.5`}/>
        {rows.length > 0 && <>
          <Field label="Segons a sumar a cada hora" hint="si són d'un altre rellotge; en negatiu, resta"><input value={shift} onChange={e => setShift(e.target.value.replace(/[^\d-]/g, ''))} placeholder="0" className={`${inputCls} max-w-[140px]`}/></Field>
          <ul className="max-h-72 overflow-y-auto divide-y divide-ratlla">{rows.map((r, i) => <li key={i} className="py-2.5 flex gap-3 text-[15px]"><span className="font-display font-bold text-lg tabular-nums text-gold w-12">{r.time}</span><span className="flex-1">{r.text}{r.players.length > 0 && <span className="block text-sm text-pols">{r.players.join(', ')}</span>}</span></li>)}</ul>
          <Btn tone="gold" onClick={() => { edit(m => ({ ...m, moments: [...(m.moments || []), ...rows].sort(bySec) }), `${rows.length} moments a la crònica`); P.say(`${rows.length} moments a la crònica`); setText(''); }}>Afegir {rows.length} {rows.length === 1 ? 'moment' : 'moments'}</Btn>
        </>}
      </Bloc>
    </div>
  );
}
