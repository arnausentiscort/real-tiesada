import React, { useState, useMemo } from 'react';
import DrillPlayer from './DrillPlayer.jsx';
import { Send, Trash2 } from 'lucide-react';
import { F, FieldLines, VB_H, VB_W, pct2svg } from './pitch/FieldLines.jsx';
import { H2, Pestanyes, Tornar } from './ui.jsx';
import { DRILLS } from '../drills.js';
import { loadCustomDrills, deleteCustomDrill } from '../drillStore.js';
import { goTo } from '../router.js';

const BASE = import.meta.env.BASE_URL;

const MODE_LABEL = { fs5: 'Sala 5v5', f7: 'Futbol 7', f11: 'Futbol 11' };

const SECTIONS = [
  { id: 'defensa', label: 'Defensa',           cats: ['defensa', 'pressio'] },
  { id: 'atac',    label: 'Atac',              cats: ['atac'] },
  { id: 'abp',     label: 'Jugades assajades', cats: ['abp'] },
];
const sectionOf = (d) => SECTIONS.find(sec => sec.cats.includes(d.category))?.id || 'defensa';
// Que «2-3-1» no es parteixi en dues línies
const titol = (t) => t.split(/(\d(?:-\d)+)/).map((x, i) => i % 2 ? <span key={i} className="whitespace-nowrap">{x}</span> : x);
const RATLLA = { run: '#E5C07B', pass: '#F4EDE3', press: '#EE6C56', carry: '#7BC0A0', opt: '#3DDC84', no: '#EE6C56' };

// El dibuix de la fase que més explica (la que té més fletxes), sense animar
function Dibuix({ drill }) {
  const st = drill.steps.reduce((m, x) => (x.arrows?.length || 0) > (m.arrows?.length || 0) ? x : m, drill.steps[0]);
  const v = drill.view?.y, y0 = v ? Math.max(0, F.y + (v[0] / 100) * F.h - 6) : 0, y1 = v ? Math.min(VB_H, F.y + (v[1] / 100) * F.h + 26) : VB_H, k = drill.tokenScale || 1;
  const P = (p, c, i) => { const { x, y } = pct2svg(p); return <circle key={i} cx={x} cy={y} r={15 * k} fill={c}/>; };
  return (
    <svg viewBox={`0 ${y0} ${VB_W} ${y1 - y0}`} preserveAspectRatio="xMidYMid slice" aria-hidden className="block w-full h-full">
      <rect y={y0} width={VB_W} height={VB_H} fill="#163016"/><FieldLines mode={drill.mode}/>
      {(st.arrows || []).map((a, i) => { const p = pct2svg(a.from), q = pct2svg(a.to); return <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={RATLLA[a.type] || RATLLA.run} strokeWidth="5" strokeLinecap="round" strokeDasharray={a.type === 'pass' ? '12 11' : undefined}/>; })}
      {(st.rivals || []).map((p, i) => P(p, '#C0392B', `r${i}`))}{(st.own || []).map((p, i) => P(p, '#E5C07B', `o${i}`))}{st.ball && P(st.ball, '#fff', 'b')}
    </svg>
  );
}

function DrillCard({ drill, onOpen, onDelete }) {
  return (
    <li className="relative border-t border-ratlla">
      <button type="button" onClick={() => onOpen(drill)} className="group w-full py-4 grid grid-cols-[6.5rem_minmax(0,1fr)] md:grid-cols-[9rem_minmax(0,1fr)] gap-4 text-left items-center">
        <span className="block aspect-square rounded-lg overflow-hidden"><Dibuix drill={drill}/></span>
        <span className={`min-w-0 ${drill.custom ? 'pr-11' : ''}`}><b className="block font-display text-xl md:text-3xl leading-[1.05] group-hover:text-gold transition-colors text-balance">{titol(drill.title)}</b>
          {drill.summary && <span className="block text-sorra leading-snug mt-1.5 line-clamp-3">{drill.summary}</span>}
          <span className="block text-sm text-pols mt-1.5">{[drill.featured && 'Clau', drill.custom && 'Gravada aquí', MODE_LABEL[drill.mode], `${drill.steps.length} fases`, drill.video?.youtubeId && 'amb vídeo'].filter(Boolean).join(', ')}</span></span>
      </button>
      {drill.custom && <button type="button" onClick={() => onDelete(drill)} aria-label={`Esborrar ${drill.title}`} className="absolute right-0 top-3 w-11 h-11 flex items-center justify-center text-pols hover:text-garnet-clar"><Trash2 className="w-5 h-5"/></button>}
    </li>
  );
}

export default function Entrenaments({ drillId = null }) {
  const [cat, setCat]     = useState('all');
  const [custom, setCustom] = useState(() => loadCustomDrills());
  const [copied, setCopied] = useState(false);

  const all = useMemo(
    () => [...custom.map(d => ({ ...d, custom: true })), ...DRILLS],
    [custom]
  );
  // Dins de cada secció, les destacades primer
  const bySection = SECTIONS.map(sec => ({
    ...sec,
    items: all.filter(d => sectionOf(d) === sec.id)
      .sort((a, b) => Number(!!b.featured) - Number(!!a.featured)),
  })).filter(sec => sec.items.length && (cat === 'all' || cat === sec.id));

  // La jugada oberta viu a la URL (#/tactica/<id>), així es pot enviar pel grup
  const open = drillId ? all.find(d => d.id === drillId) : null;
  const openDrill  = (drill) => goTo('/tactica/' + encodeURIComponent(drill.id));
  const closeDrill = () => goTo('/tactica');

  // Les jugades publicades tenen una pàgina amb vista prèvia (npm run og): al
  // WhatsApp surt la imatge del camp. Al mòbil s'obre el menú de compartir
  const copyLink = async () => {
    const url = DRILLS.some(d => d.id === open?.id)
      ? `${window.location.origin}${BASE}j/${encodeURIComponent(open.id)}/`
      : window.location.href;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: open?.title, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { window.prompt('Copia l’enllaç:', url); }
  };

  const handleDelete = (drill) => {
    if (!window.confirm(`Esborrar la jugada "${drill.title}"?`)) return;
    deleteCustomDrill(drill.id);
    setCustom(loadCustomDrills());
    if (drillId === drill.id) closeDrill();
  };

  // Enllaç a una jugada que ja no existeix: tornem al catàleg
  if (drillId && !open) return <div><Tornar to="/tactica">Totes les jugades</Tornar><p className="text-[15px] text-sorra mt-4">Aquesta jugada ja no existeix.</p></div>;

  if (open) return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-1 md:gap-x-3 mb-2 md:mb-6">
        <Tornar to="/tactica"><span className="mob:sr-only">Jugades</span></Tornar>
        <h1 className="flex-1 md:order-last md:flex-none md:w-full font-display font-extrabold text-xl md:text-6xl leading-[0.95] md:mt-1 text-balance">{titol(open.title)}</h1>
        <button type="button" onClick={copyLink} aria-label="Enviar al grup" className="min-h-[44px] min-w-[44px] justify-center inline-flex items-center gap-2 text-gold font-semibold"><Send className="w-5 h-5 md:w-[18px] md:h-[18px]"/><span role="status" className={copied ? '' : 'mob:hidden'}>{copied ? 'Copiat' : 'Enviar al grup'}</span></button>
      </div>
      <DrillPlayer key={open.id} drill={open} autoPlay={!window.matchMedia('(prefers-reduced-motion: reduce)').matches}/>
      {open.video?.youtubeId && <section className="mt-6 max-w-3xl"><H2>Al partit</H2>
        <div className="aspect-video bg-black rounded-lg overflow-hidden"><iframe className="w-full h-full" src={`https://www.youtube.com/embed/${open.video.youtubeId}${open.video.start ? `?start=${open.video.start}` : ''}`} title={open.title} loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen/></div></section>}
    </div>
  );

  return (
    <div>
      <Pestanyes label="Quines jugades" value={cat} onChange={setCat} items={[['all', 'Totes'], ...SECTIONS.map(x => [x.id, x.label])]} className="mb-4"/>
      <div className="space-y-2.5 md:space-y-4">{bySection.map(sec => <section key={sec.id} className="targeta"><H2>{sec.label}</H2><ul className="md:grid md:grid-cols-2 md:gap-x-12">{sec.items.map(d => <DrillCard key={d.id} drill={d} onOpen={openDrill} onDelete={handleDelete}/>)}</ul></section>)}</div>
      {!bySection.length && <p className="text-[15px] text-sorra">Encara no n'hi ha cap d'aquestes.</p>}
    </div>
  );
}
