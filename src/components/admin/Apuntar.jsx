// ── Apuntar el partit ─────────────────────────────────────────────
// Una sola gramàtica, amb el dit o amb el teclat: qui (i de qui) i què.
//   jugador → acció            3 Q       xut a porta del 3
//   jugador → jugador → acció  3 5 G     gol del 3 a passi del 5
//   del camp → banqueta        tocar i tocar: canvi fet
// També al revés, com abans: X 3 Q. El minut es queda al primer toc.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Pause, Play, Rewind, FastForward, SkipForward, TriangleAlert } from 'lucide-react';
import { DEFENSE_TYPES, DEFENSE_GUIDE, DEFENSE_WITH_PRESS, defenseType } from '../../defensa.js';
import { lineupAt, normTime, toSec } from './matchTime.js';
import { addEvent, bySec, emptyGoal, fmt, pendingGoals, playersInText, scoreOf } from './model.js';
import { ytIdOf, useRellotge } from './rellotge.js';
import { draftKey } from './usePartit.js';
import { Btn, IconBtn, Kbd, Tile, TimeField, inputCls, Chips } from './kit.jsx';
import Registre, { buildItems } from './Registre.jsx';
import Editor, { Alineacio, MOMENTS, PlayersToggle, removeItem } from './Editor.jsx';
import Pauses from './Pauses.jsx';

const typing = (e) => !!e.target.closest?.('input, textarea, select');
const A_PROP = 5;  // la crònica s'enganxa a l'última cosa si el vídeo encara hi és a prop
const JUNTS = 6;   // dos canvis en menys d'això són el mateix

// Botons sempre al mateix lloc: la mà se'ls aprèn. `key2` és la tecla quan ja hi ha un jugador triat
const GRUPS = [
  { nom: 'Pilota', accions: [
    { id: 'gol', label: 'Gol', k: 'g', tone: 'text-gold' }, { id: 'golC', label: 'En contra', title: 'Gol en contra', k: 'e', tone: 'text-garnet-clar' },
    { id: 'xut', opt: 'porta', label: 'A porta', k: 'q' }, { id: 'xut', opt: 'fora', label: 'Fora', k: 'w' }, { id: 'xut', opt: 'pal', label: 'Al pal', key2: 'e' },
    { id: 'pas', label: 'Passa clau', k: 'p' }, { id: 'regat', label: 'Regat', k: 'r' }, { id: 'parada', label: 'Aturada', k: 'a' }] },
  { nom: 'Defensa', accions: DEFENSE_TYPES.map((t, i) => ({ id: 'defensa', opt: t.key, label: t.short === 'Salv. gol' ? 'Salva gol' : t.short, k: `d${i + 1}`, title: t.hint, tone: t.fora ? 'text-garnet-clar' : '' })) },
  { nom: 'Partit', accions: [
    { id: 'canvi', label: 'Canvi', k: 'c' }, { id: 'porter', label: 'A porteria', k: 'k' }, { id: 'targeta', label: 'Targeta', k: 't' },
    { id: 'moment', label: 'Crònica', k: 'm' }] },
];
const LLETRES = { g: ['gol'], x: ['xut'], q: ['xut', 'porta'], w: ['xut', 'fora'], p: ['pas'], r: ['regat'], d: ['defensa'], e: ['golC'], a: ['parada'],
  c: ['canvi'], k: ['porter'], t: ['targeta'], m: ['moment'], f: ['final'] };

export default function Apuntar({ P, roster, fieldN, format, suggested, target, onTargetDone, onFi }) {
  const { match, edit } = P;
  const ytId = ytIdOf(match.youtubeUrl), offset = match.videoOffset || 0;
  const wrap = useRef(null);
  const R = useRellotge(ytId, `${draftKey(match._id)}:pos`, wrap);
  const now = fmt(Math.max(0, Math.floor(R.vt - offset)));
  const minut = () => fmt(Math.max(0, Math.floor(R.time() - offset)));
  const sn = useCallback((n) => roster.find(p => p.name === n)?.shirtName || n || '?', [roster]);
  const num = (n) => roster.find(p => p.name === n)?.number;

  // a: el que s'està apuntant { t, was, kind, opt, p, from, step } · last: l'última cosa desada · open: la que s'edita
  const [a, setA] = useState(null);
  const [last, setLast] = useState(null);
  const [open, setOpen] = useState(null);
  const [guide, setGuide] = useState(false);

  const subs = match.subs || [];
  const hasLineup = subs.some(s => !s._isBreak && s.onPitch.length);
  const t = a?.t || now;
  const lu = lineupAt(subs, t);
  const available = roster.filter(p => p.status !== 'baixa');
  const field = lu ? lu.onPitch : [], gk = lu?.goalkeeper;
  const bench = available.map(p => p.name).filter(n => !field.includes(n) && n !== gk);
  const onIt = (n) => n === gk || field.includes(n);
  const items = useMemo(() => buildItems(match, sn), [match, sn]);
  const pend = useMemo(() => pendingGoals(match), [match]);
  const near = (type) => pend.filter(g => g.type === type).sort((x, y) => Math.abs(toSec(x.time) - toSec(t)) - Math.abs(toSec(y.time) - toSec(t))).slice(0, 4);

  // ── Començar, acabar ──
  const begin = (patch) => {
    document.activeElement?.blur?.();
    const was = R.playing;
    if (ytId) R.pause();
    setLast(null); setOpen(null);
    const next = { t: minut(), was, ...patch };
    setA(next);
    return next;
  };
  const end = (cur = a) => { document.activeElement?.blur?.(); setA(null); if (cur?.was && ytId) R.play(); };
  const done = (cur, fn, text, extra = {}) => { edit(fn, text); setLast({ text, t: cur.t, ...extra }); end(cur); };

  // ── Desar ──
  const commit = (cur) => {
    const { kind, opt, p, from, t } = cur, here = lineupAt(subs, t);
    if (kind === 'gol' || kind === 'golC') {
      const type = kind === 'gol' ? 'favor' : 'contra';
      const g = { ...emptyGoal(type, t), scorer: p || '', assist: from || null, goalkeeper: here?.goalkeeper || '', onPitch: here?.onPitch || [] };
      return done(cur, m => ({ ...m, goals: [...(m.goals || []), g].sort(bySec) }), kind === 'gol' ? `Gol: ${sn(p)}${from ? `, de ${sn(from)}` : ''}` : 'Gol en contra', { goal: t, type });
    }
    if (kind === 'xut') return done(cur, m => {
      const n = addEvent(m, 'shots', p, opt === 'pal' ? { time: t, onTarget: false, post: true } : { time: t, onTarget: opt === 'porta' });
      return from ? addEvent(n, 'keyPasses', from, { time: t }) : n;
    }, `Xut ${opt === 'pal' ? 'al pal' : opt === 'porta' ? 'a porta' : 'fora'}: ${sn(p)}${from ? `, de ${sn(from)}` : ''}`, { players: [p, from], plus: from ? null : { label: 'Passi de…', key: 'keyPasses', not: p } });
    if (kind === 'pas') return done(cur, m => addEvent(m, 'keyPasses', p, { time: t }), `Passa clau: ${sn(p)}`, { players: [p] });
    if (kind === 'regat') return done(cur, m => addEvent(m, 'dribbles', p, { time: t }), `Regat: ${sn(p)}`, { players: [p] });
    if (kind === 'defensa') {
      const press = DEFENSE_WITH_PRESS.includes(opt);
      return done(cur, m => {
        const n = addEvent(m, 'defense', p, { time: t, type: opt });
        return press && from ? addEvent(n, 'defense', from, { time: t, type: 'presio' }) : n;
      }, `${defenseType(opt).label}: ${sn(p)}${press && from ? `, pressiona ${sn(from)}` : ''}`, { players: [p, press && from], plus: press && !from ? { label: 'Pressió de…', key: 'defense', ev: { type: 'presio' }, not: p } : null });
    }
    if (kind === 'parada') return done(cur, m => ({ ...m, savesManual: { ...(m.savesManual || {}), [p]: ((m.savesManual || {})[p] || 0) + 1 }, _saveLog: [...(m._saveLog || []), { time: t, gk: p }] }),
      `Aturada: ${sn(p)}`, { players: [p] });
    if (kind === 'targeta') return done(cur, m => ({ ...m, cards: [...(m.cards || []), { time: t, color: opt, player: p }].sort(bySec) }), `${opt === 'red' ? 'Vermella' : 'Groga'}: ${sn(p)}`, { players: [p] });
    if (kind === 'final') return done({ ...cur, was: false }, m => ({ ...m, subs: [...(m.subs || []).filter(s => !s._isBreak), { time: t, goalkeeper: '', onPitch: [], _isBreak: true }].sort(bySec) }), `Final al ${t}`);
  };

  // Canvi: qui surt i qui entra. Si és qüestió de segons de l'anterior, és el mateix canvi
  const putLineup = (cur, next, text, extra) => {
    const live = subs.filter(s => !s._isBreak).sort(bySec), s0 = [...live].reverse().find(s => toSec(s.time) <= toSec(cur.t));
    const same = s0 && (normTime(s0.time) === cur.t || (s0 !== live[0] && toSec(cur.t) - toSec(s0.time) <= JUNTS));
    done(cur, m => ({ ...m, subs: same ? m.subs.map(s => (s === s0 ? { ...s, ...next } : s)) : [...(m.subs || []), { time: cur.t, ...next, _isBreak: false }].sort(bySec) }), text, extra);
  };
  const swap = (cur, x, y) => {
    const [out, inn] = onIt(x) ? [x, y] : [y, x];
    // Els canvis de després ja estaven apuntats sense saber-ho: s'ofereix de passar-l'hi també
    const after = [];
    for (const s of subs.filter(s => toSec(s.time) > toSec(cur.t)).sort(bySec)) {
      if (s._isBreak || s.onPitch.includes(inn) || s.goalkeeper === inn || !(s.onPitch.includes(out) || s.goalkeeper === out)) break;
      after.push(s);
    }
    const rep = (s) => ({ goalkeeper: s.goalkeeper === out ? inn : s.goalkeeper, onPitch: s.onPitch.map(n => (n === out ? inn : n)) });
    putLineup(cur, rep({ goalkeeper: gk, onPitch: field }), `Surt ${sn(out)}, entra ${sn(inn)}`, { players: [], after: after.length ? { n: after.length, fn: m => ({ ...m, subs: m.subs.map(s => (after.includes(s) ? { ...s, ...rep(s) } : s)) }) } : null });
  };
  const toGoal = (cur, p) => putLineup(cur, { goalkeeper: p, onPitch: field.includes(p) ? field.map(n => (n === p ? gk : n)).filter(Boolean) : field }, `${sn(p)} a porteria`);

  // ── Triar jugador / triar acció ──
  const resolve = (cur) => {
    const { kind, opt, p, from } = cur;
    if (kind === 'gol' && from === undefined) return setA({ ...cur, step: 'assist' });
    if (kind === 'xut' && !opt) return setA({ ...cur, step: 'xut' });
    if (kind === 'defensa' && !opt) return setA({ ...cur, step: 'defensa' });
    if (kind === 'targeta' && !opt) return setA({ ...cur, step: 'targeta' });
    if (kind === 'canvi') return setA({ ...cur, step: 'canvi' });
    if (kind === 'porter') return p === gk ? end(cur) : toGoal(cur, p);
    if (kind === 'moment') return setA({ ...cur, step: 'moment', players: [p, from].filter(Boolean) });
    commit(cur);
  };
  const onPlayer = (n) => {
    if (!a) return begin({ p: n });
    if (a.step === 'assist') return n !== a.p && commit({ ...a, from: n });
    if (a.step === 'plus') return done(a, m => addEvent(m, a.plus.key, n, { time: a.t, ...a.plus.ev }), `${a.plus.key === 'defense' ? 'Pressió' : 'Passa clau'}: ${sn(n)}`, { players: [n] });
    if (['moment', 'targeta', 'final'].includes(a.step)) return;
    if (a.kind === 'canvi') return !a.p ? setA({ ...a, p: n, step: 'canvi' }) : n === a.p ? setA({ ...a, p: null }) : lu && onIt(n) !== onIt(a.p) ? swap(a, a.p, n) : setA({ ...a, p: n });
    if (a.kind && !a.p) return resolve({ ...a, p: n });
    if (n === a.p) return a.kind ? setA({ ...a, p: null, step: null }) : end();
    if (lu && onIt(n) !== onIt(a.p) && !a.kind) return swap(a, a.p, n);
    setA({ ...a, from: a.from === n ? undefined : n });
  };
  const act = (kind, opt, fromLast) => {
    if (kind === 'moment' && !a && last && !last.gone && (fromLast || Math.abs(toSec(minut()) - toSec(last.t)) <= A_PROP)) return begin({ t: last.t, kind, step: 'moment', players: (last.players || []).filter(Boolean), goal: last.goal, type: last.type });
    const cur = a ? { ...a, kind, opt, step: null } : begin({ kind, opt });
    if (kind === 'golC') return near('contra').length ? setA({ ...cur, p: null, step: 'situar' }) : commit({ ...cur, p: null, from: null });
    if (kind === 'final') return toSec(cur.t) < format.totalMinutes * 45 || subs.some(s => s._isBreak) ? setA({ ...cur, step: 'final' }) : commit(cur);
    if (kind === 'moment') return setA({ ...cur, step: 'moment', players: [cur.p, cur.from].filter(Boolean) });
    if (kind === 'parada' && !cur.p && gk) return commit({ ...cur, p: gk });
    if (cur.p) return resolve(cur);
    if (kind === 'gol' && near('favor').length) return setA({ ...cur, step: 'situar' });
    setA(cur);
  };
  const locate = (g) => done(a, m => ({ ...m, goals: m.goals.map(x => (x === g ? { ...x, time: a.t, _located: true, _manual: false } : x)).sort(bySec) }),
    `Situat: ${g.type === 'favor' ? `gol de ${sn(g.scorer)}` : `gol en contra${g.notes ? `, ${g.notes}` : ''}`}`, { goal: a.t, type: g.type });
  const nextPending = () => {
    const g = pend.find(x => toSec(x.time) + offset > R.time() + 20) || pend[0];
    if (!g) return;
    R.seekTo(Math.max(0, toSec(g.time) + offset - 60)); R.play();
    P.say(`Busca el gol del minut ${parseInt(g.time, 10)}: ${g.type === 'favor' ? sn(g.scorer) : g.notes || 'en contra'}`);
  };
  const startEdit = (it) => {
    if (ytId) R.pause();
    setA(null); setLast(null); setOpen(it);
    R.seekTo((toSec(it.ref.time) ?? 0) + offset - 3);
  };
  // La revisió envia aquí el que cal arreglar
  useEffect(() => {
    if (!target) return;
    const it = items.find(i => normTime(i.ref.time) === target);
    if (it) startEdit(it); else R.seekTo(toSec(target) + offset);
    onTargetDone();
  }, [target]);

  // ── Teclat ──
  const keyOf = (n) => { if (a?.kind === 'canvi' && a.p && onIt(a.p)) { const i = bench.indexOf(n); return i === -1 ? null : i < 9 ? i + 1 : null; } if (n === gk) return 0; const i = field.indexOf(n); return i === -1 ? null : i + 1; };
  const byKey = (d) => [...field, gk, ...bench].find(n => n && String(keyOf(n)) === d);
  useEffect(() => {
    const h = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || open) return;
      if (e.key === 'Escape' && a) { e.preventDefault(); return end(); }
      if (typing(e)) return;
      const k = e.key.toLowerCase(), go = (fn) => { e.preventDefault(); fn(); };
      if (k === 'arrowleft' || k === 'arrowright') {
        const d = k === 'arrowleft' ? -1 : 1;
        return go(() => a ? setA({ ...a, t: fmt(Math.max(0, toSec(a.t) + d)) }) : R.seek(d * (e.shiftKey ? 15 : 5)));
      }
      if (!hasLineup && !a) { if (k === ' ') go(R.toggle); return; }
      if (a?.step === 'moment') return;
      if (k === 'enter' && a) return go(() => a.step === 'assist' ? commit({ ...a, from: null }) : a.step === 'situar' ? locate(near(a.kind === 'gol' ? 'favor' : 'contra')[0]) : a.step === 'final' ? commit(a) : null);
      if (a?.step === 'defensa' && /^[1-7]$/.test(k)) return go(() => commit({ ...a, opt: DEFENSE_TYPES[k - 1].key }));
      if (a?.step === 'targeta' && /^[12]$/.test(k)) return go(() => commit({ ...a, opt: k === '1' ? 'yellow' : 'red' }));
      if (a?.step === 'situar' && a.kind === 'golC') {
        const l = near('contra');
        if (k === 'e') return go(() => locate(l[0]));
        if (/^[1-4]$/.test(k)) return l[k - 1] && go(() => locate(l[k - 1]));
        if (k === 'n') return go(() => commit({ ...a, p: null, from: null }));
      }
      if (a?.step === 'situar' && k === 'g') return go(() => locate(near('favor')[0]));
      if (/^\d$/.test(k)) { const n = byKey(k); return n && go(() => onPlayer(n)); }
      if (a?.p && k === 'e' && (!a.kind || a.kind === 'xut')) return go(() => act('xut', 'pal'));
      if (!a && k === ' ') return go(R.toggle);
      if (!a && k === 'n') return go(nextPending);
      if (!a && k === 's' && ytId) return go(() => R.setRate(R.rate >= 2 ? 1 : R.rate + 0.5));
      if (!a && k === 'z') return go(() => { P.undo(); setLast(null); });
      if (!a && k === 'v' && last?.plus) return go(plus);
      if (LLETRES[k] && !e.repeat) go(() => act(...LLETRES[k]));
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });
  // Al mòbil, el que es toca queda sempre sota el vídeo
  const costat = useRef(null), banc = useRef(null);
  useEffect(() => { if (window.innerWidth < 1024) costat.current?.closest('main')?.scrollTo({ top: 0 }); }, [!a, open]);
  const plus = () => begin({ t: last.t, step: 'plus', plus: last.plus });

  // ── Què toca fer ara ──
  const guia = !a ? null
    : a.step === 'assist' ? `Gol de ${sn(a.p)}. Qui li passa?`
    : a.step === 'plus' ? a.plus.label
    : a.step === 'xut' ? `Xut de ${sn(a.p)}${a.from ? `, passi de ${sn(a.from)}` : ''}. Com acaba?`
    : a.step === 'defensa' ? `${sn(a.p)}. Què ha fet?`
    : a.step === 'targeta' ? `Targeta per a ${sn(a.p)}`
    : a.step === 'situar' ? (a.kind === 'gol' ? 'És un d\'aquests, o és nou i de qui?' : 'És un d\'aquests?')
    : a.step === 'final' ? (subs.some(s => s._isBreak) ? `Ja hi ha un final. El poses al ${a.t}?` : `Només va pel ${a.t}. Segur que s'ha acabat?`)
    : a.step === 'moment' ? (a.goal ? 'Com ha anat el gol?' : 'Què ha passat?')
    : a.kind === 'canvi' ? (a.p ? (onIt(a.p) ? `Surt ${sn(a.p)}. Qui entra?` : `Entra ${sn(a.p)}. Qui surt?`) : 'Qui surt?')
    : a.kind ? 'Qui ha estat?'
    : a.from ? `${sn(a.p)}, amb ${sn(a.from)}. Què fan?` : `${sn(a.p)}. Què fa?`;

  const tile = (n, compact) => {
    const st = a?.p === n ? (a.kind === 'canvi' ? (onIt(n) ? 'out' : 'sel') : 'sel') : a?.from === n ? 'from' : n === gk ? 'gk' : compact && !(a?.p) ? 'dim' : null;
    return <Tile key={n} name={sn(n)} num={num(n)} k={lu ? keyOf(n) : null} state={st} compact={compact} onClick={() => onPlayer(n)}/>;
  };
  const cand = a?.step === 'situar' ? near(a.kind === 'gol' ? 'favor' : 'contra') : [];
  const sc = scoreOf(match);

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(420px,480px)] lg:h-full lg:min-h-0">
      {/* Vídeo, rellotge i registre */}
      <div className="lg:min-h-0 lg:overflow-y-auto contents lg:block">
        <div className="sticky top-0 z-20 bg-ink-900 lg:static order-1">
          {ytId && <div ref={wrap} className="w-full aspect-video max-h-[58vh] bg-black [&>*]:w-full [&>*]:h-full"/>}
          <div className="px-3 lg:px-5 flex items-center gap-1 h-14 border-b border-ratlla lg:border-0">
            <IconBtn label="5 segons enrere" onClick={() => R.seek(-5)}><Rewind className="w-5 h-5"/></IconBtn>
            <button type="button" onClick={R.toggle} aria-label={R.playing ? 'Pausa' : ytId ? 'Reproduir' : 'Engegar el cronòmetre'} className="w-12 h-11 rounded-lg bg-gold text-ink-950 flex items-center justify-center hover:bg-[#f0d298]">
              {R.playing ? <Pause className="w-5 h-5 fill-current"/> : <Play className="w-5 h-5 fill-current"/>}</button>
            <IconBtn label="5 segons endavant" onClick={() => R.seek(5)}><FastForward className="w-5 h-5"/></IconBtn>
            {ytId ? <span className="font-display font-bold text-4xl leading-none tabular-nums ml-2 w-[86px]">{now}</span>
              : <span className="ml-1"><TimeField value={now} onChange={v => R.seekTo(toSec(v) + offset)}/></span>}
            {ytId && <button type="button" onClick={() => R.setRate(R.rate >= 2 ? 1 : R.rate + 0.5)} aria-label={`Velocitat ${R.rate}`} className="min-w-[44px] h-11 px-2 rounded-lg text-[15px] font-semibold text-sorra hover:bg-ink-800 tabular-nums">{String(R.rate).replace('.', ',')}×</button>}
            <span className="flex-1"/>
            {pend.length > 0 && hasLineup && <button type="button" onClick={nextPending} className="min-h-[44px] px-3 rounded-lg text-[15px] font-semibold text-gold hover:bg-ink-800 flex items-center gap-2"><SkipForward className="w-4 h-4"/><span className="hidden sm:inline">{pend.length} gols per situar</span><span className="sm:hidden">{pend.length}</span><Kbd>N</Kbd></button>}
            {ytId && <Btn tone="bare" className="px-3 hidden md:inline-flex" title="Prem-ho quan la pilota es posa en joc. El que ja tens apuntat no es mou"
              onClick={() => { const s = Math.floor(R.time()); edit(m => ({ ...m, videoOffset: s }), `Inici del partit al ${fmt(s)} del vídeo`); P.say(`El partit comença al ${fmt(s)} del vídeo`); }}>Comença ara</Btn>}
          </div>
          <Franja match={match} dur={R.dur} vt={R.vt} offset={offset} onSeek={R.seekTo} onEdit={g => startEdit(items.find(i => i.ref === g))} sn={sn}/>
        </div>
        <div className="px-3 lg:px-5 pb-10 order-3">
          <Registre items={items} current={open?.ref} onSeek={it => R.seekTo((toSec(it.ref.time) ?? 0) + offset - (it.pending ? 60 : 3))} onEdit={startEdit}
            onDelete={it => { edit(removeItem(it), 'Esborrar'); if (open?.ref === it.ref) setOpen(null); setLast({ text: `Esborrat: ${it.text}`, t: it.t, gone: true }); }}/>
          <details className="mt-6 border-t border-ratlla">
            <summary className="min-h-[48px] flex items-center cursor-pointer text-[15px] font-semibold text-sorra hover:text-crema">Pauses del vídeo{(match.pauses || []).length ? ` (${match.pauses.length})` : ''}</summary>
            <p className="text-[15px] text-pols mb-3 max-w-prose">Trossos que no són partit: repeticions o el descans. No compten als minuts dels jugadors.</p>
            <Pauses match={match} setMatch={fn => edit(fn, 'Pauses')} now={now} mt={Math.max(0, Math.floor(R.vt - offset))}/>
          </details>
        </div>
      </div>

      {/* Qui i què */}
      <aside ref={costat} className="order-2 lg:min-h-0 lg:overflow-y-auto lg:border-l border-ratlla px-3 lg:px-5 py-3 lg:py-4 bg-ink-900">
        {open ? <Editor key={`${open.kind}${open.ref.time}`} item={open} match={match} roster={roster} fieldN={fieldN} format={format} now={now}
            onSave={(fn, text) => { edit(fn, text); setOpen(null); setLast({ text: `Desat: ${text}`, t: open.t, gone: true }); }}
            onDelete={() => { edit(removeItem(open), 'Esborrar'); setLast({ text: `Esborrat: ${open.text}`, t: open.t, gone: true }); setOpen(null); }} onClose={() => setOpen(null)}/>
          : !hasLineup ? <Titulars roster={available} fieldN={fieldN} suggested={suggested} onSave={(l, time) => { edit(m => ({ ...m, subs: [...(m.subs || []), { time, ...l, _isBreak: false }].sort(bySec) }), 'Alineació inicial'); setLast({ text: 'Titulars desats', t: time, gone: true }); }}/>
          : <div className="space-y-2 lg:space-y-4">
            {/* La línia que ho diu tot: què passa ara o què s'acaba de desar */}
            <div className="min-h-[44px] lg:min-h-[52px] flex items-center gap-2" aria-live="polite">
              {a ? <>
                <span className="font-display font-bold text-2xl tabular-nums text-gold leading-none">{a.t}</span>
                <span className="flex-1 text-lg font-semibold leading-tight">{guia}</span>
                <Btn tone="bare" className="px-3" onClick={() => end()}>Deixar-ho</Btn>
              </> : last ? <>
                <span className="font-display font-semibold text-xl tabular-nums text-pols leading-none">{last.t}</span>
                <span className="flex-1 text-[16px] font-semibold leading-tight text-gold line-clamp-2">{last.text}</span>
                <Btn tone="bare" className="px-2.5" k="Z" onClick={() => { P.undo(); setLast(null); }}>Desfer</Btn>
              </> : <span className="text-[16px] text-sorra leading-snug">Toca qui ha estat i després què ha fet. Per un canvi, qui surt i qui entra.</span>}
            </div>
            {!a && !last && lu && lu.onPitch.length !== fieldN && <p className="flex items-center gap-2 text-[15px] text-garnet-clar"><TriangleAlert className="w-4 h-4"/>Al camp n'hi ha {lu.onPitch.length}, i n'haurien de ser {fieldN}</p>}

            {a?.step === 'moment' ? <Moment a={a} roster={roster} onSave={(text, type, players) => a.goal
                ? done(a, m => ({ ...m, goals: m.goals.map(g => (g.time === a.goal && g.type === a.type ? { ...g, notes: text } : g)) }), 'Nota del gol')
                : done(a, m => ({ ...m, moments: [...(m.moments || []), { time: a.t, type, text, players }].sort(bySec) }), 'A la crònica')}/>
            : <>
              {cand.length > 0 && <div className="space-y-1.5">
                {cand.map((g, i) => <button key={i} type="button" onClick={() => locate(g)} className={`w-full min-h-[48px] px-3 rounded-lg flex items-center gap-3 text-left ${i ? 'bg-ink-800 hover:bg-ink-700' : 'bg-gold text-ink-950'}`}>
                  <span className="font-display font-bold text-2xl tabular-nums w-9">{parseInt(g.time, 10)}'</span>
                  <span className="flex-1 font-semibold truncate">{g.type === 'favor' ? `${sn(g.scorer)}${g.assist ? `, de ${sn(g.assist)}` : ''}` : g.notes || 'En contra'}</span>
                  <Kbd>{!i ? (a.kind === 'gol' ? 'G' : 'E') : a.kind === 'golC' ? i + 1 : ''}</Kbd></button>)}
                {a.kind === 'golC' && <Btn className="w-full" k="N" onClick={() => commit({ ...a, p: null, from: null })}>Cap d'aquests: és nou</Btn>}
              </div>}
              {a?.step === 'assist' && <Btn className="w-full" k="↵" onClick={() => commit({ ...a, from: null })}>Sense assistència</Btn>}
              {a?.step === 'final' && <Btn tone="gold" className="w-full" k="↵" onClick={() => commit(a)}>Sí, final al {a.t}</Btn>}
              {a?.step === 'targeta' && <div className="flex gap-2"><Btn className="flex-1" k="1" onClick={() => commit({ ...a, opt: 'yellow' })}>Groga</Btn><Btn tone="bad" className="flex-1" k="2" onClick={() => commit({ ...a, opt: 'red' })}>Vermella</Btn></div>}

              {lu ? <div className="space-y-1.5">
                <div className="grid grid-cols-3 lg:grid-cols-2 gap-1.5">{field.map(n => tile(n))}</div>
                <div className="flex flex-wrap gap-1.5 min-h-[46px] lg:min-h-[52px]">
                  {gk && tile(gk)}
                  {!a && last && !last.gone && <>
                    {last.plus && <Btn k="V" className="min-h-[52px]" onClick={plus}>{last.plus.label}</Btn>}
                    {last.after && <Btn className="min-h-[52px] flex-1 text-left leading-tight" onClick={() => { edit(last.after.fn, 'Passar el canvi als següents'); setLast({ ...last, text: `${last.text}, també als ${last.after.n} següents`, after: null }); }}>També als {last.after.n} canvis següents</Btn>}
                    {(last.players?.length > 0 || last.goal) && <Btn tone="bare" className="min-h-[52px] px-3" onClick={() => act('moment', null, true)}>Explicar-ho</Btn>}
                  </>}
                </div>
                <div ref={banc} className="flex overflow-x-auto no-scrollbar -mx-3 px-3 lg:mx-0 lg:px-0 lg:grid lg:grid-cols-3 gap-1.5 lg:pt-1.5 [&>*]:shrink-0">{bench.map(n => tile(n, true))}</div>
              </div> : <div className="space-y-2">
                {!a && subs.some(s => s._isBreak && toSec(s.time) <= toSec(t)) ? <div className="flex items-center gap-3 pb-2"><p className="flex-1 text-[15px] text-sorra">El partit ja s'ha acabat.</p><Btn tone="gold" onClick={onFi}>Revisar i pujar</Btn></div>
                  : <p className="text-[15px] text-garnet-clar">En aquest minut no hi ha ningú al camp: surten tots.</p>}
                <div className="grid grid-cols-3 gap-1.5">{available.map(p => tile(p.name, true))}</div>
              </div>}

              {a?.step !== 'assist' && a?.step !== 'plus' && <div className="space-y-3">
                {GRUPS.map(g => <div key={g.nom}>
                  <p className="text-sm text-pols mb-1.5 flex justify-between"><span>{g.nom}</span>{g.nom === 'Defensa' && <button type="button" className="hover:text-crema underline underline-offset-4 -my-3 py-3" onClick={() => setGuide(x => !x)}>{guide ? 'Amagar' : 'Com es decideix?'}</button>}
                    {g.nom === 'Partit' && !a?.p && <button type="button" className="hover:text-crema font-semibold text-sorra -my-3 py-3" onClick={() => act('final')}>Final del partit <Kbd>F</Kbd></button>}</p>
                  {g.nom === 'Defensa' && guide && <ol className="text-[15px] text-sorra space-y-1.5 mb-3 list-decimal pl-5">{DEFENSE_GUIDE.map(x => <li key={x}>{x}</li>)}</ol>}
                  <div className="grid grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 gap-1.5">
                    {g.accions.map(b => {
                      const on = a?.kind === b.id && (!a.opt || a.opt === b.opt) && (b.opt ? a.step === b.id || a.opt : true);
                      const off = a?.p && b.id === 'golC';
                      return <button key={b.label} type="button" title={b.title} disabled={off} onClick={() => act(b.id, b.opt)}
                        className={`min-h-[46px] px-1.5 lg:px-2.5 rounded-lg flex items-center justify-center lg:justify-between gap-1 text-center lg:text-left text-[14px] leading-tight font-semibold transition-colors active:scale-[0.98] disabled:opacity-25 ${on ? 'bg-gold text-ink-950' : `bg-ink-850 hover:bg-ink-700 ${b.tone || 'text-crema'}`}`}>
                        {b.label}<Kbd>{(b.k || (a?.p ? b.key2 : '') || '').toUpperCase()}</Kbd></button>;
                    })}
                  </div>
                </div>)}
              </div>}
            </>}
          </div>}
      </aside>
      <span className="sr-only">{sc.gf} a {sc.ga}</span>
    </div>
  );
}

function Moment({ a, roster, onSave }) {
  const [text, setText] = useState('');
  const [type, setType] = useState('bona');
  const [touched, setTouched] = useState(null);
  const auto = useMemo(() => [...new Set([...(a.players || []), ...playersInText(text, roster)])], [text]);
  const players = touched ? [...new Set([...auto.filter(n => !touched.off.includes(n)), ...touched.on])] : auto;
  const save = () => text.trim() && onSave(text.trim(), type, players);
  return (
    <div className="space-y-3">
      <textarea autoFocus rows={4} value={text} onChange={e => setText(e.target.value)} aria-label="Què ha passat"
        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(); } }}
        placeholder="Escriu els noms i els jugadors es marquen sols" className={`${inputCls} py-2.5 leading-snug`}/>
      {!a.goal && <>
        <PlayersToggle value={players} roster={roster} suggest={auto} onChange={l => setTouched({ on: l.filter(n => !auto.includes(n)), off: auto.filter(n => !l.includes(n)) })}/>
        <Chips options={MOMENTS} value={type} onChange={setType}/>
      </>}
      <Btn tone="gold" className="w-full" k="↵" disabled={!text.trim()} onClick={save}>Desar</Btn>
    </div>
  );
}

// L'alineació inicial: ve posada la de l'últim partit, i només cal retocar-la
function Titulars({ roster, fieldN, suggested, onSave }) {
  const [l, setL] = useState(() => suggested || { goalkeeper: roster.find(p => p.position === 'Porter')?.name || '', onPitch: [] });
  const [time, setTime] = useState('00:00');
  const ok = l.goalkeeper && l.onPitch.length === fieldN;
  useEffect(() => {
    const h = (e) => { if (e.key === 'Enter' && ok && !typing(e)) { e.preventDefault(); onSave(l, time); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display font-bold text-3xl leading-none">Qui surt de titular</h2>
        {suggested && <p className="text-[15px] text-sorra mt-1.5">Hi ha posats els de l'últim partit. Canvia els que calgui.</p>}
      </div>
      <Alineacio value={l} onChange={setL} roster={roster} fieldN={fieldN}/>
      <details><summary className="min-h-[44px] flex items-center cursor-pointer text-[15px] text-sorra hover:text-crema">Comença al {time}</summary><TimeField value={time} onChange={setTime}/></details>
      <div className="sticky bottom-0 bg-ink-900 py-3 border-t border-ratlla"><Btn tone="gold" className="w-full" k="↵" disabled={!ok} onClick={() => onSave(l, time)}><ArrowLeftRight className="w-4 h-4"/>Desar titulars</Btn></div>
    </div>
  );
}

// Tot el partit en una ratlla: gols i canvis al seu minut
function Franja({ match, dur, vt, offset, onSeek, onEdit, sn }) {
  const ref = useRef(null), goals = match.goals || [], subs = match.subs || [];
  const pos = (t) => (toSec(t) ?? 0) + offset;
  const fi = Math.max(dur, 60, ...goals.map(g => pos(g.time)), ...subs.map(s => pos(s.time)));
  const x = (s) => `${Math.min(100, Math.max(0, (s / fi) * 100))}%`;
  return (
    <div ref={ref} data-noswipe onClick={e => { const r = ref.current.getBoundingClientRect(); onSeek(((e.clientX - r.left) / r.width) * fi); }} className="relative h-11 mx-3 lg:mx-5 my-1 lg:mb-3 cursor-pointer">
      <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-ink-700"/>
      <span className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-sorra/60" style={{ width: x(vt) }}/>
      {subs.map((s, i) => <span key={`s${i}`} className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-0.5 ${s._isBreak ? 'h-6 bg-crema' : 'h-3 bg-blau/70'}`} style={{ left: x(pos(s.time)) }}/>)}
      {goals.map((g, i) => <button key={`g${i}`} type="button" onClick={e => { e.stopPropagation(); onEdit(g); }} aria-label={`${g.time}, ${g.type === 'favor' ? `gol de ${sn(g.scorer)}` : 'gol en contra'}`} title={`${g.time} · ${g.type === 'favor' ? sn(g.scorer) : 'en contra'}`}
        className="absolute top-0 h-11 w-5 -translate-x-1/2 flex items-center justify-center group" style={{ left: x(pos(g.time)) }}>
        <span className={`w-3.5 h-3.5 rounded-full ring-2 ring-ink-900 transition-transform group-hover:scale-125 ${g.type === 'favor' ? 'bg-gold' : 'bg-garnet'} ${!(g.onPitch || []).length ? 'opacity-45' : ''}`}/></button>)}
      <span className="absolute top-1.5 bottom-1.5 w-0.5 -translate-x-1/2 bg-crema rounded-full pointer-events-none" style={{ left: x(vt) }}/>
    </div>
  );
}
