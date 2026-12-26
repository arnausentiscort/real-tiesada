import React, { useMemo, useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { useSeason } from '../../SeasonContext.jsx';
import { goTo } from '../../router.js';
import ExportExcelButton from '../ExportExcel.jsx';
import { P } from '../../proposta.js';
import { BASE, CARD, Cara, Tria } from './peces.jsx';
import { dadesEquip, signe, colorNet } from './calcDades.js';

const OR = '#E5C07B';
const obre = p => goTo('/plantilla/' + encodeURIComponent(p.name));
const Groc = ({ n }) => (n ? <span className="inline-block w-2 h-3 rounded-[2px] bg-yellow-400 ml-1 align-[-1px]" title={`${n} targeta groga`}/> : null);
const Peu = ({ children }) => <p className="text-[11px] text-gray-500 leading-snug px-1">{children}</p>;
const Excel = () => <div className="flex justify-center pt-1"><ExportExcelButton/></div>;

const Xip = ({ on, act, children }) => <button onClick={on} aria-pressed={act} className={`h-9 px-2 rounded-lg text-xs font-bold border ${act ? 'text-[#E5C07B] bg-[#E5C07B]/10 border-[#E5C07B]/40' : 'text-gray-400 border-white/10'}`}>{children}</button>;
function Junts({ D }) {
  const [q, setQ] = useState('parelles'), [o, setO] = useState('net');
  const ORD = { net: (a, b) => b.net - a.net, pitjor: (a, b) => a.net - b.net, gf: (a, b) => b.gf - a.gf, ga: (a, b) => b.ga - a.ga }[o];
  const per = Object.fromEntries(D.jug.map(j => [j.n, j]));
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">{[['parelles', 'Parelles'], ['trios', 'Trios']].map(([k, l]) => <Xip key={k} on={() => setQ(k)} act={q === k}>{l}</Xip>)}
        {[['net', 'Millors'], ['pitjor', 'Pitjors'], ['gf', 'Gols'], ['ga', 'Rebuts']].map(([k, l]) => <Xip key={k} on={() => setO(k)} act={o === k}>{l}</Xip>)}</div>
      <div className={`${CARD} divide-y divide-white/5 overflow-hidden`}>{[...D[q]].sort(ORD).slice(0, 10).map(x => (
        <div key={x.players.join()} className="flex items-center gap-2 px-3 h-12">
          <span className="flex -space-x-2 shrink-0">{x.players.map(n => <Cara key={n} p={per[n]?.p || { name: n }} size={30} className="!rounded-full ring-2 ring-[#1a1a1a]"/>)}</span>
          <span className="flex-1 min-w-0 text-[12px] font-bold text-white leading-tight line-clamp-2">{x.players.map(n => per[n]?.nom || n).join(' · ')}</span>
          <span className="text-right text-[11px] font-mono text-gray-400 whitespace-nowrap"><span className="text-emerald-400">{x.gf}</span>–<span className="text-[#f0796d]">{x.ga}</span> · {x.min}'</span>
          <b className="w-11 text-right font-mono text-base font-black" style={{ color: colorNet(x.net) }}>{signe(x.net)}</b>
        </div>))}</div>
      <Peu>Diferència de gols per 50 minuts junts. Mínim, 40 minuts.</Peu>
    </div>
  );
}

// ── 1 · Taula: un full per tema, amb les columnes que s'ordenen ──
const FULLS = {
  atac: ['Atac', [['gols', 'Gols'], ['ass', 'Ass.'], ['xuts', 'Xuts'], ['porta', 'Porta'], ['pal', 'Pal'], ['kp', 'P. clau'], ['vAtac', 'Valor']], 'Valor: el que valen els xuts, en gols. Porta o pal 0,35; fora 0,1.'],
  def: ['Defensa', [['recAccio', 'Rob.'], ['recPos', 'Rec.'], ['despeig', 'Tall'], ['presio', 'Pres.'], ['salvada', 'Salv.'], ['salvadaGol', 'S. gol'], ['perdua', 'Pèrd.'], ['vDef', 'Valor']], ''],
  camp: ['Al camp', [['min', 'Min.'], ['gf', 'A favor'], ['ga', 'Contra'], ['gf50', 'F/50'], ['ga50', 'C/50'], ['net', 'Dif.']], 'Gols de l’equip amb ell al camp. Les tres últimes, per 50 minuts jugats (mínim, 30).'],
};
const BAIX = ['ga', 'ga50', 'perdua'];
const mostra = (k, v) => (v == null ? '—' : k === 'net' ? signe(v) : k === 'min' ? v : /50|^v/.test(k) ? v.toFixed(1) : v || '·');
function Taula({ D }) {
  const [f, setF] = useState(new URLSearchParams(location.search).get('full') || 'atac'), [ord, setOrd] = useState({ atac: 'gols', def: 'vDef', camp: 'net' });
  const F = FULLS[f];
  return (
    <div className="space-y-3">
      <Tria val={f} on={setF} ops={[['atac', 'Atac'], ['def', 'Defensa'], ['camp', 'Al camp'], ['junts', 'Junts'], ['porter', 'Porter']]}/>
      {f === 'junts' && <Junts D={D}/>}
      {f === 'porter' && <Porters D={D}/>}
      {F && (() => {
        const cols = F[1], k = ord[f], files = D.jug.filter(j => !j.porter && (f === 'camp' ? j.min > 0 : cols.some(([c]) => j[c]))).sort((a, b) => (b[k] ?? -99) - (a[k] ?? -99));
        const ext = Object.fromEntries(cols.map(([c]) => { const v = files.map(j => j[c]).filter(x => x != null); return [c, [Math.min(...v), Math.max(...v)]]; }));
        const G = { display: 'grid', gridTemplateColumns: `minmax(0,1fr) repeat(${cols.length}, ${cols.length > 7 ? 30 : cols.length > 6 ? 34 : 41}px)`, alignItems: 'center' };
        return <>
          <div className={`${CARD} overflow-hidden`}>
            <div style={G} className="border-b border-white/10 pl-2 pr-1"><span/>{cols.map(([c, l]) => <button key={c} onClick={() => setOrd({ ...ord, [f]: c })} aria-pressed={k === c} className={`h-11 text-[10px] leading-tight font-bold ${k === c ? 'text-[#E5C07B]' : 'text-gray-400'}`}>{l}<span className="block text-[8px] leading-none h-2">{k === c ? '▼' : ''}</span></button>)}</div>
            {files.map(j => (
              <button key={j.n} onClick={() => obre(j.p)} style={G} className="w-full h-[42px] pl-2 pr-1 text-left border-b border-white/5 last:border-0">
                <span className="flex items-center gap-1.5 min-w-0"><Cara p={j.p} size={cols.length > 7 ? 24 : 28}/><b className={`font-bold text-white truncate tracking-tight ${cols.length > 7 ? 'text-[11px]' : 'text-xs'}`}>{j.nom}{f === 'atac' && <Groc n={j.groc}/>}</b></span>
                {cols.map(([c]) => { const [a, b] = ext[c], v = j[c], t = v == null || b === a ? 0 : (v - a) / (b - a), mal = BAIX.includes(c);
                  const millor = v != null && v !== 0 && t === 1 && !mal;
                  return <span key={c} className={`h-full flex items-center justify-center text-[13px] font-mono tabular-nums ${c === k ? 'font-black' : 'font-semibold'}`}
                    style={{ background: c === 'net' ? 'transparent' : mal ? `rgba(224,87,74,${t * .28})` : `rgba(229,192,123,${t * .26})`, color: c === 'net' ? colorNet(v) : millor ? '#FFD98A' : v ? '#e5e7eb' : '#6b7280' }}>{mostra(c, v)}</span>; })}
              </button>))}
          </div>
          <Peu>Toca una columna per ordenar i un jugador per veure’n la fitxa. {f === 'def' ? `Valor en gols. Defensa apuntada a ${D.meta.partitsDefensa} de ${D.meta.partits} partits.` : F[2]}</Peu>
        </>;
      })()}
      <Excel/>
    </div>
  );
}
function Porters({ D }) {
  const l = D.jug.filter(j => j.minP > 0).sort((a, b) => b.minP - a.minP), t = l[0]; if (!t) return null;
  return (
    <div className={`${CARD} overflow-hidden`}>
      <button onClick={() => obre(t.p)} className="w-full flex items-stretch text-left min-h-[132px]">
        <span className="flex-1 p-4"><b className="block text-lg font-black text-white">{t.nom}</b><span className="text-xs text-gray-400">{t.minP} minuts · {t.gfP} gols a favor</span>
          <span className="flex gap-5 mt-3">{[[t.atur, 'aturades', '#61AFEF'], [t.gaP, 'encaixats', '#f0796d'], [t.pct == null ? '—' : t.pct + ' %', 'atura', OR]].map(([v, n, c]) => <span key={n}><b className="block text-2xl font-black font-mono leading-none" style={{ color: c }}>{v}</b><span className="text-[11px] text-gray-400">{n}</span></span>)}</span></span>
        {t.p.photo && <img src={BASE + t.p.photo} alt="" className="w-28 object-cover object-top" style={{ mixBlendMode: 'lighten' }}/>}
      </button>
      {l.slice(1).map(j => <div key={j.n} className="flex items-center gap-3 px-3 h-11 border-t border-white/5"><Cara p={j.p} size={28}/><b className="flex-1 text-xs text-white">{j.nom}</b><span className="text-xs text-gray-400">{j.minP}' de porter · <b className="font-mono text-emerald-400">{j.gfP}</b> a favor · <b className="font-mono text-[#f0796d]">{j.gaP}</b> en contra</span></div>)}
    </div>
  );
}

// ── 2 · Líders: qui mana en cada cosa; tocar-ho obre la llista sencera ──
function Liders({ D }) {
  const [ob, setOb] = useState(null);
  const camp = D.jug.filter(j => !j.porter);
  const GR = [
    ['Atac', [['gols', 'Gols'], ['ass', 'Assistències'], ['porta', 'Xuts a porta'], ['kp', 'Passades clau']]],
    ['Defensa', [['recAccio', 'Robatoris'], ['recPos', 'Recuperacions'], ['presio', 'Pressió'], ['despeig', 'Talls'], ['salvadaGol', 'Salvades de gol'], ['vDef', 'Valor en defensa']]],
    ['Equip', [['net', 'Diferència amb ell'], ['min', 'Minuts']]],
  ];
  const f = (k, v) => (k === 'net' ? signe(v) : k === 'vDef' ? v.toFixed(1) : k === 'min' ? v + "'" : v);
  const Llista = ({ k, l }) => { const o = camp.filter(j => j[k]).sort((a, b) => b[k] - a[k]), m = Math.max(...o.map(j => Math.abs(j[k])));
    return <div className={`${CARD} col-span-2 !border-[#E5C07B]/40 px-3 py-2`}><div className="flex items-center justify-between h-9"><b className="text-sm text-white">{l}</b><button onClick={() => setOb(null)} aria-label="Tancar" className="w-11 h-9 flex items-center justify-end text-gray-400"><X className="w-4 h-4"/></button></div>
      {o.map((j, i) => <button key={j.n} onClick={() => obre(j.p)} className="w-full flex items-center gap-2 h-8"><span className="w-4 text-[11px] font-mono text-gray-500">{i + 1}</span><b className="w-24 text-left text-xs text-gray-200 truncate">{j.nom}</b><span className="flex-1 h-1.5 rounded-full bg-white/5"><span className="block h-full rounded-full" style={{ width: `${Math.abs(j[k]) / m * 100}%`, background: k === 'net' ? colorNet(j[k]) : OR }}/></span><b className="w-10 text-right font-mono text-sm" style={{ color: k === 'net' ? colorNet(j[k]) : '#fff' }}>{f(k, j[k])}</b></button>)}</div>; };
  const pr = D.jug.filter(j => j.minP > 0).sort((a, b) => b.minP - a.minP)[0], par = [...D.parelles].sort((a, b) => b.net - a.net)[0], per = Object.fromEntries(D.jug.map(j => [j.n, j]));
  return (
    <div className="space-y-3">
      {GR.map(([g, l]) => <section key={g}><h3 className="text-sm font-black text-white mb-1.5 px-1">{g}{g === 'Defensa' && <span className="font-normal text-xs text-gray-500"> · {D.meta.partitsDefensa} de {D.meta.partits} partits apuntats</span>}</h3>
        <div className="grid grid-cols-2 gap-2">
          {l.map(([k, nom], i) => { const o = camp.filter(j => j[k] != null && j[k] !== 0).sort((a, b) => b[k] - a[k]), t = o[0]; if (!t) return null;
            const oberta = l.findIndex(([x]) => x === ob), fila = Math.floor(i / 2) === Math.floor(oberta / 2) && oberta >= 0 && (i % 2 === 1 || i === l.length - 1);
            return <React.Fragment key={k}>
              <button onClick={() => setOb(ob === k ? null : k)} aria-expanded={ob === k} className={`${CARD} relative overflow-hidden h-[92px] p-2.5 text-left ${ob === k ? '!border-[#E5C07B]/50' : ''}`}>
                {t.p.photo && <img src={BASE + t.p.photo} alt="" loading="lazy" className="absolute right-0 top-0 h-[130%] w-[86px] object-cover object-top opacity-80" style={{ mixBlendMode: 'lighten', maskImage: 'linear-gradient(90deg,transparent,#000 55%)', WebkitMaskImage: 'linear-gradient(90deg,transparent,#000 55%)' }}/>}
                <span className="relative block text-[11px] text-gray-300">{nom}</span>
                <span className="relative block text-2xl font-black font-mono leading-7" style={{ color: k === 'net' ? colorNet(t[k]) : OR }}>{f(k, t[k])}</span>
                <b className="relative block text-xs font-black text-white leading-tight">{t.nom}</b>
                <span className="relative block text-[10px] text-gray-300 truncate" style={{ textShadow: '0 1px 3px #000' }}>{o[1] && `${o[1].nom} ${f(k, o[1][k])}`}</span>
              </button>
              {fila && <Llista k={ob} l={l[oberta][1]}/>}
            </React.Fragment>; })}
          {g === 'Equip' && par && <button onClick={() => setOb(ob === 'junts' ? null : 'junts')} className={`${CARD} h-[92px] p-2.5 text-left`}><span className="block text-[11px] text-gray-300">Millor parella</span><span className="flex items-center gap-2 h-7"><b className="text-2xl font-black font-mono" style={{ color: colorNet(par.net) }}>{signe(par.net)}</b><span className="flex -space-x-2">{par.players.map(n => <Cara key={n} p={per[n]?.p} size={28} className="!rounded-full ring-2 ring-[#1a1a1a]"/>)}</span></span><b className="block text-xs font-black text-white truncate mt-1">{par.players.map(n => per[n]?.nom).join(' · ')}</b></button>}
          {g === 'Equip' && pr && <button onClick={() => setOb(ob === 'porter' ? null : 'porter')} className={`${CARD} relative overflow-hidden h-[92px] p-2.5 text-left`}><img src={BASE + pr.p.photo} alt="" className="absolute right-0 top-0 h-[130%] w-[86px] object-cover object-top opacity-80" style={{ mixBlendMode: 'lighten', maskImage: 'linear-gradient(90deg,transparent,#000 55%)', WebkitMaskImage: 'linear-gradient(90deg,transparent,#000 55%)' }}/><span className="relative block text-[11px] text-gray-300">Aturades</span><b className="relative block text-2xl font-black font-mono leading-7 text-[#61AFEF]">{pr.atur}</b><b className="relative block text-xs leading-tight font-black text-white">{pr.nom}</b><span className="relative block text-[10px] leading-tight text-gray-300">atura el {pr.pct} %</span></button>}
          {g === 'Equip' && ob === 'junts' && <div className="col-span-2"><Junts D={D}/></div>}
          {g === 'Equip' && ob === 'porter' && <div className="col-span-2"><Porters D={D}/></div>}
        </div></section>)}
      <Peu>Toca una targeta per veure la llista sencera. La diferència és de gols de l’equip per 50 minuts amb ell al camp.</Peu>
      <Excel/>
    </div>
  );
}

// ── 3 · Mapa: tot l'equip d'un cop d'ull i, a sota, tot el d'un jugador ──
const MAPES = {
  joc: ['Atac i defensa', j => j.def50, j => j.atac50, 'defensa', 'atac', 'Més amunt, més atac; més a la dreta, més defensa. Les ratlles són la mitjana.'],
  gols: ['Gols al camp', j => (j.ga50 == null ? null : -j.ga50), j => j.gf50, 'encaixem menys', 'marquem més', 'Què passa quan ell juga, per 50 minuts. Les ratlles són la mitjana.'],
  perill: ['Perill', j => (j.min ? j.kp + j.reg : null), j => j.gols + j.ass, 'passades clau i regats', 'gols i assistències', 'Totals de la temporada. Les ratlles són la mitjana.'],
};
function Mapa({ D, tria, dins }) {
  const camp = D.jug.filter(j => !j.porter && j.min > 0), [m, setM] = useState('joc');
  const propi = useState([...camp].sort((a, b) => b.min - a.min)[0]?.n), [sel, setSel] = tria || propi;
  const [, fx, fy, ex, ey, txt] = MAPES[m], W = 342, H = 262, M = 24;
  const punts = useMemo(() => {
    const l = camp.map(j => ({ j, vx: fx(j), vy: fy(j) })).filter(d => d.vx != null && d.vy != null);
    const e = k => { const v = l.map(d => d[k]); return [Math.min(...v), Math.max(...v)]; }, [x0, x1] = e('vx'), [y0, y1] = e('vy');
    const X = v => M + (v - x0) / (x1 - x0 || 1) * (W - 2 * M), Y = v => H - M - (v - y0) / (y1 - y0 || 1) * (H - 2 * M - 6);
    l.forEach(d => { d.x = X(d.vx); d.y = Y(d.vy); });
    for (let i = 0; i < 80; i++) l.forEach((a, p) => l.slice(p + 1).forEach(b => { const dx = b.x - a.x || .1, dy = b.y - a.y || .1, r = Math.hypot(dx, dy); if (r < 33) { const q = (33 - r) / 2 / r; a.x -= dx * q; a.y -= dy * q; b.x += dx * q; b.y += dy * q; } }));
    l.forEach(d => { d.x = Math.max(18, Math.min(W - 18, d.x)); d.y = Math.max(18, Math.min(H - 18, d.y)); });
    const mit = k => l.reduce((a, d) => a + d[k], 0) / l.length;
    return { l, mx: X(m === 'joc' ? l[0].j.mD : mit('vx')), my: Y(m === 'joc' ? l[0].j.mA : mit('vy')) };
  }, [m, D]);
  const s = camp.find(j => j.n === sel), per = Object.fromEntries(D.jug.map(j => [j.n, j]));
  const FILES = [[['gols', 'Gols'], ['ass', 'Assistències'], ['porta', 'Xuts a porta'], ['fora', 'Xuts fora'], ['pal', 'Xuts al pal'], ['kp', 'Passades clau'], ['gf50', 'A favor / 50′']], [['recAccio', 'Robatoris'], ['recPos', 'Recuperacions'], ['despeig', 'Talls'], ['presio', 'Pressió'], ['salvada', 'Salvades'], ['salvadaGol', 'Salvades de gol'], ['ga50', 'En contra / 50′']]];
  const Dada = ({ k, l }) => { const v = camp.map(j => j[k]).filter(x => x != null), mx = Math.max(...v, .01), x = s[k], mal = k === 'ga50' || k === 'fora', pos = x == null ? null : 1 + v.filter(y => (k === 'ga50' ? y < x : y > x)).length;
    return <div className="py-1"><div className="flex items-baseline text-[11px] text-gray-300"><span className="flex-1 truncate">{l}</span><b className="font-mono text-[13px] text-white">{x == null ? '—' : /50/.test(k) ? x.toFixed(1) : x}</b>{k !== 'fora' && <span className={`w-6 text-right text-[10px] ${pos <= 3 ? 'text-[#E5C07B] font-bold' : 'text-gray-500'}`}>{pos ? pos + ({ 1: 'r', 2: 'n', 3: 'r', 4: 't' }[pos] || 'è') : ''}</span>}</div>
      <div className="relative h-1 mt-0.5 rounded-full bg-white/5"><span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(x || 0) / mx * 100}%`, background: mal ? '#8b5a54' : pos <= 3 ? OR : '#8a7b5c' }}/><span className="absolute -top-0.5 h-2 w-px bg-white/60" style={{ left: `${v.reduce((a, y) => a + y, 0) / v.length / mx * 100}%` }}/></div></div>; };
  const socis = D.parelles.filter(x => x.players.includes(sel)).sort((a, b) => b.net - a.net);
  const [mes, setMes] = useState(null);
  return (
    <div className="space-y-3">
      <Tria val={m} on={setM} ops={Object.entries(MAPES).map(([k, v]) => [k, v[0]])}/>
      <div className={`${CARD} p-3`}>
        <div className="relative mx-auto rounded-xl bg-black/25" style={{ width: '100%', maxWidth: W, height: H }}>
          <span className="absolute top-0 bottom-0 w-px bg-white/15" style={{ left: `${punts.mx / W * 100}%` }}/><span className="absolute left-0 right-0 h-px bg-white/15" style={{ top: punts.my }}/>
          <span className="absolute top-1.5 left-2 text-[10px] text-gray-400">↑ {ey}</span><span className="absolute bottom-1.5 right-2 text-[10px] text-gray-400">{ex} →</span>
          {punts.l.map(({ j, x, y }) => <button key={j.n} onClick={() => setSel(j.n)} aria-label={j.nom} aria-pressed={sel === j.n} className="absolute w-11 h-11 -ml-[22px] -mt-[22px] flex items-center justify-center transition-[left,top] duration-300" style={{ left: `${x / W * 100}%`, top: y, zIndex: sel === j.n ? 2 : 1 }}>
            <Cara p={j.p} size={sel === j.n ? 42 : 32} className={`!rounded-full ring-2 ${sel === j.n ? 'ring-[#E5C07B]' : 'ring-white/20'}`}/></button>)}
        </div>
        <p className="text-[11px] text-gray-500 mt-2 leading-snug">{txt}</p>
      </div>
      {s && <div id="fitxa-dades" className={`${CARD} p-3 scroll-mt-20`}>
        <button onClick={() => obre(s.p)} className="w-full flex items-center gap-3 text-left mb-1"><Cara p={s.p} size={44}/><span className="flex-1"><b className="block text-lg font-black text-white leading-tight">{s.nom}<Groc n={s.groc}/></b><span className="text-xs text-gray-400">{s.min} minuts · <b style={{ color: colorNet(s.net) }}>{signe(s.net)}</b> gols per 50′ amb ell</span></span><ChevronRight className="w-4 h-4 text-gray-500"/></button>
        <div className="grid grid-cols-2 gap-x-5">{FILES.map((c, i) => <div key={i}>{c.map(([k, l]) => <Dada key={k} k={k} l={l}/>)}</div>)}</div>
        {socis[0] && <p className="text-xs text-gray-400 mt-2 pt-2 border-t border-white/5">Amb qui va millor: <b className="text-white">{socis.slice(0, 2).map(x => per[x.players.find(n => n !== sel)]?.nom + ' ' + signe(x.net)).join(' · ')}</b></p>}
      </div>}
      {!dins && <><div className="flex gap-2">{[['junts', 'Parelles i trios'], ['porter', 'Porter']].map(([k, l]) => <button key={k} onClick={() => setMes(mes === k ? null : k)} aria-expanded={mes === k} className="flex-1 h-11 rounded-xl text-xs font-bold text-[#E5C07B] bg-[#E5C07B]/10 border border-[#E5C07B]/25">{l}</button>)}</div>
      {mes === 'junts' && <Junts D={D}/>}{mes === 'porter' && <Porters D={D}/>}
      <Excel/></>}
    </div>
  );
}

// ── 4 · Barreja: cada estadística amb nom i els tres millors; a sota, el mapa i la fitxa de cadascú ──
const TEMES = {
  atac: [['gols', 'Gols'], ['ass', 'Assistències'], ['porta', 'Xuts a porta'], ['kp', 'Passades clau'], ['pal', 'Xuts al pal']],
  def: [['recAccio', 'Robatoris'], ['recPos', 'Recuperacions'], ['despeig', 'Talls'], ['presio', 'Pressió'], ['salvada', 'Salvades'], ['salvadaGol', 'Salvades de gol']],
  equip: [['net', 'Diferència de gols amb ell al camp', 'per 50′'], ['min', 'Minuts jugats']],
};
function Barreja({ D }) {
  const camp = D.jug.filter(j => !j.porter && j.min > 0), per = Object.fromEntries(D.jug.map(j => [j.n, j]));
  const [t, setT] = useState('atac'), [ob, setOb] = useState(null), [taula, setTaula] = useState(false);
  const tria = useState([...camp].sort((a, b) => b.min - a.min)[0]?.n);
  const veure = n => { tria[1](n); setTimeout(() => document.getElementById('fitxa-dades')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); };
  if (taula) return <div className="space-y-3"><button onClick={() => { setTaula(false); scrollTo(0, 0); }} className="h-9 text-xs font-bold text-[#E5C07B]">‹ Tornar a Dades</button><Taula D={D}/></div>;
  const f = (k, v) => (k === 'net' ? signe(v) : k === 'min' ? v + "'" : v);
  const Cap = ({ k, nom, nota }) => <button onClick={() => setOb(ob === k ? null : k)} aria-expanded={ob === k} className="w-full flex items-center gap-1.5 h-8 -mt-1 text-left"><b className="text-[13px] font-black text-white">{nom}</b>{nota && <span className="text-[11px] text-gray-500">{nota}</span>}<ChevronRight className={`w-4 h-4 ml-auto text-gray-500 transition-transform ${ob === k ? 'rotate-90' : ''}`}/></button>;
  const Lloc = ({ cares, v, col, nom, i, on }) => <button onClick={on} className="flex items-center gap-2 min-w-0 min-h-[40px] text-left"><span className="flex -space-x-3 shrink-0">{cares.map(p => <Cara key={p.name} p={p} size={cares.length > 1 ? 28 : 36} className={`!rounded-full ring-2 ${i ? 'ring-white/10' : 'ring-[#E5C07B]'}`}/>)}</span>
    <span className="min-w-0"><b className="block font-mono text-lg font-black leading-5" style={{ color: col || (i ? '#fff' : OR) }}>{v}</b><span className="block text-[10px] font-semibold text-gray-300 leading-3">{[].concat(nom).map(x => <span key={x} className="block truncate">{x}</span>)}</span></span></button>;
  const parelles = [...D.parelles].sort((a, b) => b.net - a.net).slice(0, 3), pr = D.jug.filter(j => j.minP > 0).sort((a, b) => b.minP - a.minP)[0];
  return (
    <div className="space-y-3">
      <Tria val={t} on={k => { setT(k); setOb(null); }} ops={[['atac', 'Atac'], ['def', 'Defensa'], ['equip', 'Equip']]}/>
      <div className={`${CARD} divide-y divide-white/5`}>
        {TEMES[t].map(([k, nom, nota]) => { const o = camp.filter(j => j[k]).sort((a, b) => b[k] - a[k]), mx = Math.max(...o.map(j => Math.abs(j[k])), .01); if (!o.length) return null; return (
          <section key={k} className="px-3 pt-2 pb-2">
            <Cap k={k} nom={nom} nota={nota}/>
            {ob !== k ? <div className="grid grid-cols-3 gap-2">{o.slice(0, 3).map((j, i) => <Lloc key={j.n} i={i} cares={[j.p]} v={f(k, j[k])} col={k === 'net' ? colorNet(j[k]) : null} nom={j.nom} on={() => veure(j.n)}/>)}</div>
              : o.map((j, i) => <button key={j.n} onClick={() => veure(j.n)} className="w-full flex items-center gap-2 h-9"><span className="w-4 text-[11px] font-mono text-gray-500">{i + 1}</span><Cara p={j.p} size={26} className="!rounded-full"/><b className="w-[84px] text-left text-xs text-gray-200 truncate">{j.nom}</b><span className="flex-1 h-1.5 rounded-full bg-white/5"><span className="block h-full rounded-full" style={{ width: `${Math.abs(j[k]) / mx * 100}%`, background: k === 'net' ? colorNet(j[k]) : OR }}/></span><b className="w-10 text-right font-mono text-sm" style={{ color: k === 'net' ? colorNet(j[k]) : '#fff' }}>{f(k, j[k])}</b></button>)}
          </section>); })}
        {t === 'equip' && parelles.length > 0 && <section className="px-3 pt-2 pb-2"><Cap k="junts" nom="Millors parelles" nota="per 50′ junts"/>{ob === 'junts' ? <Junts D={D}/> : <div className="grid grid-cols-3 gap-2">{parelles.map((x, i) => <Lloc key={x.players.join()} i={i} cares={x.players.map(n => per[n]?.p || { name: n })} v={signe(x.net)} col={colorNet(x.net)} nom={x.players.map(n => (per[n]?.nom || n).split(' ')[0])} on={() => setOb('junts')}/>)}</div>}</section>}
        {t === 'equip' && pr && <section className="px-3 pt-2 pb-2"><Cap k="porter" nom="Porter" nota={pr.nom}/>{ob === 'porter' ? <Porters D={D}/> : <div className="grid grid-cols-3 gap-2 pb-1">{[[pr.atur, 'aturades', '#61AFEF'], [pr.gaP, 'encaixats', '#f0796d'], [pr.pct == null ? '—' : pr.pct + '%', 'dels xuts atura', OR]].map(([v, l, c]) => <span key={l}><b className="block font-mono text-lg font-black leading-5" style={{ color: c }}>{v}</b><span className="text-[11px] text-gray-400">{l}</span></span>)}</div>}</section>}
      </div>
      {t === 'def' && <Peu>Defensa apuntada a {D.meta.partitsDefensa} de {D.meta.partits} partits.</Peu>}
      <h3 className="text-sm font-black text-white px-1 pt-2">Jugador a jugador <span className="font-normal text-xs text-gray-500">· toca una cara</span></h3>
      <Mapa D={D} tria={tria} dins/>
      <button onClick={() => { setTaula(true); scrollTo(0, 0); }} className="w-full h-11 rounded-xl text-xs font-bold text-[#E5C07B] bg-[#E5C07B]/10 border border-[#E5C07B]/25">Tots els números en una taula</button>
      <Excel/>
    </div>
  );
}

export default function DadesMobil() {
  const { db, format } = useSeason();
  const D = useMemo(() => dadesEquip(db, format), [db, format]);
  if (!db.matches.length) return <p className="text-gray-400 text-center py-24">Encara no hi ha partits.</p>;
  const C = { 1: Taula, 2: Liders, 3: Mapa, 4: Barreja }[P.dades] || Taula;
  return <C D={D}/>;
}
