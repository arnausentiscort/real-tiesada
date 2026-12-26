import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ListVideo, RotateCcw, SkipBack, SkipForward, Square } from 'lucide-react';
import { parseTime } from '../../utils.js';
import { buildFeed } from '../../jugades/feed.js';
import { useRellotge } from '../admin/rellotge.js';
import { CARD, Cara, dorsal } from './peces.jsx';
import { Linia, min, net, guio } from './Cronica.jsx';

// El minut apuntat no és sempre el del gol: mirat en 13 gols, cau entre aquell moment i uns 14 s després
const ABANS = 6, DESPRES = 16;
const ESTONA = 5000;   // després de tocar la pantalla, la llista no es mou sola

const nomDe = (i, db) => i.kind === 'goal_favor' ? `${guio(i.score)} ${dorsal(db, i.scorer)}` : i.kind === 'goal_contra' ? `${guio(i.score)} Gol d’ells` : i.titol || i.text;
const Fila = memo(function Fila({ i, db, jump, viva, n }) {
  return <div data-n={n} aria-current={viva || undefined} className="rounded-xl transition-shadow" style={{ scrollMarginTop: 'calc(56.25vw + 130px)', scrollMarginBottom: 90, boxShadow: viva ? '0 0 0 2px #E5C07B' : 'none' }}><Linia i={i} db={db} jump={jump}/></div>;
});
const Boto = ({ on, nom, act, children, ...r }) => <button onClick={on} aria-label={nom} aria-pressed={act} {...r} className={`w-11 h-11 shrink-0 flex items-center justify-center rounded-lg text-xs font-black disabled:opacity-25 ${act ? 'bg-[#E5C07B] text-black' : 'text-gray-200'}`}>{children}</button>;

export default function Jugades({ match, items, db, visible, salt }) {
  const yt = match.youtubeId || null, off = match.videoOffset || 0;
  const caixa = useRef(null), llista = useRef(null), dalt = useRef(null), tocat = useRef(0), pendent = useRef(null), arribat = useRef(false);
  const R = useRellotge(yt, `partit:${match.id}:pos`, caixa);
  const [filtre, setFiltre] = useState('tot'), [sel, setSel] = useState(null), [seguits, setSeguits] = useState(false), [altre, setAltre] = useState(0);

  const tros = useCallback((i, v) => ({ ...i, v, ini: Math.max(0, v - ABANS), fi: v + DESPRES }), []);
  const jugadors = useMemo(() => {
    const noms = new Set([...db.roster.map(p => p.name), ...items.flatMap(i => (i.kind === 'goal_favor' ? [i.scorer, i.assist] : []))].filter(Boolean));
    return [...noms].map(nom => ({ nom, l: buildFeed({ matches: [match] }, nom).sort((a, b) => a.t - b.t).map(j => tros({ kind: 'jugada', time: j.time, titol: j.title, text: net(j.description) }, j.t)) })).filter(x => x.l.length).sort((a, b) => b.l.length - a.l.length);
  }, [match, items, db, tros]);
  const files = useMemo(() => {
    const propi = jugadors.find(j => j.nom === filtre);
    if (propi) return propi.l;
    const vol = { gols: ['goal_favor', 'goal_contra'], nostres: ['goal_favor'], seus: ['goal_contra'] }[filtre];
    return items.filter(i => !vol || vol.includes(i.kind)).map(i => tros(i, parseTime(i.time) + off));
  }, [filtre, items, jugadors, off, tros]);
  const saltables = useMemo(() => files.filter(i => i.kind !== 'pause'), [files]);

  const va = useCallback((t) => {
    if (!R.ready) { pendent.current = t; return; }
    R.seekTo(t); R.play();
  }, [R.ready, R.seekTo, R.play]);
  useEffect(() => { if (R.ready && pendent.current != null) { const t = pendent.current; pendent.current = null; va(t); } }, [R.ready, va]);
  const mira = useCallback((i) => { setAltre(0); setSel(i); arribat.current = false; R.setRate(1); va(i.ini); }, [va, R.setRate]);
  const toca = useCallback((i) => { tocat.current = Date.now(); mira(i); }, [mira]);

  useEffect(() => { if (!visible) { R.pause(); setSeguits(false); } }, [visible]);
  // Des de les estadístiques: un minut concret, sense filtre
  useEffect(() => {
    if (!salt) return;
    setFiltre('tot'); setSeguits(false); mira(tros({ kind: 'salt', time: salt.time, titol: salt.time }, parseTime(salt.time) + off));
    setTimeout(() => dalt.current?.scrollIntoView({ block: 'start' }), 60);
  }, [salt]);

  // Fins que el vídeo no hi arriba de debò, la jugada demanada és la que compta
  const dins = sel && (!arribat.current || (R.vt >= sel.ini - 1 && R.vt <= sel.fi));
  const mateixa = sel ? saltables.findIndex(i => i.v === sel.v && i.kind === sel.kind) : -1;
  const corrent = saltables.reduce((a, i, k) => (i.v <= R.vt + 1 ? k : a), -1);
  const viva = dins ? mateixa : R.vt > off + 1 ? corrent : -1;
  const ara = dins ? sel : saltables[viva];
  const ant = viva > 0 ? saltables[viva - 1] : null, seg = saltables[(viva < 0 && dins ? corrent : viva) + 1];

  useEffect(() => {
    if (!sel) return;
    if (R.vt > sel.ini + 0.2 && R.vt < sel.fi) { arribat.current = true; return; }
    if (!arribat.current) return;
    if (!seguits) return;
    if (R.vt > sel.fi + 3 || R.vt < sel.ini) { setSeguits(false); return; }
    const s = saltables[mateixa + 1];
    if (!s) { R.pause(); setSeguits(false); return; }
    // Si la següent ja ha començat, es deixa córrer: res de tornar enrere per veure el mateix
    if (s.ini <= R.vt) setSel(s); else mira(s);
  }, [R.vt, sel, seguits]);

  useEffect(() => {
    if (viva < 0 || !R.playing || Date.now() - tocat.current < ESTONA) return;
    llista.current?.querySelector(`[data-n="${files.indexOf(saltables[viva])}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [viva]);

  const tria = f => { setFiltre(f); setSeguits(false); };
  const totsSeguits = () => { if (seguits) { setSeguits(false); R.pause(); return; } setSeguits(true); mira(saltables[0]); };
  const hiHa = k => items.some(i => i.kind === k);
  const XIPS = [['tot', 'Tot'], ...(hiHa('goal_favor') || hiHa('goal_contra') ? [['gols', 'Gols']] : []), ...(hiHa('goal_favor') ? [['nostres', 'Nostres']] : []), ...(hiHa('goal_contra') ? [['seus', 'Seus']] : [])];
  const xip = act => `h-11 shrink-0 rounded-xl text-xs font-bold border ${act ? 'text-[#E5C07B] bg-[#E5C07B]/10 border-[#E5C07B]/40' : 'text-gray-300 border-white/10'}`;
  const alts = match.altVideos || [];
  const jump = yt ? toca : null;

  return (
    <div style={visible ? undefined : { display: 'none' }} onTouchMove={() => { tocat.current = Date.now(); }} onWheel={() => { tocat.current = Date.now(); }}>
      <div ref={dalt} style={{ scrollMarginTop: 'calc(56px + env(safe-area-inset-top, 0px))' }}/>
      {yt && <div className="sticky z-30 -mx-3 bg-[#121212] border-b border-white/10 [@media(max-height:500px)]:static" style={{ top: 'calc(56px + env(safe-area-inset-top, 0px))' }}>
        <div className="relative aspect-video bg-black">
          <div ref={caixa} className="absolute inset-0 [&>*]:w-full [&>*]:h-full"/>
          {altre > 0 && <iframe title={alts[altre - 1].label} src={`https://www.youtube.com/embed/${alts[altre - 1].youtubeId}?rel=0&playsinline=1`} className="absolute inset-0 w-full h-full" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen/>}
        </div>
        <div className="flex items-center px-1 h-12">
          <Boto on={() => ant && toca(ant)} disabled={!ant} nom="Jugada anterior"><SkipBack className="w-5 h-5"/></Boto>
          <span className="flex-1 min-w-0 px-1.5 text-xs leading-tight text-gray-300 line-clamp-2">{ara ? <><span className="font-mono text-gray-500">{min(ara.time)}</span> <b className="text-white">{nomDe(ara, db)}</b></> : 'Toca una jugada per veure-la'}</span>
          <Boto on={() => ara && toca(ara)} disabled={!ara} nom="Repetir la jugada"><RotateCcw className="w-5 h-5"/></Boto>
          <Boto on={() => R.setRate(R.rate === 1 ? 0.5 : 1)} act={R.rate !== 1} nom="Càmera lenta">½×</Boto>
          <Boto on={() => seg && toca(seg)} disabled={!seg} nom="Jugada següent"><SkipForward className="w-5 h-5"/></Boto>
        </div>
      </div>}
      {alts.length > 0 && <div className="flex gap-1.5 mt-3">{['El nostre vídeo', ...alts.map(a => a.label)].map((l, k) => <button key={l} onClick={() => { setAltre(k); setSeguits(false); R.pause(); }} aria-pressed={altre === k} className={`${xip(altre === k)} px-3`}>{l}</button>)}</div>}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-3 px-3 py-3">
        {XIPS.map(([k, l]) => <button key={k} onClick={() => tria(k)} aria-pressed={filtre === k} className={`${xip(filtre === k)} px-3.5`}>{l}</button>)}
        {jugadors.map(j => <button key={j.nom} onClick={() => tria(j.nom)} aria-pressed={filtre === j.nom} className={`${xip(filtre === j.nom)} pl-1.5 pr-3 flex items-center gap-1.5`}><Cara p={db.roster.find(p => p.name === j.nom) || { name: j.nom }} size={30}/>{dorsal(db, j.nom)}<span className="text-gray-500">{j.l.length}</span></button>)}
      </div>
      {yt && saltables.length > 1 && <button onClick={totsSeguits} className="w-full h-11 mb-3 rounded-xl flex items-center justify-center gap-2 text-sm font-bold bg-[#E5C07B] text-black">{seguits ? <><Square className="w-4 h-4" fill="currentColor"/> Aturar</> : <><ListVideo className="w-5 h-5"/> {filtre === 'tot' ? `Veure les ${saltables.length} jugades seguides` : ['gols', 'nostres', 'seus'].includes(filtre) ? `Veure els ${saltables.length} gols seguits` : `Veure les ${saltables.length} de ${dorsal(db, filtre)} seguides`}</>}</button>}
      <div ref={llista} className={`${CARD} p-2 space-y-1`}>{files.map((i, n) => <Fila key={n + i.kind + i.time} n={n} i={i} db={db} jump={jump} viva={viva >= 0 && saltables[viva] === i}/>)}
        {!files.length && <p className="py-8 text-center text-sm text-gray-500">D’aquest partit no hi ha jugades apuntades.</p>}</div>
    </div>
  );
}
