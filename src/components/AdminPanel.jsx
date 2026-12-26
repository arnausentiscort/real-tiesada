// ── Admin ─────────────────────────────────────────────────────────
// Llista de partits → un partit obert, amb tres cares: apuntar, dades i pujar.
// Treballa sobre la temporada activa: plantilla, calendari, format i fitxers.
import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, Redo2, Undo2, X } from 'lucide-react';
import { useSeason } from '../SeasonContext.jsx';
import { buildMatchCode, completeness, faltaText, extraChecks, finalize, makeId, matchToForm, reviewMatch, scoreOf, emptyGoal } from './admin/model.js';
import { CanviatFora, PROVA, publish } from './admin/repo.js';
import { draftKey, dropDraft, readDraft, usePartit } from './admin/usePartit.js';
import { Btn, IconBtn } from './admin/kit.jsx';
import { ytIdOf } from './admin/rellotge.js';
import Partits from './admin/Partits.jsx';
import Apuntar from './admin/Apuntar.jsx';
import Fitxa from './admin/Fitxa.jsx';
import Pujar from './admin/Pujar.jsx';

// La web triga un parell de minuts a tenir el que s'acaba de pujar: tornar a obrir
// el partit abans de recarregar ha de partir de l'última versió, no de la vella
const published = new Map();
const MESOS = ['Gen', 'Feb', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Des'];
const hora = (at) => new Date(at).toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit' });

export default function AdminPanel({ onClose }) {
  const { db, format, season } = useSeason();
  const [open, setOpen] = useState(null);   // { base, initial, isNew, note }

  const pendingCal = (db.calendar || []).filter(c => !(db.matches || []).some(m => m.jornada === c.jornada) && ![...published.values()].some(m => m.jornada === c.jornada));
  const ideal = Math.round((format.totalMinutes * format.fieldPlayers) / ((db.roster || []).filter(p => p.status !== 'baixa').length || 1));

  // Un partit del calendari, amb tot el que ja se'n sap. Els golejadors nostres d'apuntamelo
  // no són de fiar: es posa el minut i el nom queda a la nota
  const fromCalendar = (c) => (m) => {
    const d = new Date(c.date), jn = Number(c.jornada.match(/\d+/)?.[0]);
    const next = { ...m, jornada: c.jornada, opponent: c.opponent, date: `${String(d.getDate()).padStart(2, '0')} ${MESOS[d.getMonth()]} ${d.getFullYear()}` };
    const nos = db.rivals?.equips?.find(e => e.nosaltres)?.slug;
    const p = nos && db.rivals.partits.find(x => x.jornada === jn && (x.a === nos || x.b === nos) && x.ga != null);
    if (!p || (m.goals || []).length) return next;
    const nostres = p.a === nos;
    return { ...next, result: nostres ? `${p.ga} - ${p.gb}` : `${p.gb} - ${p.ga}`,
      goals: (p.gols || []).map(g => ({ ...emptyGoal(g.equip === nos ? 'favor' : 'contra', `${String(g.min).padStart(2, '0')}:00`), _located: false, notes: g.equip === nos ? `A apuntamelo: ${g.nom}.` : `${g.nom}.` })) };
  };
  const openMatch = (m) => {
    const base = published.get(m.id) || matchToForm(m), d = readDraft(m.id);
    setOpen({ base, initial: d?.v ? d.match : null, old: d && !d.v ? d : null, draftAt: d?.v ? d.at : null });
  };
  const openNew = () => {
    const base = { jornada: '', opponent: '', date: '', result: '', youtubeUrl: '', videoOffset: 0, idealMinutesPerPlayer: ideal, goals: [], subs: [], cards: [], moments: [],
      savesManual: {}, shots: {}, keyPasses: {}, dribbles: {}, defense: {}, guestPlayers: [] };
    const d = readDraft('nou');
    setOpen({ base, isNew: true, initial: d ? d.match : pendingCal[0] ? fromCalendar(pendingCal[0])(base) : null, draftAt: d?.at });
  };

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  return (
    <div className="font-admin fixed inset-0 z-[300] bg-ink-900 text-crema flex flex-col" role="dialog" aria-label="Admin">
      {open ? <Partit key={open.base._id || 'nou'} {...open} {...{ db, format, season, pendingCal, fromCalendar }} onList={() => setOpen(null)}
          onReload={(form) => { published.set(form._id, form); setOpen(null); setTimeout(() => setOpen({ base: form }), 0); }}/>
        : <>
          <header className="h-14 shrink-0 flex items-center gap-3 px-4 lg:px-8 border-b border-ratlla">
            <img src={`${import.meta.env.BASE_URL}escut.svg`} alt="" className="h-8"/>
            <h1 className="font-display font-bold text-2xl leading-none flex-1">Admin</h1>
            {PROVA && <span className="text-[15px] text-gold">Mode de prova</span>}
            <IconBtn label="Tancar l'admin" onClick={onClose}><X className="w-5 h-5"/></IconBtn>
          </header>
          <div className="flex-1 overflow-y-auto"><Partits {...{ db, season, published, pendingCal }} onOpen={openMatch} onNew={openNew}/></div>
        </>}
    </div>
  );
}

const TABS = [['apuntar', 'Apuntar'], ['dades', 'Dades'], ['pujar', 'Pujar']];

function Partit({ base, initial, old, draftAt, isNew, db, format, season, pendingCal, fromCalendar, onList, onReload }) {
  const P = usePartit(base, initial);
  const { match } = P;
  const [tab, setTab] = useState(isNew ? 'dades' : 'apuntar');
  const [note, setNote] = useState(draftAt ? 'recuperat' : old ? 'antic' : null);
  const [target, setTarget] = useState(null);
  const [push, setPush] = useState({ kind: 'res' });

  const roster = useMemo(() => [...(db.roster || []),
    ...(match.guestPlayers || []).filter(n => !(db.roster || []).some(p => p.name === n)).map(name => ({ name, shirtName: name.toUpperCase(), position: 'Convidat', number: null }))], [db, match.guestPlayers]);
  // Titulars per començar: els de l'últim partit amb canvis, si encara hi són
  const suggested = useMemo(() => {
    const jn = (m) => Number((m.jornada || '').match(/\d+/)?.[0]) || 99;
    const last = [...(db.matches || [])].reverse().find(m => m.id !== base._id && (isNew || jn(m) < jn(base)) && (m.events?.substitutions || []).some(s => s.onPitch?.length));
    const s = last?.events.substitutions.find(x => x.onPitch?.length);
    const ok = (n) => roster.some(p => p.name === n && p.status !== 'baixa');
    return s ? { goalkeeper: ok(s.goalkeeper) ? s.goalkeeper : '', onPitch: s.onPitch.filter(n => ok(n) && n !== s.goalkeeper).slice(0, format.fieldPlayers) } : null;
  }, [db, base._id]);

  const id = isNew ? makeId(season.id, match, (db.matches || []).length + 1) : base._id;
  const final = useMemo(() => finalize(match), [match]);
  const code = useMemo(() => buildMatchCode(final, id), [final, id]);
  const checks = useMemo(() => [...reviewMatch(final, format.fieldPlayers), ...extraChecks(final, format),
    ...(!(final.opponent || '').trim() ? [{ level: 'error', text: 'Falta el nom del rival' }] : []), ...(!/\d/.test(final.jornada || '') ? [{ level: 'error', text: 'Falta el número de jornada' }] : []),
    ...(isNew && (db.matches || []).some(m => m.jornada === final.jornada) ? [{ level: 'error', text: `La ${final.jornada} ja hi és` }] : [])], [final]);
  const nErr = checks.filter(c => c.level === 'error').length, nWarn = checks.filter(c => c.level === 'warn').length;
  const falten = completeness(match, season.id).falten;
  const sc = scoreOf(match);

  const doPush = async (force) => {
    setPush({ kind: 'pujant' });
    try {
      await publish({ seasonId: season.id, id, match: final, code, base, isNew, force });
      published.set(id, { ...final, _id: id, _isEdit: true });
      dropDraft(base._id);
      setPush({ kind: 'fet' });
    } catch (e) { setPush(e instanceof CanviatFora ? { kind: 'canviat', form: e.form } : { kind: 'error', msg: e.message }); }
  };
  const fet = push.kind === 'fet';

  useEffect(() => {
    const h = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.target.closest?.('input, textarea') || fet) return;
      const k = e.key.toLowerCase();
      if (k === 'z') { e.preventDefault(); e.shiftKey ? P.redo() : P.undo(); }
      if (k === 'y') { e.preventDefault(); P.redo(); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [P.undo, P.redo, fet]);

  return <>
    <header className="h-14 shrink-0 flex items-center gap-1 lg:gap-3 pl-1 pr-2 lg:px-5 border-b border-ratlla relative z-30 bg-ink-900">
      <IconBtn label="Tornar als partits" onClick={onList}><ChevronLeft className="w-6 h-6"/></IconBtn>
      <span className={`font-display font-extrabold text-3xl leading-none tabular-nums ${sc.has && (sc.gf !== sc.rf || sc.ga !== sc.ra) ? 'text-garnet-clar' : ''}`} title="Gols apuntats">{sc.gf}–{sc.ga}</span>
      <span className="hidden md:block font-semibold truncate max-w-[28ch] ml-1">{match.opponent || 'Partit nou'} <span className="text-pols font-normal">{(match.jornada || '').replace('Jornada ', 'J')}</span></span>
      <nav className="flex mx-auto lg:mx-4 h-full" aria-label="Parts del partit">
        {TABS.map(([k, l]) => <button key={k} type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => { setTab(k); if (!fet) setPush({ kind: 'res' }); }} disabled={fet}
          className={`px-2.5 sm:px-4 h-full text-[15px] sm:text-[16px] font-semibold border-b-2 flex items-center gap-1.5 transition-colors ${tab === k ? 'border-gold text-crema' : 'border-transparent text-pols hover:text-crema'}`}>{l}
          {k === 'pujar' && P.dirty && !fet && <span className={`min-w-[20px] h-5 px-1 rounded-full text-[13px] font-bold tabular-nums inline-flex items-center justify-center ${nErr ? 'bg-garnet text-white' : 'bg-gold text-ink-950'}`}>{nErr || nWarn || '✓'}</span>}</button>)}
      </nav>
      <span className="hidden lg:block flex-1 text-[15px] text-pols truncate text-right" title={falten.map(f => f.falta).join(', ')}>
        {fet ? '' : P.savedAt === 'error' ? <span className="text-garnet-clar">L'esborrany no es pot desar: puja-ho aviat</span> : P.dirty && P.savedAt ? `Desat aquí a les ${hora(P.savedAt)}, sense pujar` : falten.length ? falten.length === 1 ? `${faltaText(falten).verb} ${faltaText(falten).llista}` : `Falten ${falten.length} coses` : 'Al dia'}</span>
      <IconBtn label={P.canUndo ? `Desfer: ${P.nextUndo}` : 'Desfer'} disabled={!P.canUndo || fet} onClick={P.undo}><Undo2 className="w-5 h-5"/></IconBtn>
      <IconBtn label="Refer" className="hidden sm:inline-flex" disabled={!P.canRedo || fet} onClick={P.redo}><Redo2 className="w-5 h-5"/></IconBtn>
    </header>
    {note && !fet && <div className="shrink-0 bg-ink-800 px-4 lg:px-8 py-1.5 flex flex-wrap items-center gap-x-4 text-[15px]">
      <span className="flex-1 min-w-[200px]">{note === 'recuperat' ? `Has recuperat el que tenies a mitges, del ${new Date(draftAt).toLocaleDateString('ca-ES', { day: 'numeric', month: 'long' })} a les ${hora(draftAt)}.` : `Hi ha un esborrany antic d'aquest partit, del ${new Date(old.at).toLocaleDateString('ca-ES')}.`}</span>
      {note === 'recuperat' ? <Btn tone="bare" className="px-2" onClick={() => { P.edit(base, 'Descartar l\'esborrany'); setNote(null); }}>Descartar-ho</Btn> : <Btn tone="bare" className="px-2" onClick={() => { P.edit(old.match, 'Recuperar l\'esborrany'); setNote(null); }}>Recuperar-lo</Btn>}
      <Btn tone="bare" className="px-2" onClick={() => setNote(null)}>{note === 'recuperat' ? 'D\'acord' : 'No'}</Btn>
    </div>}
    <main key={tab} className={`flex-1 min-h-0 overflow-y-auto ${tab === 'apuntar' ? 'lg:overflow-hidden flex flex-col lg:block' : ''}`}>
      {tab === 'apuntar' && <Apuntar P={P} roster={roster} fieldN={format.fieldPlayers} format={format} suggested={suggested} target={target} onTargetDone={() => setTarget(null)} onFi={() => setTab('pujar')}/>}
      {tab === 'dades' && <Fitxa P={P} roster={roster} base={db.roster || []} isNew={isNew} pendingCal={pendingCal} fromCalendar={fromCalendar} format={format}/>}
      {tab === 'pujar' && <Pujar base={base} match={final} isNew={isNew} dirty={P.dirty} checks={checks} code={code} id={id} seasonId={season.id} state={push} onPush={doPush} onList={onList}
        onGo={t => { setTarget(t); setTab('apuntar'); }} onUseRemote={() => { dropDraft(base._id); onReload({ ...push.form, _id: id }); }}/>}
    </main>
    <div aria-live="polite" className="fixed bottom-5 inset-x-0 z-50 flex justify-center pointer-events-none px-4">
      {P.toast && <span className="pointer-events-auto bg-crema text-ink-950 rounded-lg pl-4 pr-1 min-h-[44px] flex items-center gap-2 font-semibold text-[15px] shadow-lg shadow-black/50">{P.toast.text}
        {P.toast.redo ? <button type="button" onClick={P.redo} className="min-h-[44px] px-3 underline underline-offset-4">Refer</button> : <span className="w-3"/>}</span>}
    </div>
  </>;
}
