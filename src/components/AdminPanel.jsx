import React, { useState, useRef, useCallback, useEffect, createContext, useContext } from 'react';
import { X, Plus, Trash2, ChevronLeft, Github, Check, AlertCircle, Loader } from 'lucide-react';
import { useSeason } from '../SeasonContext.jsx';
import GoalFrame from './pitch/GoalFrame.jsx';
import Pitch from './pitch/Pitch.jsx';
import SubstitutionTimeline from './SubstitutionTimeline';
import { normTime, toSec, sameSet, lineupAt } from './admin/matchTime.js';
import LiveLogger from './admin/LiveLogger.jsx';
import { DEFENSE_TYPES, DEFENSE_GUIDE, DEFENSE_WITH_PRESS, defenseType } from '../defensa.js';

// El panel treballa sempre sobre la temporada activa: plantilla, calendari,
// format (fs5/f7) i fitxers de destí surten d'aquí.
const AdminCtx = createContext(null);
const useAdmin = () => useContext(AdminCtx);

const BASE = import.meta.env.BASE_URL;
const REPO_OWNER = 'arnausentiscort';
const REPO_NAME  = 'real-tiesada';

// On viu cada temporada al repo. Els partits sempre són un fitxer per
// partit; l'índex és qui els importa i els posa a `matches`.
const SEASON_PATHS = {
  s1: { indexPath: 'src/data_s1.js',        matchesDir: 'src/matches'            },
  s2: { indexPath: 'src/data.js',           matchesDir: 'src/matches'            },
  s3: { indexPath: 'src/seasons/s3/index.js', matchesDir: 'src/seasons/s3/matches' },
};

// El fitxer d'un partit és el seu id sense el prefix de temporada:
// "s3-j1-polanco" → "j1-polanco.js"
const matchFileName = (id) => `${id.replace(/^s\d+-/, '')}.js`;

// ── GitHub API ────────────────────────────────────────────────────
async function getFile(token, path) {
  const r = await fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
  });
  if (r.status === 404) return { sha: null, content: null };
  if (!r.ok) throw new Error(`GitHub error ${r.status} llegint ${path}`);
  const d = await r.json();
  const binary = atob(d.content.replace(/\n/g,''));
  const bytes = new Uint8Array(binary.length);
  for (let i=0; i<binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const content = new TextDecoder('utf-8').decode(bytes);
  return { sha: d.sha, content };
}
async function pushFile(token, path, sha, newContent, message) {
  const body = { message, content: btoa(unescape(encodeURIComponent(newContent))) };
  if (sha) body.sha = sha;
  const r = await fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${path}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!r.ok) { const e = await r.json(); throw new Error(e.message || `Error ${r.status} escrivint ${path}`); }
  return r.json();
}

// ── Extended roster (base + convidats) ────────────────────────────
function buildExtRoster(roster = [], guestNames = []) {
  return [
    ...roster,
    ...(guestNames || []).map(name => ({ name, shirtName: name.toUpperCase(), position: 'Convidat', photo: null, photoCel: null, number: null })),
  ];
}

// ── SVG helpers ───────────────────────────────────────────────────
function svgPoint(svgEl, clientX, clientY) {
  const pt = svgEl.createSVGPoint();
  pt.x = clientX; pt.y = clientY;
  const ctm = svgEl.getScreenCTM();
  if (!ctm) return null;
  return pt.matrixTransform(ctm.inverse());
}

// ── Camp clickable ────────────────────────────────────────────────
function PitchClickable({ points, onChange }) {
  const { format } = useAdmin();
  const svgRef = useRef(null);
  const [mode, setMode] = useState('shot');

  // La graella A1..D6 es calcula sobre la zona jugable del format actiu
  // (sala 800×420, futbol 7 800×550), no sobre mides fixes.
  const zoneFromXY = (x, y) => {
    const playW = format.pitch.w - 36, playH = format.pitch.h - 36;
    const col  = Math.min(6, Math.max(1, Math.ceil((x - 18) / (playW/6))));
    const rowN = Math.min(4, Math.max(1, Math.ceil((y - 18) / (playH/4))));
    return ['A','B','C','D'][rowN-1] + col;
  };

  const handleClick = useCallback((e) => {
    const p = svgPoint(svgRef.current, e.clientX, e.clientY);
    if (!p) return;
    const px = Math.round(p.x), py = Math.round(p.y);
    onChange({ ...points, [mode]: { x: px, y: py, zone: zoneFromXY(px, py) } });
  }, [mode, points, onChange]);

  const clear = (key) => onChange({ ...points, [key]: null });
  const btnCls = (m, color) => `flex-1 py-1 rounded-lg text-[10px] font-bold border transition-all ${
    mode === m ? `${color} opacity-100` : 'border-white/10 text-gray-600 opacity-60 hover:opacity-100'
  }`;

  return (
    <div className="space-y-2">
      <div className="flex gap-1.5">
        <button onClick={() => setMode('assist')}  className={btnCls('assist',  'bg-blue-500/20 border-blue-500/40 text-blue-400')}>👟 Assist {points.assist ? '✓' : ''}</button>
        <button onClick={() => setMode('conduct')} className={btnCls('conduct', 'bg-yellow-500/20 border-yellow-500/40 text-yellow-400')}>🏃 Conducció {points.conduct ? '✓' : ''}</button>
        <button onClick={() => setMode('shot')}    className={btnCls('shot',    'bg-[#E5C07B]/20 border-[#E5C07B]/40 text-[#E5C07B]')}>⚽ Tir {points.shot ? '✓' : ''}</button>
      </div>
      <p className="text-[10px] text-gray-600">
        Mode: <span className="text-white font-bold">{mode === 'assist' ? 'Punt assistència' : mode === 'conduct' ? 'Fi conducció' : 'Punt de tir'}</span> — clica al camp
      </p>
      <Pitch format={format} svgRef={svgRef} onClick={handleClick}
        className="w-full rounded-xl cursor-crosshair border border-white/10" style={{maxHeight:220}}>
        {[1,2,3,4,5].map(c=><line key={c} x1={18+c*764/6} y1="18" x2={18+c*764/6} y2="402" stroke="rgba(255,255,255,0.12)" strokeWidth="0.5"/>)}
        {[1,2,3].map(r=><line key={r} x1="18" y1={18+r*384/4} x2="782" y2={18+r*384/4} stroke="rgba(255,255,255,0.12)" strokeWidth="0.5"/>)}
        {['A','B','C','D'].map((row,ri)=>[1,2,3,4,5,6].map(col=>(
          <text key={`${row}${col}`} x={18+(col-0.5)*764/6} y={18+(ri+0.5)*384/4} textAnchor="middle" dominantBaseline="middle" fontSize="9" fill="rgba(255,255,255,0.3)" fontWeight="bold">{row}{col}</text>
        )))}
        {points.assist && points.conduct && <line x1={points.assist.x} y1={points.assist.y} x2={points.conduct.x} y2={points.conduct.y} stroke="#61AFEF" strokeWidth="1.5" strokeDasharray="6,3" opacity="0.7"/>}
        {(() => { const from = points.conduct || points.assist; const to = points.shot; if (!from || !to) return null; return <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#E5C07B" strokeWidth="1.5" strokeDasharray="5,3" opacity="0.7"/>; })()}
        {points.assist && <><circle cx={points.assist.x} cy={points.assist.y} r="10" fill="#61AFEF" opacity="0.2"/><circle cx={points.assist.x} cy={points.assist.y} r="5" fill="#61AFEF" stroke="white" strokeWidth="1.5"/><text x={points.assist.x} y={points.assist.y-10} textAnchor="middle" fontSize="8" fill="#61AFEF">A</text></>}
        {points.conduct && <><circle cx={points.conduct.x} cy={points.conduct.y} r="10" fill="#facc15" opacity="0.2"/><circle cx={points.conduct.x} cy={points.conduct.y} r="5" fill="#facc15" stroke="white" strokeWidth="1.5"/><text x={points.conduct.x} y={points.conduct.y-10} textAnchor="middle" fontSize="8" fill="#facc15">C</text></>}
        {points.shot && <><circle cx={points.shot.x} cy={points.shot.y} r="12" fill="#E5C07B" opacity="0.2"/><circle cx={points.shot.x} cy={points.shot.y} r="6" fill="#E5C07B" stroke="white" strokeWidth="2"/><text x={points.shot.x} y={points.shot.y-12} textAnchor="middle" fontSize="8" fill="#E5C07B">T</text></>}
        <text x="10" y="213" textAnchor="middle" fontSize="7" fill="rgba(255,255,255,0.25)" transform="rotate(-90,10,213)">nostra</text>
        <text x="793" y="213" textAnchor="middle" fontSize="7" fill="rgba(255,255,255,0.25)" transform="rotate(90,793,213)">rival →</text>
      </Pitch>
      <div className="flex gap-1.5 flex-wrap">
        {[{key:'assist',label:'A',color:'text-blue-400'},{key:'conduct',label:'C',color:'text-yellow-400'},{key:'shot',label:'T',color:'text-[#E5C07B]'}].map(({key,label,color}) => points[key] && (
          <div key={key} className="flex items-center gap-1 bg-[#111] border border-white/8 rounded-lg px-2 py-0.5 text-[10px]">
            <span className={`font-bold ${color}`}>{label}: {points[key].zone}</span>
            <button onClick={() => clear(key)} className="text-gray-600 hover:text-red-400 ml-0.5">×</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Porteria clickable ─────────────────────────────────────────────
function GoalClickable({ value, onChange, label }) {
  const svgRef = useRef(null);
  const { format } = useAdmin();
  const { w, h } = format.goal;
  const handleClick = useCallback((e) => {
    const p = svgPoint(svgRef.current, e.clientX, e.clientY);
    if (!p) return;
    const x = Math.max(0, Math.min(w, Math.round(p.x)));
    const y = Math.max(0, Math.min(h, Math.round(p.y)));
    onChange({ x, y, zone: ['A','B','C','D'][Math.min(3,Math.max(0,Math.ceil(y/50)-1))] + Math.min(6,Math.max(1,Math.ceil(x/50))) });
  }, [onChange, w, h]);

  return (
    <div>
      <p className="text-[10px] text-gray-500 mb-1">{label}{value && <span className="text-[#E5C07B] ml-1">→ {value.zone}</span>}</p>
      <GoalFrame format={format} svgRef={svgRef} onClick={handleClick}
        className="w-full rounded-xl cursor-crosshair border border-white/10" style={{maxHeight:130}}>
        <rect x="0" y="0" width="300" height="200" fill="#0d0d0d"/>
        {[1,2,3,4,5].map(c=><line key={c} x1={c*50} y1="0" x2={c*50} y2="200" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8"/>)}
        {[1,2,3].map(r=><line key={r} x1="0" y1={r*50} x2="300" y2={r*50} stroke="rgba(255,255,255,0.12)" strokeWidth="0.8"/>)}
        {['A','B','C','D'].map((row,ri)=>[1,2,3,4,5,6].map(col=>(
          <text key={`${row}${col}`} x={(col-0.5)*50} y={(ri+0.5)*50} textAnchor="middle" dominantBaseline="middle" fontSize="10" fill="rgba(255,255,255,0.35)" fontWeight="bold">{row}{col}</text>
        )))}
        {value && <><circle cx={value.x} cy={value.y} r="12" fill="#E5C07B" opacity="0.25"/><circle cx={value.x} cy={value.y} r="6" fill="#E5C07B" stroke="white" strokeWidth="1.5"/></>}
      </GoalFrame>
    </div>
  );
}

// ── Selector onPitch ──────────────────────────────────────────────
// `value` són només els jugadors DE CAMP: el porter va al seu propi camp
// del gol i per això no s'ofereix aquí (ningú pot ser les dues coses alhora).
function OnPitchSelector({ value = [], onChange, rosterProp, goalkeeper }) {
  const { roster, fieldN } = useAdmin();
  const list = rosterProp || roster;
  // Si un partit antic té el porter dins d'onPitch, l'hi deixem veure
  // per poder-lo treure; si no, no s'ofereix.
  const names = list.map(p => p.name).filter(n => n !== goalkeeper || value.includes(n));
  const excess = value.length > fieldN;
  const toggle = (name) => {
    if (value.includes(name)) onChange(value.filter(n => n !== name));
    else if (value.length < fieldN) onChange([...value, name]);
  };
  const sn = (n) => list.find(p => p.name === n)?.shirtName || n.split(' ')[0];
  return (
    <div>
      <p className={`text-[10px] mb-1.5 ${excess ? 'text-[#C0392B] font-bold' : 'text-gray-500'}`}>
        Al camp ({value.length}/{fieldN}):
        {value.length === fieldN && <span className="text-emerald-400 ml-1">✓</span>}
        {excess && <span className="ml-1">— en sobren {value.length - fieldN}, treu-ne per poder-ne posar d'altres</span>}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {names.map(name => {
          const sel = value.includes(name);
          return (
            <button key={name} onClick={() => toggle(name)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all ${sel ? 'bg-[#E5C07B]/20 border-[#E5C07B]/40 text-[#E5C07B]' : 'bg-[#111] border-white/10 text-gray-500 hover:border-white/25 hover:text-white'}`}>
              {sn(name)}
            </button>
          );
        })}
      </div>
    </div>
  );
}


// ── Formulari de targeta ──────────────────────────────────────────
function CardForm({ card, onChange, onRemove, idx, rosterProp }) {
  const ctxCF = useAdmin();
  rosterProp = rosterProp || ctxCF.roster;
  const roster = rosterProp.map(p => p.name);
  const sn = (n) => rosterProp.find(p => p.name === n)?.shirtName || n.split(' ')[0];
  return (
    <div className={`rounded-xl p-3 border space-y-2 ${card.color === 'red' ? 'bg-red-600/5 border-red-600/20' : 'bg-yellow-500/5 border-yellow-500/20'}`}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold text-gray-500">Targeta #{idx+1}</span>
        <button onClick={onRemove} className="text-gray-600 hover:text-red-400"><Trash2 className="w-3 h-3"/></button>
      </div>
      <div className="flex gap-2">
        <input value={card.time||''} onChange={e=>onChange({...card,time:e.target.value})}
          placeholder="Min (ex: 15:30)"
          className="w-24 bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none shrink-0"/>
        <div className="flex gap-1 flex-1">
          {['yellow','red'].map(color => (
            <button key={color} onClick={() => onChange({...card, color})}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                card.color === color
                  ? color === 'yellow' ? 'bg-yellow-500/20 border-yellow-500/40 text-yellow-300' : 'bg-red-600/20 border-red-600/40 text-red-400'
                  : 'border-white/10 text-gray-600 hover:text-white'}`}>
              {color === 'yellow' ? '🟨 Groga' : '🟥 Vermella'}
            </button>
          ))}
        </div>
      </div>
      <select value={card.player||''} onChange={e=>onChange({...card,player:e.target.value})}
        className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:border-[#E5C07B]/40 outline-none">
        <option value="">Jugador...</option>
        {roster.map(n=><option key={n} value={n}>{sn(n)}</option>)}
      </select>
    </div>
  );
}

// ── Formulari de gol ──────────────────────────────────────────────
// Porter i jugadors de camp d'un gol. Amb el minut i els canvis ja se sap
// qui hi era: es posen sols i només cal tocar-los si van ser uns altres.
function GoalLineup({ goal, onChange, subs, rosterProp }) {
  const roster = rosterProp.map(p => p.name);
  const sn = (n) => rosterProp.find(p => p.name === n)?.shirtName || n;
  const auto = lineupAt(subs, goal.time);
  const matchesAuto = auto && auto.goalkeeper === goal.goalkeeper && sameSet(auto.onPitch, goal.onPitch || []);

  useEffect(() => {
    if (!auto || goal._manual || matchesAuto) return;
    onChange({ ...goal, goalkeeper: auto.goalkeeper, onPitch: auto.onPitch });
  }, [goal.time, goal._manual, auto?.time, auto?.goalkeeper, auto?.onPitch.join('|')]);

  if (auto && !goal._manual) {
    return (
      <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-emerald-400">✓ Alineació del canvi de les {auto.time}</span>
          <button onClick={() => onChange({ ...goal, _manual: true })}
            className="text-[10px] text-gray-500 hover:text-white underline shrink-0">editar a mà</button>
        </div>
        <p className="text-[11px] text-gray-400 mt-1 leading-snug">
          🧤 {sn(auto.goalkeeper)} · {auto.onPitch.map(sn).join(', ')}
        </p>
      </div>
    );
  }

  const manual = (patch) => onChange({ ...goal, ...patch, _manual: true });
  return (
    <>
      {auto && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/25 bg-amber-500/5 px-3 py-2">
          <span className="text-[11px] text-amber-400">
            {matchesAuto ? 'Editada a mà, igual que la del canvi' : `Editada a mà: no és la del canvi de les ${auto.time}`}
          </span>
          <button onClick={() => onChange({ ...goal, _manual: false, goalkeeper: auto.goalkeeper, onPitch: auto.onPitch })}
            className="text-[10px] text-gray-400 hover:text-white underline shrink-0">↻ la del canvi</button>
        </div>
      )}
      {!auto && (
        <p className="text-[10px] text-gray-600">Posa el minut i els canvis, i l'alineació sortirà sola.</p>
      )}
      <select value={goal.goalkeeper || ''} onChange={e => manual({ goalkeeper: e.target.value })}
        className="w-full bg-[#1a1a1a] border border-emerald-500/20 rounded-lg px-2 py-2 text-sm text-white focus:border-emerald-500/40 outline-none">
        <option value="">Porter nostre...</option>
        {roster.map(n => <option key={n} value={n}>{sn(n)}</option>)}
      </select>
      <OnPitchSelector value={goal.onPitch || []} onChange={v => manual({ onPitch: v })}
        rosterProp={rosterProp} goalkeeper={goal.goalkeeper}/>
    </>
  );
}

function GoalForm({ goal, onChange, onRemove, idx, rosterProp, subs }) {
  const ctxGF = useAdmin();
  rosterProp = rosterProp || ctxGF.roster;
  const roster = rosterProp.map(p => p.name);
  const emptyPts = { assist: null, conduct: null, shot: null };
  const pts = goal.pts || emptyPts;

  return (
    <div className="bg-[#111] rounded-xl p-3 border border-white/8 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-gray-400">Gol #{idx+1}</span>
        <button onClick={onRemove} className="text-gray-600 hover:text-red-400 transition-colors"><Trash2 className="w-3.5 h-3.5"/></button>
      </div>
      <div className="flex gap-2">
        {['favor','contra'].map(t => (
          <button key={t} onClick={() => onChange({...goal, type: t})}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all ${goal.type===t ? (t==='favor'?'bg-emerald-500/20 border-emerald-500/40 text-emerald-400':'bg-[#C0392B]/20 border-[#C0392B]/40 text-[#C0392B]') : 'border-white/10 text-gray-600'}`}>
            {t==='favor'?'⚽ A favor':'❌ En contra'}
          </button>
        ))}
      </div>
      <input value={goal.time||''} onChange={e=>onChange({...goal,time:e.target.value})}
        placeholder="Minut (ex: 9:15)"
        className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none"/>
      {goal.type==='favor' ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            <select value={goal.scorer||''} onChange={e=>onChange({...goal,scorer:e.target.value})}
              className="bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-2 text-sm text-white focus:border-[#E5C07B]/40 outline-none">
              <option value="">Marcador...</option>
              {roster.map(n=><option key={n} value={n}>{n.split(' ')[0]}</option>)}
            </select>
            <select value={goal.assist||''} onChange={e=>onChange({...goal,assist:e.target.value||null})}
              className="bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-2 text-sm text-white focus:border-[#E5C07B]/40 outline-none">
              <option value="">Assist (opcio.)</option>
              {roster.map(n=><option key={n} value={n}>{n.split(' ')[0]}</option>)}
            </select>
          </div>
          <GoalLineup goal={goal} onChange={onChange} subs={subs} rosterProp={rosterProp}/>
          <PitchClickable points={pts}
            onChange={newPts => onChange({...goal, pts: newPts,
              shotPos:   newPts.shot    ? {x:newPts.shot.x,   y:newPts.shot.y}   : null,
              assistPos: newPts.assist  ? {x:newPts.assist.x, y:newPts.assist.y} : null,
              conductPos:newPts.conduct ? {x:newPts.conduct.x,y:newPts.conduct.y}: null,
              zone:      newPts.shot?.zone || newPts.conduct?.zone || '',
            })}/>
          <GoalClickable value={goal.goalPos||null} label="On entra a la porteria:"
            onChange={v=>onChange({...goal,goalPos:v})}/>
          <textarea value={goal.notes||''} onChange={e=>onChange({...goal,notes:e.target.value})}
            placeholder="Comentari del gol (opcional)" rows={2}
            className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none resize-none"/>
        </>
      ) : (
        <>
          <GoalLineup goal={goal} onChange={onChange} subs={subs} rosterProp={rosterProp}/>
          <textarea value={goal.notes||''} onChange={e=>onChange({...goal,notes:e.target.value})}
            placeholder="Comentari (opcional)" rows={2}
            className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none resize-none"/>
        </>
      )}
    </div>
  );
}

// ── Formulari de moment ───────────────────────────────────────────
const POST_COLOR = '#E8833A';   // xuts al pal

const MOMENT_TYPES = [
  { id: 'bona',    label: '👍 Bona'    },
  { id: 'dolenta', label: '👎 Dolenta' },
  { id: 'tactica', label: '🧠 Tàctica' },
  { id: 'clip',    label: '🎬 Clip'    },
];

// Selector de jugadors implicats: afegeix amb el desplegable, treu amb la ×
function PlayersPicker({ players = [], onChange, rosterProp }) {
  const ctx = useAdmin();
  const roster = rosterProp || ctx.roster;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {players.map(n => (
        <span key={n} className="flex items-center gap-1 bg-[#E5C07B]/15 border border-[#E5C07B]/30 rounded-full px-2 py-0.5 text-[10px] text-[#E5C07B]">
          {n}
          <button onClick={() => onChange(players.filter(x => x !== n))}
            className="text-[#E5C07B]/70 hover:text-red-400">×</button>
        </span>
      ))}
      <select value="" onChange={e => { if (e.target.value) onChange([...players, e.target.value]); }}
        className="bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1 text-[10px] text-gray-500 focus:border-[#E5C07B]/40 outline-none">
        <option value="">+ Jugador</option>
        {roster.filter(p => !players.includes(p.name)).map(p =>
          <option key={p.name} value={p.name}>{p.shirtName}</option>
        )}
      </select>
    </div>
  );
}

function MomentForm({ moment, onChange, onRemove, idx, rosterProp }) {
  return (
    <div className="bg-[#111] rounded-xl p-3 border border-white/8">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold text-gray-400">Moment #{idx+1}</span>
        <div className="flex items-center gap-2">
          <select value={moment.type || 'bona'} onChange={e => onChange({...moment, type: e.target.value})}
            className="bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1 text-[10px] text-gray-400 focus:border-[#E5C07B]/40 outline-none">
            {MOMENT_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
          <button onClick={onRemove} className="text-gray-600 hover:text-red-400"><Trash2 className="w-3.5 h-3.5"/></button>
        </div>
      </div>
      <div className="flex gap-2">
        <input value={moment.time||''} onChange={e=>onChange({...moment,time:e.target.value})}
          placeholder="Min" className="w-20 bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none shrink-0"/>
        <textarea value={moment.text||''} onChange={e=>onChange({...moment,text:e.target.value})}
          placeholder="Descriu el moment..." rows={2}
          className="flex-1 bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none resize-none"/>
      </div>
      <div className="mt-2">
        <PlayersPicker players={moment.players || []} rosterProp={rosterProp}
          onChange={pl => onChange({...moment, players: pl})}/>
      </div>
    </div>
  );
}

// ── Botó d'afegir (reutilitzable) ─────────────────────────────────
function AddBtn({ onClick, label, color = 'gold' }) {
  const cls = color === 'gold'
    ? 'bg-[#E5C07B]/10 border-[#E5C07B]/25 text-[#E5C07B] hover:bg-[#E5C07B]/20'
    : color === 'blue'
    ? 'bg-blue-500/10 border-blue-500/25 text-blue-400 hover:bg-blue-500/20'
    : color === 'red'
    ? 'bg-[#C0392B]/10 border-[#C0392B]/25 text-[#C0392B] hover:bg-[#C0392B]/20'
    : 'bg-white/5 border-white/15 text-gray-400 hover:bg-white/10';
  return (
    <button onClick={onClick}
      className={`flex items-center justify-center gap-1.5 px-3 py-2 border rounded-xl text-xs font-bold transition-all ${cls}`}>
      <Plus className="w-3 h-3"/>{label}
    </button>
  );
}

// Tot el que abans es revisava a mà després de cada partit
function reviewMatch(match, fieldN) {
  const out = [];
  const add = (level, text) => out.push({ level, text });
  const subs  = match.subs  || [];
  const goals = match.goals || [];
  const ACTIONS = [['shots', 'xut'], ['keyPasses', 'pas clau'], ['dribbles', 'regat'], ['defense', 'acció defensiva']];

  const times = [
    ...subs.map(s => ['canvi', s.time]),
    ...goals.map(g => ['gol', g.time]),
    ...(match.cards   || []).map(c => ['targeta', c.time]),
    ...(match.moments || []).map(m => ['moment', m.time]),
    ...ACTIONS.flatMap(([k, l]) => Object.values(match[k] || {}).flat().map(e => [l, e.time])),
  ];
  times.filter(([, t]) => !normTime(t))
    .forEach(([k, t]) => add('error', `Temps il·legible en un ${k}: "${t || '(buit)'}"`));
  const fixable = times.filter(([, t]) => normTime(t) && normTime(t) !== t);
  if (fixable.length) add('info', `${fixable.length} temps amb un format irregular (${
    fixable.slice(0, 3).map(([, t]) => `"${t}"`).join(', ')}${fixable.length > 3 ? '…' : ''}): es desaran com a MM:SS`);

  if (!subs.length) add('warn', 'Sense canvis: no hi haurà minuts per jugador ni alineació als gols');
  else {
    if (toSec(subs[0].time) !== 0) add('warn', `El primer canvi és al ${subs[0].time}, no al 00:00`);
    for (let i = 1; i < subs.length; i++)
      if (toSec(subs[i].time) < toSec(subs[i - 1].time))
        add('error', `Canvis desordenats: el ${subs[i].time} va darrere del ${subs[i - 1].time}`);
    subs.filter(s => !s._isBreak).forEach(s => {
      const field = (s.onPitch || []).filter(p => p !== s.goalkeeper);
      if (!s.goalkeeper) add('warn', `Canvi del ${s.time}: sense porter`);
      if ((s.onPitch || []).includes(s.goalkeeper)) add('error', `Canvi del ${s.time}: el porter també surt de camp`);
      if (field.length > fieldN) add('error', `Canvi del ${s.time}: ${field.length} de camp, el màxim és ${fieldN}`);
      else if (field.length < fieldN) add('warn', `Canvi del ${s.time}: ${field.length} de camp, en falta${fieldN - field.length > 1 ? 'n' : ''} ${fieldN - field.length}`);
    });
    const last = subs[subs.length - 1];
    if (last._isBreak) add('ok', `El partit acaba al ${normTime(last.time) || last.time}`);
    else add('warn', `Falta el final del partit: l'última alineació (${last.time}) no suma cap minut`);
  }

  const [rf, ra] = (match.result || '').split('-').map(x => parseInt(x, 10));
  const gf = goals.filter(g => g.type === 'favor').length;
  const ga = goals.filter(g => g.type === 'contra').length;
  if (Number.isFinite(rf) && Number.isFinite(ra)) {
    if (rf === gf && ra === ga) add('ok', `Els gols quadren amb el resultat (${gf}-${ga})`);
    else add('error', `El resultat diu ${rf}-${ra}, però hi ha ${gf} gol${gf === 1 ? '' : 's'} a favor i ${ga} en contra`);
  }

  let goalsOk = 0, goalsChecked = 0;
  goals.forEach(g => {
    const a = lineupAt(subs, g.time);
    if (!a) return;
    goalsChecked++;
    if (a.goalkeeper === g.goalkeeper && sameSet(a.onPitch, g.onPitch || [])) goalsOk++;
    else {
      // El cas típic: el gol anotat amb els que entren uns segons després
      const next = subs.find(s => !s._isBreak && toSec(s.time) > toSec(g.time));
      const withNext = next && sameSet(next.onPitch.filter(p => p !== next.goalkeeper), g.onPitch || []);
      add('warn', withNext
        ? `Gol del ${g.time}: té l'alineació que entra al ${next.time}, ${toSec(next.time) - toSec(g.time)} s després`
        : `Gol del ${g.time}: l'alineació no és la del canvi de les ${a.time}`);
    }
    if (g.type === 'favor') {
      if (g.scorer && !a.onPitch.includes(g.scorer)) add('warn', `Gol del ${g.time}: ${g.scorer} no era al camp`);
      if (g.assist && !a.onPitch.includes(g.assist)) add('warn', `Gol del ${g.time}: ${g.assist} (assistència) no era al camp`);
    }
  });
  if (goalsChecked && goalsOk === goalsChecked) add('ok', `Els ${goalsChecked} gols tenen l'alineació del moment`);

  let acts = 0, actsOk = 0;
  for (const [k, label] of ACTIONS)
    for (const [p, evs] of Object.entries(match[k] || {}))
      for (const e of evs) {
        const a = lineupAt(subs, e.time);
        if (!a) continue;
        acts++;
        if (a.onPitch.includes(p) || a.goalkeeper === p) actsOk++;
        else add('warn', `${label[0].toUpperCase() + label.slice(1)} del ${e.time}: ${p} no era al camp`);
      }
  if (acts && actsOk === acts) add('ok', `Les ${acts} accions són de gent que era al camp`);
  return out;
}

const REVIEW_STYLE = {
  error: { icon: '❌', cls: 'text-[#E06B5E]' },
  warn:  { icon: '⚠️', cls: 'text-amber-400' },
  info:  { icon: '🔧', cls: 'text-sky-400'   },
  ok:    { icon: '✅', cls: 'text-emerald-400' },
};

function ReviewPanel({ items }) {
  const errors = items.filter(i => i.level === 'error').length;
  const warns  = items.filter(i => i.level === 'warn').length;
  const order  = { error: 0, warn: 1, info: 2, ok: 3 };
  const head = errors ? `❌ ${errors} error${errors > 1 ? 's' : ''} per arreglar`
    : warns ? `⚠️ ${warns} avís${warns > 1 ? 'os' : ''} per revisar`
    : '✅ Tot quadra';
  return (
    <div className={`rounded-xl border p-4 ${errors ? 'bg-[#C0392B]/10 border-[#C0392B]/30'
      : warns ? 'bg-amber-500/5 border-amber-500/25' : 'bg-emerald-500/5 border-emerald-500/25'}`}>
      <p className="text-sm font-bold text-white mb-2">Revisió · {head}</p>
      <ul className="space-y-1">
        {[...items].sort((a, b) => order[a.level] - order[b.level]).map((it, i) => (
          <li key={i} className={`flex gap-2 text-[11px] leading-snug ${REVIEW_STYLE[it.level].cls}`}>
            <span className="shrink-0">{REVIEW_STYLE[it.level].icon}</span><span>{it.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Generadors de codi ────────────────────────────────────────────
// El que el formulari no sap editar (fotos, vídeo de Vimeo, minuts a mà…) es guarda a `_extra`
// i es torna a escriure tal com era: editar un partit no n'ha d'esborrar res
const MATCH_KEYS = new Set(['id', 'jornada', 'opponent', 'result', 'date', 'youtubeId', 'altVideos', 'vimeoId', 'cut', 'pauses',
  'videoOffset', 'idealMinutesPerPlayer', 'savesManual', 'shots', 'keyPasses', 'dribbles', 'defense', 'events', 'guestPlayers']);
const EVENT_KEYS = new Set(['substitutions', 'cards', 'goals', 'retransmissio']);
const GOAL_KEYS = new Set(['time', 'type', 'scorer', 'assist', 'goalkeeper', 'onPitch', 'shotPos', 'assistPos', 'conductPos', 'goalPos', 'zone', 'notes', 'pts']);
const MOMENT_KEYS = new Set(['time', 'type', 'text', 'players', 'videoUrl']);
const CARD_KEYS = new Set(['time', 'color', 'player']);
const extraOf = (obj, known) => Object.fromEntries(Object.entries(obj || {}).filter(([k, v]) => !known.has(k) && !k.startsWith('_') && v != null));
const extraInline = (extra) => Object.entries(extra || {}).map(([k, v]) => `, ${k}: ${JSON.stringify(v)}`).join('');
const extraLines = (extra, pad) => Object.entries(extra || {}).map(([k, v]) => `${pad}${k}: ${JSON.stringify(v)},\n`).join('');
const quoted = (t) => JSON.stringify(String(t || '').replace(/\s*[\r\n]+\s*/g, ' ').trim());

const T = (t) => normTime(t) || t;

function goalToCode(g) {
  const sp  = g.shotPos    ? `{ x: ${g.shotPos.x}, y: ${g.shotPos.y} }` : 'null';
  const ap  = g.assistPos  ? `{ x: ${g.assistPos.x}, y: ${g.assistPos.y} }` : 'null';
  const cp  = g.conductPos ? `{ x: ${g.conductPos.x}, y: ${g.conductPos.y} }` : 'null';
  const gp  = g.goalPos    ? `{ x: ${g.goalPos.x}, y: ${g.goalPos.y} }` : 'null';
  const onP = g.onPitch?.length ? `["${g.onPitch.join('","')}"]` : '[]';
  const notes = (g.notes ? `, notes: ${quoted(g.notes)}` : '') + extraInline(g._extra);
  const gk = g.goalkeeper ? `"${g.goalkeeper}"` : 'null';
  if (g.type === 'favor') {
    const ass = g.assist ? `"${g.assist}"` : 'null';
    return `      { time: "${T(g.time)}", type: "favor", scorer: "${g.scorer||''}", assist: ${ass}, goalkeeper: ${gk},
        zone: "${g.zone||''}", shotPos: ${sp}, assistPos: ${ap}, conductPos: ${cp}, goalPos: ${gp},
        onPitch: ${onP}${notes} },`;
  }
  return `      { time: "${T(g.time)}", type: "contra", goalkeeper: ${gk}, onPitch: ${onP}${notes} },`;
}

function subsToCode(subs) {
  if (!subs || subs.length === 0) return '';
  return subs.map(s => {
    // Sense _isBreak l'app llegeix el final com una alineació buida
    if (s._isBreak || !(s.onPitch || []).length)
      return `      { time: "${T(s.time)}", goalkeeper: ${s.goalkeeper ? `"${s.goalkeeper}"` : 'null'}, onPitch: [], _isBreak: true },`;
    const op = `["${s.onPitch.join('","')}"]`;
    const gk = s.goalkeeper ? `"${s.goalkeeper}"` : 'null';
    return `      { time: "${T(s.time)}", goalkeeper: ${gk}, onPitch: ${op} },`;
  }).join('\n');
}

function cardsToCode(cards) {
  if (!cards || cards.length === 0) return '';
  return cards.map(c => `      { time: "${T(c.time)}", color: "${c.color}", player: "${c.player}"${extraInline(c._extra)} },`).join('\n');
}

function eventMapToCode(map) {
  const entries = Object.entries(map || {}).filter(([, v]) => v && v.length > 0);
  if (entries.length === 0) return '{}';
  const inner = entries.map(([name, evs]) => {
    const evStrs = evs.map(ev => {
      if (ev.type) return `{ time: "${T(ev.time)}", type: "${ev.type}" }`;
      if (ev.onTarget === undefined) return `{ time: "${T(ev.time)}" }`;
      const pal = ev.post ? ', post: true' : '';
      return `{ time: "${T(ev.time)}", onTarget: ${ev.onTarget}${pal} }`;
    }).join(', ');
    return `"${name}": [${evStrs}]`;
  }).join(', ');
  return `{ ${inner} }`;
}

function buildMatchCode(match, originalId) {
  const ytId = match.youtubeUrl ? match.youtubeUrl.match(/(?:v=|youtu\.be\/)([^&?/]+)/)?.[1] : null;
  const goalsCode   = match.goals.map(goalToCode).join('\n');
  const subsCode    = subsToCode(match.subs || []);
  const cardsCode   = cardsToCode(match.cards || []);
  // Les aturades apuntades al mode partit també van a la crònica, amb el seu minut:
  // així es veuen les ocasions clares del rival
  const nomCurt = n => n.split(' ').slice(-1)[0];
  const jaHiEs = sv => match.moments.some(m => T(m.time) === T(sv.time) && /^Aturada d'en/.test(m.text || ''));
  const saveMoments = (match._saveLog || []).filter(sv => !jaHiEs(sv)).map(sv => ({
    time: sv.time, type: 'bona', text: `Aturada d'en ${nomCurt(sv.gk)}`, players: [sv.gk],
  }));
  const momentsCode = [...match.moments, ...saveMoments]
    .sort((x, y) => (toSec(x.time) ?? 0) - (toSec(y.time) ?? 0)).map(m => {
    const secs = Math.max(0, (toSec(m.time) ?? 0) + (match.videoOffset || 0) - 1);
    const ytUrl = ytId ? `"https://www.youtube.com/watch?v=${ytId}&t=${secs}s"` : m._videoUrl ? JSON.stringify(m._videoUrl) : 'null';
    const pls = (m.players || []).map(n => `"${n}"`).join(', ');
    return `      { time:"${T(m.time)}", type:"${m.type || 'bona'}", text:${quoted(m.text)}, players:[${pls}], videoUrl:${ytUrl}${extraInline(m._extra)} },`;
  }).join('\n');
  const savesCode = Object.keys(match.savesManual||{}).length > 0 || match._savesNoted
    ? `  savesManual: { ${Object.entries(match.savesManual).map(([n,v])=>`"${n}": ${v}`).join(', ')} },\n` : '';
  const shotsCode    = `  shots: ${eventMapToCode(match.shots || {})},\n`;
  const keyPassCode  = `  keyPasses: ${eventMapToCode(match.keyPasses || {})},\n`;
  const dribblesCode2 = `  dribbles: ${eventMapToCode(match.dribbles || {})},\n`;
  const defenseCode = Object.keys(match.defense || {}).length ? `  defense: ${eventMapToCode(match.defense)},\n` : '';
  const ytStr = ytId ? `"${ytId}"` : 'null';
  const ideal = match.idealMinutesPerPlayer ? match.idealMinutesPerPlayer : null;

  return `// ${match.jornada || 'Jornada ?'} · ${match.date || ''} · Real Tiesada ${match.result || ''} ${match.opponent || ''}
export default {
  id: "${originalId}",
  jornada: "${match.jornada || ''}",
  opponent: "${match.opponent || ''}",
  result: "${match.result || ''}",
  date: "${match.date || ''}",
  youtubeId: ${ytStr},
${(match.altVideos || []).length ? `  altVideos: ${JSON.stringify(match.altVideos.map(v => ({ youtubeId: v.youtubeId, label: v.label })))},
` : ''}
  vimeoId: ${match.vimeoId ? JSON.stringify(match.vimeoId) : 'null'},
${(match.guestPlayers || []).length ? `  guestPlayers: ${JSON.stringify(match.guestPlayers)},
` : ''}${extraLines(match._extra, '  ')}${match.cut ? `  cut: ${JSON.stringify(match.cut)},
` : ''}${(match.pauses || []).length ? `  pauses: ${JSON.stringify(match.pauses)},
` : ''}${match.videoOffset ? `  videoOffset: ${match.videoOffset},
` : ''}  idealMinutesPerPlayer: ${ideal},
${savesCode}${shotsCode}${keyPassCode}${dribblesCode2}${defenseCode}  events: {
    substitutions: [
${subsCode}
    ],
    cards: [
${cardsCode}
    ],
    goals: [
${goalsCode}
    ],
    retransmissio: [
${momentsCode}
    ],
${extraLines(match._eventsExtra, '    ')}  },
};
`;
}

// Identificador JS vàlid per a l'import: "j2-star-warros" → "j2StarWarros"
function importIdent(id) {
  const base = id.replace(/^s\d+-/, '')
    .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '')
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase());
  const ident = /^[0-9]/.test(base) ? `m${base}` : base;
  // Un import mal format trenca el build de tota la web: millor parar aquí
  if (!/^[A-Za-z_$][\w$]*$/.test(ident)) throw new Error(`Id de partit no vàlid: "${id}"`);
  return ident;
}

// Troba el `[` ... `]` de `matches:` comptant claudàtors, no fins al primer `]`
function findMatchesArray(src) {
  const m = src.match(/matches:\s*\[/);
  if (!m) return null;
  const open = m.index + m[0].length - 1;
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '[') depth++;
    else if (src[i] === ']' && --depth === 0) return { start: m.index, open, close: i };
  }
  return null;
}

// Afegeix l'import del partit nou i el posa a `matches` de l'índex de temporada.
function registerMatchInIndex(indexJs, id, matchesDirName) {
  const ident = importIdent(id);
  const file  = matchFileName(id);
  let out = indexJs;

  if (!new RegExp(`from ['"]\\./${matchesDirName}/${file.replace('.', '\\.')}['"]`).test(out)) {
    const importLine = `import ${ident} from './${matchesDirName}/${file}';`;
    const imports = [...out.matchAll(/^import .+;$/gm)];
    if (!imports.length) throw new Error('No he trobat cap import a l\'índex de temporada');
    const last = imports[imports.length - 1];
    const at = last.index + last[0].length;
    out = out.slice(0, at) + '\n' + importLine + out.slice(at);
  }

  const arr = findMatchesArray(out);
  if (!arr) throw new Error('No he trobat `matches: [...]` a l\'índex de temporada');
  const inner = out.slice(arr.open + 1, arr.close);
  // Temporades antigues (Split 1) tenen els partits escrits dins de l'índex:
  // afegir-hi un import trencaria el fitxer
  if (inner.includes('{')) throw new Error('Aquesta temporada té els partits dins de l\'índex: no s\'hi poden afegir des de l\'admin');
  if (new RegExp(`\\b${ident}\\b`).test(inner)) return out;
  const listed = inner.trim();
  const next = listed ? `${listed.replace(/,\s*$/, '')}, ${ident}` : ident;
  return out.slice(0, arr.start) + `matches: [${next}]` + out.slice(arr.close + 1);
}

function matchToForm(m) {
  const ytUrl = m.youtubeId ? `https://www.youtube.com/watch?v=${m.youtubeId}` : '';
  const goals = (m.events?.goals || []).map(g => ({
    type: g.type, time: g.time,
    scorer: g.scorer || '', assist: g.assist || null,
    goalkeeper: g.goalkeeper || '',
    onPitch: g.onPitch || [],
    shotPos: g.shotPos || null, assistPos: g.assistPos || null,
    conductPos: g.conductPos || null, goalPos: g.goalPos || null,
    zone: g.zone || '', notes: g.notes || '', _extra: extraOf(g, GOAL_KEYS),
    pts: { shot: g.shotPos?{...g.shotPos,zone:g.zone||''}:null, assist:g.assistPos?{...g.assistPos,zone:''}:null, conduct:g.conductPos?{...g.conductPos,zone:''}:null }
  }));
  const subs = (m.events?.substitutions || []).map(s => ({
    time: s.time, goalkeeper: s.goalkeeper || '', onPitch: s.onPitch || [],
    _isBreak: (s.onPitch || []).length === 0,
  }));
  const cards = (m.events?.cards || []).map(c => ({
    time: c.time, color: c.color || 'yellow', player: c.player || '', _extra: extraOf(c, CARD_KEYS),
  }));
  const moments = (m.events?.retransmissio || []).map(r => ({
    time: r.time, text: r.text, type: r.type || 'bona', players: r.players || [],
    _videoUrl: r.videoUrl || null, _extra: extraOf(r, MOMENT_KEYS),
  }));
  const savesManual = m.savesManual ? {...m.savesManual} : {};
  const shots    = m.shots     ? {...m.shots}     : {};
  const keyPasses = m.keyPasses ? {...m.keyPasses} : {};
  const dribbles  = m.dribbles  ? {...m.dribbles}  : {};
  const defense   = m.defense   ? {...m.defense}   : {};
  return {
    _id: m.id,
    _isEdit: true,
    jornada: m.jornada,
    opponent: m.opponent,
    date: m.date,
    result: m.result,
    youtubeUrl: ytUrl,
    altVideos: m.altVideos || [],
    cut: m.cut || null,
    pauses: m.pauses || [],
    videoOffset: m.videoOffset || 0,
    idealMinutesPerPlayer: m.idealMinutesPerPlayer ?? null,
    // Un gol desat amb una alineació diferent de la del canvi és una decisió
    // presa a mà: no s'ha de "corregir" sol en obrir el partit
    goals: goals.map(g => {
      const a = lineupAt(subs, g.time);
      const same = a && a.goalkeeper === g.goalkeeper && sameSet(a.onPitch, g.onPitch);
      return { ...g, _manual: g.onPitch.length > 0 && !same };
    }),
    subs, cards, moments, savesManual, shots, keyPasses, dribbles, defense,
    guestPlayers: m.guestPlayers || [],
    vimeoId: m.vimeoId || null,
    // `{}` vol dir «cap aturada»; si no hi és, les aturades es compten de la crònica
    _savesNoted: !!m.savesManual,
    _extra: extraOf(m, MATCH_KEYS),
    _eventsExtra: extraOf(m.events, EVENT_KEYS),
  };
}

const pushedForms = new Map();

// ── Pantalla de selecció ──────────────────────────────────────────
function MatchSelector({ onSelect, onNew }) {
  const { db } = useAdmin();
  const getRS = (f, a) => f > a ? 'text-emerald-400' : f < a ? 'text-[#C0392B]' : 'text-yellow-400';
  return (
    <div className="space-y-3">
      <button onClick={onNew}
        className="w-full py-3 border-2 border-dashed border-[#E5C07B]/30 rounded-xl text-[#E5C07B] font-bold text-sm hover:border-[#E5C07B]/60 hover:bg-[#E5C07B]/5 transition-all flex items-center justify-center gap-2">
        <Plus className="w-4 h-4"/> Nou Partit
      </button>
      <p className="text-xs text-gray-600 uppercase tracking-wider pt-2">Editar Partit Existent</p>
      {[...(db.matches || [])].reverse().map(m => {
        const [f, a] = m.result.split('-').map(s => parseInt(s.trim()));
        return (
          <button key={m.id} onClick={() => onSelect(m)}
            className="w-full flex items-center gap-3 bg-[#1a1a1a] hover:bg-[#222] border border-white/8 hover:border-white/20 rounded-xl p-3 transition-all text-left group">
            <div className={`font-black font-mono text-lg w-14 text-center shrink-0 ${getRS(f,a)}`}>{f}-{a}</div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-bold text-sm truncate">{m.opponent}</p>
              <p className="text-gray-600 text-xs">{m.jornada} · {m.date}</p>
            </div>
            <span className="text-gray-600 group-hover:text-[#E5C07B] text-xs transition-colors shrink-0">Editar →</span>
          </button>
        );
      })}
    </div>
  );
}

// ── Secció d'events per jugador (tirs / key passes / regats) ─────
// Una jugada apuntada d'un cop: estadística + entrada a la crònica
function QuickAction({ match, setMatch, rosterProp }) {
  const ctx = useAdmin();
  const roster = rosterProp || ctx.roster;
  const BLANK = { time:'', player:'', shot:false, onTarget:true, post:false, dribble:false, keyPass:false, keyPassBy:'', text:'', type:'bona' };
  const [a, setA] = useState(BLANK);
  const set = (patch) => setA(p => ({ ...p, ...patch }));

  const shirt = (n) => roster.find(p => p.name === n)?.shirtName || n;
  const canAdd = a.time && a.player && (a.shot || a.dribble || a.keyPass || a.text.trim());

  const add = () => {
    if (!canAdd) return;
    const push = (map, name, ev) => ({ ...map, [name]: [...(map[name] || []), ev] });
    setMatch(m => {
      const next = { ...m };
      if (a.shot) {
        const ev = { time: a.time, onTarget: a.post ? false : a.onTarget };
        if (a.post) ev.post = true;
        next.shots = push(m.shots || {}, a.player, ev);
      }
      if (a.dribble) next.dribbles  = push(m.dribbles || {},  a.player, { time: a.time });
      if (a.keyPass) next.keyPasses = push(m.keyPasses || {}, a.player, { time: a.time });
      if (a.keyPassBy) next.keyPasses = push(next.keyPasses || m.keyPasses || {}, a.keyPassBy, { time: a.time });
      if (a.text.trim()) {
        const players = [a.player, ...(a.keyPassBy ? [a.keyPassBy] : [])];
        const secs = (t) => { const [mi, se] = String(t || '0:0').split(':').map(Number); return (mi || 0) * 60 + (se || 0); };
        next.moments = [...(m.moments || []), { time: a.time, text: a.text.trim(), type: a.type, players }]
          .sort((x, y) => secs(x.time) - secs(y.time));
      }
      return next;
    });
    setA(BLANK);
  };

  const chip = (on, label, onClick, color = '#E5C07B') => (
    <button onClick={onClick}
      className="text-[10px] px-2.5 py-1 rounded-lg border font-bold transition-all"
      style={on
        ? { background: `${color}26`, borderColor: `${color}66`, color }
        : { background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.1)', color: '#6b7280' }}>
      {label}
    </button>
  );

  return (
    <div className="bg-[#111] rounded-xl p-3 border border-white/8 space-y-2.5">
      <div className="flex gap-2 flex-wrap items-center">
        <input value={a.time} onChange={e => set({ time: e.target.value })}
          placeholder="MM:SS"
          className="w-20 bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none font-mono shrink-0"/>
        <select value={a.player} onChange={e => set({ player: e.target.value })}
          className="bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:border-[#E5C07B]/40 outline-none">
          <option value="">Qui la fa...</option>
          {roster.map(p => <option key={p.name} value={p.name}>{p.shirtName}</option>)}
        </select>
        <select value={a.type} onChange={e => set({ type: e.target.value })}
          className="bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1.5 text-[10px] text-gray-400 focus:border-[#E5C07B]/40 outline-none">
          {MOMENT_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </div>

      <div className="flex gap-1.5 flex-wrap items-center">
        {chip(a.shot, '🎯 Xut', () => set({ shot: !a.shot }))}
        {a.shot && !a.post && chip(a.onTarget, a.onTarget ? 'a porta' : 'fora',
          () => set({ onTarget: !a.onTarget }), a.onTarget ? '#10B981' : '#C0392B')}
        {a.shot && chip(a.post, '◆ Al pal', () => set({ post: !a.post }), POST_COLOR)}
        {chip(a.dribble, '🪄 Regat', () => set({ dribble: !a.dribble }))}
        {chip(a.keyPass, '🔑 Pas clau', () => set({ keyPass: !a.keyPass }))}
        <span className="text-[10px] text-gray-700 ml-1">rep de:</span>
        <select value={a.keyPassBy} onChange={e => set({ keyPassBy: e.target.value })}
          className="bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1 text-[10px] text-gray-400 focus:border-[#E5C07B]/40 outline-none">
          <option value="">— ningú —</option>
          {roster.filter(p => p.name !== a.player).map(p =>
            <option key={p.name} value={p.name}>🔑 {p.shirtName}</option>
          )}
        </select>
      </div>

      <textarea value={a.text} onChange={e => set({ text: e.target.value })} rows={2}
        placeholder="Com ha anat? (si ho deixes buit, només compta com a estadística)"
        className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none resize-none"/>

      <div className="flex items-center gap-2">
        <button onClick={add} disabled={!canAdd}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${canAdd
            ? 'bg-[#E5C07B]/15 border-[#E5C07B]/30 text-[#E5C07B] hover:bg-[#E5C07B]/25'
            : 'bg-white/5 border-white/10 text-gray-700 cursor-not-allowed'}`}>
          + Apuntar
        </button>
        <span className="text-[10px] text-gray-700">
          {a.player ? shirt(a.player) : 'Tria minut i jugador'}
          {a.keyPassBy ? ` · pas clau de ${shirt(a.keyPassBy)}` : ''}
        </span>
      </div>
    </div>
  );
}

function PlayerEventSection({ title, hasOnTarget = false, data, onChange, linkedKeyPassData, onLinkedKeyPassChange, rosterProp }) {
  const ctxES = useAdmin();
  rosterProp = rosterProp || ctxES.roster;
  const roster = rosterProp;
  const [inputs, setInputs] = useState({});

  const getInp = (name) => inputs[name] || { time: '', onTarget: true, post: false, keyPassBy: '' };
  const setInp = (name, val) => setInputs(p => ({ ...p, [name]: val }));

  const addEvent = (name) => {
    const inp = getInp(name);
    if (!inp.time) return;
    const ev = hasOnTarget ? { time: inp.time, onTarget: inp.post ? false : inp.onTarget } : { time: inp.time };
    if (hasOnTarget && inp.post) ev.post = true;
    onChange({ ...data, [name]: [...(data[name] || []), ev] });
    if (linkedKeyPassData && onLinkedKeyPassChange && inp.keyPassBy) {
      onLinkedKeyPassChange({
        ...linkedKeyPassData,
        [inp.keyPassBy]: [...(linkedKeyPassData[inp.keyPassBy] || []), { time: inp.time }]
      });
    }
    setInp(name, { time: '', onTarget: true, post: false, keyPassBy: '' });
  };

  const removeEvent = (name, i) => {
    const evs = (data[name] || []).filter((_, j) => j !== i);
    if (evs.length === 0) { const { [name]: _, ...rest } = data; onChange(rest); }
    else onChange({ ...data, [name]: evs });
  };

  return (
    <div className="bg-[#111] rounded-xl p-3 border border-white/8 space-y-2">
      {roster.map(pl => {
        const inp = getInp(pl.name);
        const events = data[pl.name] || [];
        return (
          <div key={pl.name} className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] w-20 shrink-0 text-gray-400 font-bold">{pl.shirtName}</span>
              <input value={inp.time} onChange={e => setInp(pl.name, { ...inp, time: e.target.value })}
                placeholder="MM:SS" onKeyDown={e => e.key === 'Enter' && addEvent(pl.name)}
                className="w-16 bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1 text-xs text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none font-mono"/>
              {hasOnTarget && !inp.post && (
                <button onClick={() => setInp(pl.name, { ...inp, onTarget: !inp.onTarget })}
                  className={`text-[9px] px-2 py-1 rounded-lg border font-bold transition-all ${inp.onTarget ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400' : 'bg-[#C0392B]/20 border-[#C0392B]/40 text-[#C0392B]'}`}>
                  {inp.onTarget ? 'a porta' : 'fora'}
                </button>
              )}
              {hasOnTarget && (
                <button onClick={() => setInp(pl.name, { ...inp, post: !inp.post })}
                  className="text-[9px] px-2 py-1 rounded-lg border font-bold transition-all"
                  style={inp.post
                    ? { background: `${POST_COLOR}33`, borderColor: `${POST_COLOR}66`, color: POST_COLOR }
                    : { background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.1)', color: '#6b7280' }}>
                  ◆ pal
                </button>
              )}
              {linkedKeyPassData && onLinkedKeyPassChange && (
                <select value={inp.keyPassBy || ''} onChange={e => setInp(pl.name, { ...inp, keyPassBy: e.target.value })}
                  className="bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1 text-[9px] text-gray-400 focus:border-[#E5C07B]/40 outline-none">
                  <option value="">🔑 Sense pas</option>
                  {roster.filter(p => p.name !== pl.name).map(p =>
                    <option key={p.name} value={p.name}>{p.shirtName}</option>
                  )}
                </select>
              )}
              <button onClick={() => addEvent(pl.name)}
                className="w-6 h-6 rounded-lg bg-[#E5C07B]/15 border border-[#E5C07B]/30 text-[#E5C07B] flex items-center justify-center hover:bg-[#E5C07B]/25 transition-all shrink-0">
                <Plus className="w-3 h-3"/>
              </button>
            </div>
            {events.length > 0 && (
              <div className="flex flex-wrap gap-1 pl-22" style={{paddingLeft:'5.5rem'}}>
                {events.map((ev, i) => (
                  <span key={i} className="flex items-center gap-1 bg-[#1a1a1a] border border-white/8 rounded-md px-1.5 py-0.5 text-[9px]">
                    <span className="text-gray-300 font-mono">{ev.time}</span>
                    {hasOnTarget && <span className={ev.onTarget ? 'text-emerald-400' : 'text-[#C0392B]'}>{ev.onTarget ? '✓' : '✗'}</span>}
                    <button onClick={() => removeEvent(pl.name, i)} className="text-gray-600 hover:text-red-400 ml-0.5">×</button>
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Defensa: robatoris, recuperacions, talls, pressions, salvades i pèrdues perilloses ──
function DefenseSection({ data, onChange, rosterProp }) {
  const ctx = useAdmin();
  const roster = rosterProp || ctx.roster;
  const [inputs, setInputs] = useState({});
  const [guide, setGuide] = useState(false);
  const getInp = (name) => inputs[name] || { time: '', type: 'recAccio', press: '' };
  const setInp = (name, val) => setInputs(p => ({ ...p, [name]: val }));

  const addEvent = (name) => {
    const inp = getInp(name);
    if (!inp.time) return;
    const next = { ...data, [name]: [...(data[name] || []), { time: inp.time, type: inp.type }] };
    // recuperació amb pressió: es desen totes dues en un sol gest
    if (inp.press && DEFENSE_WITH_PRESS.includes(inp.type))
      next[inp.press] = [...(next[inp.press] || []), { time: inp.time, type: 'presio' }];
    onChange(next);
    setInp(name, { time: '', type: inp.type, press: '' });
  };
  const removeEvent = (name, i) => {
    const evs = (data[name] || []).filter((_, j) => j !== i);
    if (evs.length === 0) { const { [name]: _, ...rest } = data; onChange(rest); }
    else onChange({ ...data, [name]: evs });
  };

  return (
    <div className="bg-[#111] rounded-xl p-3 border border-white/8 space-y-2">
      <button onClick={() => setGuide(g => !g)} className="text-[10px] text-[#E5C07B] underline underline-offset-2">
        {guide ? 'Amagar els criteris' : 'Veure els criteris (com decidir)'}
      </button>
      {guide && (
        <div className="text-[10px] text-gray-400 space-y-1 bg-[#1a1a1a] rounded-lg p-2 border border-white/8">
          {DEFENSE_GUIDE.map((g, i) => <p key={i}>{i + 1}. {g}</p>)}
          <div className="pt-1 space-y-0.5">
            {DEFENSE_TYPES.map(t => <p key={t.key}><b style={{ color: t.color }}>{t.label}:</b> {t.hint}</p>)}
          </div>
        </div>
      )}
      {roster.map(pl => {
        const inp = getInp(pl.name);
        const events = data[pl.name] || [];
        return (
          <div key={pl.name} className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] w-20 shrink-0 text-gray-400 font-bold">{pl.shirtName}</span>
              <input value={inp.time} onChange={e => setInp(pl.name, { ...inp, time: e.target.value })}
                placeholder="MM:SS" onKeyDown={e => e.key === 'Enter' && addEvent(pl.name)}
                className="w-16 bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1 text-xs text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none font-mono"/>
              <select value={inp.type} onChange={e => setInp(pl.name, { ...inp, type: e.target.value })}
                className="bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1 text-[10px] text-gray-300 focus:border-[#E5C07B]/40 outline-none">
                {DEFENSE_TYPES.filter(t => !t.fora).map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
                <option disabled>──────────</option>
                {DEFENSE_TYPES.filter(t => t.fora).map(t => <option key={t.key} value={t.key}>{t.label} (a part)</option>)}
              </select>
              {DEFENSE_WITH_PRESS.includes(inp.type) && (
                <select value={inp.press || ''} onChange={e => setInp(pl.name, { ...inp, press: e.target.value })}
                  className="bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1 text-[9px] text-gray-400 focus:border-[#E5C07B]/40 outline-none">
                  <option value="">Sense pressió</option>
                  {roster.filter(p => p.name !== pl.name).map(p => <option key={p.name} value={p.name}>Pressió de {p.shirtName}</option>)}
                </select>
              )}
              <button onClick={() => addEvent(pl.name)}
                className="w-6 h-6 rounded-lg bg-[#E5C07B]/15 border border-[#E5C07B]/30 text-[#E5C07B] flex items-center justify-center hover:bg-[#E5C07B]/25 transition-all shrink-0">
                <Plus className="w-3 h-3"/>
              </button>
            </div>
            {events.length > 0 && (
              <div className="flex flex-wrap gap-1" style={{ paddingLeft: '5.5rem' }}>
                {events.map((ev, i) => {
                  const t = defenseType(ev.type);
                  return (
                    <span key={i} className="flex items-center gap-1 bg-[#1a1a1a] border border-white/8 rounded-md px-1.5 py-0.5 text-[9px]">
                      <span className="text-gray-300 font-mono">{ev.time}</span>
                      <span style={{ color: t?.color || '#9ca3af' }}>{t?.short || ev.type}</span>
                      <button onClick={() => removeEvent(pl.name, i)} className="text-gray-600 hover:text-red-400 ml-0.5">×</button>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Formulari complet ─────────────────────────────────────────────
function MatchForm({ match, setMatch, onPreview, onLive }) {
  const { roster, format } = useAdmin();
  const extRoster = buildExtRoster(roster, match.guestPlayers);
  const [newGuest, setNewGuest] = useState('');

  const addGuest = () => {
    const name = newGuest.trim();
    if (!name || (match.guestPlayers || []).includes(name)) return;
    setMatch(m => ({ ...m, guestPlayers: [...(m.guestPlayers || []), name] }));
    setNewGuest('');
  };

  const removeGuest = (name) => {
    setMatch(m => ({ ...m, guestPlayers: (m.guestPlayers || []).filter(n => n !== name) }));
  };

  const lastGK = () => {
    const subs = match.subs || [];
    for (let i = subs.length - 1; i >= 0; i--) {
      if (subs[i].goalkeeper) return subs[i].goalkeeper;
    }
    return '';
  };

  const updateSubs = (newSubs) => setMatch(m => ({...m, subs: newSubs}));
  const addGoal   = () => setMatch(m => ({...m, goals: [...m.goals, {type:'favor',time:'',scorer:'',assist:null,goalkeeper:'',onPitch:[],shotPos:null,assistPos:null,conductPos:null,goalPos:null,zone:'',notes:'',pts:{assist:null,conduct:null,shot:null}}]}));
  const addCard   = () => setMatch(m => ({...m, cards: [...(m.cards||[]), {time:'',color:'yellow',player:''}]}));
  const addMoment = () => setMatch(m => ({...m, moments: [...m.moments, {time:'',text:''}]}));

  const updateGoal   = (i, g) => setMatch(m => ({...m, goals:   m.goals.map((x,j)=>j===i?g:x)}));
  const updateCard   = (i, c) => setMatch(m => ({...m, cards:   (m.cards||[]).map((x,j)=>j===i?c:x)}));
  const updateMoment = (i, v) => setMatch(m => ({...m, moments: m.moments.map((x,j)=>j===i?v:x)}));

  const removeGoal   = (i) => setMatch(m => ({...m, goals:   m.goals.filter((_,j)=>j!==i)}));
  const removeCard   = (i) => setMatch(m => ({...m, cards:   (m.cards||[]).filter((_,j)=>j!==i)}));
  const removeMoment = (i) => setMatch(m => ({...m, moments: m.moments.filter((_,j)=>j!==i)}));

  const cards   = match.cards || [];
  const moments = match.moments || [];

  return (
    <>
      {/* Info bàsica */}
      <div className="bg-[#1a1a1a] rounded-xl border border-white/8 p-4 space-y-3">
        <p className="text-xs font-bold text-[#E5C07B]">📋 Informació bàsica</p>
        <div className="grid grid-cols-2 gap-2">
          <input value={match.jornada} onChange={e=>setMatch(m=>({...m,jornada:e.target.value}))} placeholder="Jornada 5"
            className="bg-[#111] border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none"/>
          <input value={match.date} onChange={e=>setMatch(m=>({...m,date:e.target.value}))} placeholder="24 Mar 2026"
            className="bg-[#111] border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none"/>
        </div>
        <input value={match.opponent} onChange={e=>setMatch(m=>({...m,opponent:e.target.value}))} placeholder="Nom del rival"
          className="w-full bg-[#111] border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none"/>
        <div className="grid grid-cols-2 gap-2">
          <input value={match.result} onChange={e=>setMatch(m=>({...m,result:e.target.value}))} placeholder="Resultat (ex: 3 - 2)"
            className="bg-[#111] border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none"/>
          <div className="relative">
            <input type="number" step="0.5" min="1" max={format.totalMinutes}
              value={match.idealMinutesPerPlayer ?? ''} onChange={e=>setMatch(m=>({...m,idealMinutesPerPlayer:parseFloat(e.target.value)||null}))}
              placeholder="Min ideals/jugador"
              className="w-full bg-[#111] border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none"/>
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-600">min ideal</span>
          </div>
        </div>
        <input value={match.youtubeUrl} onChange={e=>setMatch(m=>({...m,youtubeUrl:e.target.value}))} placeholder="URL YouTube (opcional)"
          className="w-full bg-[#111] border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none"/>
        <button onClick={onLive} disabled={!/(?:v=|youtu\.be\/)[^&?/]+/.test(match.youtubeUrl || '')}
          className="w-full py-3 rounded-xl text-sm font-black border transition-all bg-[#E5C07B]/10 border-[#E5C07B]/35 text-[#E5C07B] hover:bg-[#E5C07B]/20 disabled:opacity-35 disabled:cursor-not-allowed">
          🎬 Mode partit — apuntar mirant el vídeo
        </button>
      </div>

      {/* Jugadors convidats */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-[#E5C07B]">👤 Jugadors Convidats</p>
        <div className="bg-[#111] rounded-xl p-3 border border-white/8 space-y-2">
          <p className="text-[10px] text-gray-500">Afegeix jugadors que no estan a la plantilla (ex: Ivaniño). Apareixeran a tots els selectors.</p>
          <div className="flex gap-2">
            <input value={newGuest} onChange={e => setNewGuest(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addGuest()}
              placeholder="Nom del convidat"
              className="flex-1 bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none"/>
            <button onClick={addGuest}
              className="px-3 py-1.5 bg-[#E5C07B]/15 border border-[#E5C07B]/30 text-[#E5C07B] rounded-lg text-xs font-bold hover:bg-[#E5C07B]/25 transition-all">
              + Afegir
            </button>
          </div>
          {(match.guestPlayers || []).length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {(match.guestPlayers || []).map(name => (
                <span key={name} className="flex items-center gap-1 bg-purple-500/15 border border-purple-500/30 rounded-full px-2 py-0.5 text-[10px] text-purple-300">
                  {name}
                  <button onClick={() => removeGuest(name)} className="text-purple-400 hover:text-red-400 ml-0.5">×</button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Aturades */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-[#E5C07B]">🧤 Aturades per Porter</p>
        <div className="bg-[#111] rounded-xl p-3 border border-white/8 space-y-2">
          {roster.map(pl => {
            const hasSave = (match.savesManual||{})[pl.name] !== undefined;
            const isPorter = pl.position === 'Porter';
            if (!isPorter && !hasSave) return null;
            return (
              <div key={pl.name} className="flex items-center gap-3">
                <span className="text-xs w-28 shrink-0" style={{color: isPorter ? '#10B981' : '#E5C07B'}}>{pl.shirtName}</span>
                <input type="number" min="0" max="30"
                  value={(match.savesManual||{})[pl.name] ?? ''}
                  onChange={e => {
                    const v = parseInt(e.target.value);
                    const s = {...(match.savesManual||{})};
                    if (isNaN(v) || e.target.value === '') delete s[pl.name]; else s[pl.name] = v;
                    setMatch(m=>({...m, savesManual: s}));
                  }}
                  placeholder="0"
                  className="w-16 bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1.5 text-sm text-white text-center focus:border-emerald-500/40 outline-none"/>
                {!isPorter && <button onClick={() => { const s={...(match.savesManual||{})}; delete s[pl.name]; setMatch(m=>({...m,savesManual:s})); }} className="text-gray-700 hover:text-red-400 text-xs">✕</button>}
              </div>
            );
          }).filter(Boolean)}
          <select onChange={e => { if (!e.target.value) return; setMatch(m=>({...m,savesManual:{...(m.savesManual||{}),[e.target.value]:0}})); e.target.value=''; }}
            className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-gray-500 focus:border-emerald-500/40 outline-none mt-1">
            <option value="">+ Afegir jugador de camp que ha fet de porter...</option>
            {roster.filter(p => p.position !== 'Porter' && (match.savesManual||{})[p.name] === undefined).map(p => <option key={p.name} value={p.name}>{p.shirtName}</option>)}
          </select>
        </div>
      </div>

      {/* ── ACCIÓ RÀPIDA ── */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-[#E5C07B]">⚡ Acció</p>
        <p className="text-[10px] text-gray-600">
          Una jugada, un formulari: marca què ha passat i escriu-ho. Compta com a
          estadística <span className="text-gray-500">i</span> surt a la crònica del partit.
        </p>
        <QuickAction match={match} setMatch={setMatch} rosterProp={extRoster}/>
      </div>

      {/* ── TIRS ── */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-[#E5C07B]">🎯 Tirs</p>
        <p className="text-[10px] text-gray-600">Registra tirs per jugador. Toggle "a porta / fora" per cada tir.</p>
        <PlayerEventSection hasOnTarget
          data={match.shots || {}}
          onChange={v => setMatch(m => ({...m, shots: v}))}
          linkedKeyPassData={match.keyPasses || {}}
          onLinkedKeyPassChange={v => setMatch(m => ({...m, keyPasses: v}))}
          rosterProp={extRoster}/>
      </div>

      {/* ── KEY PASSES ── */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-[#E5C07B]">🔑 Key Passes</p>
        <p className="text-[10px] text-gray-600">Passes clau que generen ocasió de gol.</p>
        <PlayerEventSection
          data={match.keyPasses || {}}
          onChange={v => setMatch(m => ({...m, keyPasses: v}))}
          rosterProp={extRoster}/>
      </div>

      {/* ── REGATS ── */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-[#E5C07B]">🪄 Regats</p>
        <p className="text-[10px] text-gray-600">Regats completats amb èxit.</p>
        <PlayerEventSection
          data={match.dribbles || {}}
          onChange={v => setMatch(m => ({...m, dribbles: v}))}
          rosterProp={extRoster}/>
      </div>

      {/* ── DEFENSA ── */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-[#E5C07B]">🛡️ Defensa</p>
        <p className="text-[10px] text-gray-600">Robatoris, recuperacions, talls, pressions, salvades i pèrdues perilloses (la pèrdua, al jugador que perd la pilota).</p>
        <DefenseSection
          data={match.defense || {}}
          onChange={v => setMatch(m => ({...m, defense: v}))}
          rosterProp={extRoster}/>
      </div>

      {/* ── SUBSTITUCIONS ── */}
      <div className="space-y-3">
        <SubstitutionTimeline subs={match.subs || []} onChange={updateSubs} extraPlayers={match.guestPlayers || []} />
      </div>

      {/* ── TARGETES ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-[#E5C07B]">🟨 Targetes ({cards.length})</p>
          <AddBtn onClick={addCard} label="Afegir targeta"/>
        </div>
        {cards.map((c,i) => <CardForm key={i} card={c} idx={i} onChange={c=>updateCard(i,c)} onRemove={()=>removeCard(i)} rosterProp={extRoster}/>)}
        {cards.length > 0 && <AddBtn onClick={addCard} label="+ Targeta" color="gold"/>}
      </div>

      {/* ── GOLS ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-[#E5C07B]">⚽ Gols ({match.goals.length})</p>
          <AddBtn onClick={addGoal} label="Afegir gol"/>
        </div>
        {match.goals.map((g,i) => <GoalForm key={i} goal={g} idx={i} onChange={g=>updateGoal(i,g)} onRemove={()=>removeGoal(i)} rosterProp={extRoster} subs={match.subs || []}/>)}
        {/* Botó afegir al final */}
        <AddBtn onClick={addGoal} label="+ Gol" color="gold"/>
      </div>

      {/* ── MOMENTS ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-[#E5C07B]">📝 Moments ({moments.length})</p>
          <AddBtn onClick={addMoment} label="Afegir moment"/>
        </div>
        <p className="text-[11px] text-gray-600">Ordre cronològic. L'emoji s'assigna automàticament.</p>
        {moments.map((m,i) => <MomentForm key={i} moment={m} idx={i} rosterProp={extRoster} onChange={v=>updateMoment(i,v)} onRemove={()=>removeMoment(i)}/>)}
        {moments.length > 0 && <AddBtn onClick={addMoment} label="+ Moment" color="gold"/>}
      </div>

      <button onClick={onPreview}
        className="w-full py-3 bg-[#E5C07B] text-[#121212] font-black rounded-xl hover:bg-[#f0cc85] transition-all text-sm sticky bottom-4 shadow-xl shadow-black/50">
        Previsualitzar codi →
      </button>
    </>
  );
}

// ── Admin Panel principal ─────────────────────────────────────────
export default function AdminPanel({ onClose }) {
  const { db, format, season } = useSeason();
  const paths = SEASON_PATHS[season.id];

  const [token, setToken]           = useState(() => localStorage.getItem('gh_token') || '');
  const [tokenSaved, setTokenSaved] = useState(!!localStorage.getItem('gh_token'));
  const [screen, setScreen]         = useState('select');
  const [errorMsg, setErrorMsg]     = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [newId, setNewId]           = useState('');
  const [isEdit, setIsEdit]         = useState(false);
  const [copied, setCopied]         = useState(false);

  // Jornades del calendari que encara no tenen partit: el més probable és
  // que el nou partit sigui la primera d'aquestes.
  const pending = (db.calendar || []).filter(
    c => !(db.matches || []).some(m => m.jornada === c.jornada)
  );

  // Amb el format sabem quants minuts de camp hi ha per repartir
  const defaultIdeal = () => {
    const players = (db.roster || []).filter(p => p.status !== 'baixa').length || 1;
    return Math.round((format.totalMinutes * format.fieldPlayers) / players);
  };

  const emptyMatch = () => ({
    jornada: pending[0]?.jornada || '',
    opponent: pending[0]?.opponent || '',
    date: '', result: '', youtubeUrl: '', videoOffset: 0,
    idealMinutesPerPlayer: defaultIdeal(),
    goals: [], subs: [], cards: [], moments: [], savesManual: {}, shots: {}, keyPasses: {}, dribbles: {}, defense: {},
    guestPlayers: [],
  });
  const [match, setMatch] = useState(emptyMatch);

  const saveToken = () => { localStorage.setItem('gh_token', token); setTokenSaved(true); };

  // La web triga un parell de minuts a tenir el que s'acaba de pujar: tornar a editar el mateix
  // partit abans de recarregar ha de partir de l'última versió, no de la vella
  const handleSelectMatch = (m) => { setMatch(pushedForms.get(m.id) || matchToForm(m)); setIsEdit(true); setScreen('form'); };
  const handleNewMatch    = () => { setMatch(emptyMatch()); setIsEdit(false); setScreen('form'); };

  const makeId = () => {
    const jn = (match.jornada || '').match(/\d+/)?.[0] || ((db.matches || []).length + 1);
    const slug = (match.opponent || 'rival').toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').slice(0, 20)
      // tallar a 20 pot deixar un guió al final, i "j4GolaSeca-" no és JS vàlid
      .replace(/-+/g, '-').replace(/^-|-$/g, '') || 'rival';
    return `${season.id}-j${jn}-${slug}`;
  };

  const handlePreview = () => {
    // Sense resultat escrit, el treu dels gols apuntats (mode partit)
    let m = match;
    // Gols sense alineació (creats fora del formulari, p. ex. d'apuntamelo o
    // des del mode partit): la del canvi vigent. Els editats a mà no es toquen.
    const filled = (m.goals || []).map(g => {
      if (g._manual || (g.onPitch || []).length) return g;
      const a = lineupAt(m.subs, g.time);
      return a ? { ...g, goalkeeper: g.goalkeeper || a.goalkeeper, onPitch: a.onPitch } : g;
    });
    if (filled.some((g, i) => g !== m.goals[i])) m = { ...m, goals: filled };
    if (!(m.result || '').trim() && (m.goals || []).length) {
      const gf = m.goals.filter(g => g.type === 'favor').length;
      m = { ...m, result: `${gf} - ${m.goals.length - gf}` };
    }
    if (m !== match) setMatch(m);
    const id = isEdit ? m._id : makeId();
    setNewId(id);
    setGeneratedCode(buildMatchCode(m, id));
    setScreen('preview');
  };

  const handlePush = async () => {
    const errors = reviewMatch(match, format.fieldPlayers).filter(i => i.level === 'error');
    if (errors.length && !window.confirm(
      `La revisió ha trobat ${errors.length} error${errors.length > 1 ? 's' : ''}:\n\n` +
      errors.map(e => '• ' + e.text).join('\n') + '\n\nPujar igualment?')) return;
    setScreen('saving');
    try {
      const tk = token || localStorage.getItem('gh_token');
      if (!tk) throw new Error('Cal el token de GitHub');
      if (!paths) throw new Error(`No sé on desar els partits de la temporada ${season.id}`);

      const filePath = `${paths.matchesDir}/${matchFileName(newId)}`;
      const existing = await getFile(tk, filePath);
      await pushFile(tk, filePath, existing.sha, generatedCode,
        `${isEdit ? 'Edita' : 'Afegeix'} ${match.jornada} vs ${match.opponent}${isEdit ? '' : ` (${match.result})`}`);

      // Un partit nou també s'ha de registrar a l'índex de la temporada
      if (!isEdit) {
        const dirName = paths.matchesDir.split('/').pop();
        const idx = await getFile(tk, paths.indexPath);
        if (!idx.content) throw new Error(`No he trobat ${paths.indexPath}`);
        const updated = registerMatchInIndex(idx.content, newId, dirName);
        if (updated !== idx.content) {
          await pushFile(tk, paths.indexPath, idx.sha, updated,
            `Registra ${match.jornada} vs ${match.opponent} a la temporada`);
        }
      }
      try {
        localStorage.removeItem(`rt:live:${match._id || 'nou'}`);
        localStorage.removeItem(`rt:live:${match._id || 'nou'}:pos`);
      } catch { /* res */ }
      pushedForms.set(newId, { ...match, _id: newId, _isEdit: true });
      setScreen('done');
    } catch(e) { setErrorMsg(e.message); setScreen('error'); }
  };

  const backLabel = screen === 'form' ? 'select' : screen === 'preview' ? 'form' : null;

  const ctx = { db, format, season, roster: db.roster || [], fieldN: format.fieldPlayers };

  return (
   <AdminCtx.Provider value={ctx}>
    {screen === 'live' && (
      <LiveLogger match={match} setMatch={setMatch}
        roster={buildExtRoster(ctx.roster, match.guestPlayers)} fieldN={format.fieldPlayers}
        onExit={() => setScreen('form')} onReview={handlePreview}/>
    )}
    <div className="fixed inset-0 z-[300] bg-[#0d0d0d] overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-[#1a1a1a]/95 backdrop-blur-sm border-b border-white/8 px-4 py-3 flex items-center gap-3">
        {backLabel && (
          <button onClick={() => setScreen(backLabel)} className="text-gray-500 hover:text-white transition-colors">
            <ChevronLeft className="w-5 h-5"/>
          </button>
        )}
        <span className="text-[#E5C07B] font-black text-sm">
          🔧 Admin — {screen === 'select' ? 'Partits' : isEdit ? `Editant ${match.jornada}` : 'Nou Partit'}
        </span>
        <div className="ml-auto flex items-center gap-3">
          {tokenSaved && (
            <button onClick={() => { localStorage.removeItem('gh_token'); setTokenSaved(false); setToken(''); }}
              className="text-[10px] text-emerald-400 flex items-center gap-1 hover:text-yellow-400 transition-colors">
              <Check className="w-3 h-3"/>Token ✓ <span className="text-gray-600 ml-0.5">(canviar)</span>
            </button>
          )}
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center">
            <X className="w-4 h-4 text-gray-400"/>
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">

        {/* Token */}
        {!tokenSaved && (
          <div className="bg-[#1a1a1a] rounded-xl border border-[#E5C07B]/20 p-4">
            <p className="text-xs text-[#E5C07B] font-bold mb-2 flex items-center gap-1.5"><Github className="w-3.5 h-3.5"/> Token GitHub</p>
            <div className="flex gap-2">
              <input type="password" value={token} onChange={e=>setToken(e.target.value)} placeholder="ghp_..."
                className="flex-1 bg-[#111] border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-[#E5C07B]/40 outline-none font-mono"/>
              <button onClick={saveToken} className="px-4 py-2 bg-[#E5C07B]/15 border border-[#E5C07B]/30 text-[#E5C07B] rounded-lg text-xs font-bold hover:bg-[#E5C07B]/25 transition-all">Guardar</button>
            </div>
          </div>
        )}

        {screen === 'select'  && <MatchSelector onSelect={handleSelectMatch} onNew={handleNewMatch}/>}
        {screen === 'form'    && <MatchForm match={match} setMatch={setMatch} onPreview={handlePreview} onLive={() => setScreen('live')}/>}

        {screen === 'preview' && (
          <div className="space-y-4">
            <ReviewPanel items={reviewMatch(match, format.fieldPlayers)}/>
            {isEdit && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-400">
                ⚠️ Mode edició — reescriurà el fitxer del {match.jornada}
              </div>
            )}
            <div className="bg-[#111] rounded-xl border border-white/8 p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500 font-bold">Codi {isEdit ? 'actualitzat' : 'nou'}</p>
                <button onClick={async () => {
                    try { await navigator.clipboard.writeText(generatedCode); setCopied(true); setTimeout(()=>setCopied(false), 2000); }
                    catch { window.prompt('Copia el codi:', generatedCode); }
                  }}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold border bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10 transition-all">
                  {copied ? '✓ Copiat' : '📋 Copiar codi'}
                </button>
              </div>
              <pre className="text-[10px] text-[#E5C07B] overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">{generatedCode}</pre>
            </div>
            <div className="bg-[#1a1a1a] rounded-xl border border-[#E5C07B]/20 p-4">
              <p className="text-sm text-white font-bold">{match.jornada} vs {match.opponent} — {match.result}</p>
              <p className="text-xs text-gray-500">
                {match.goals.filter(g=>g.type==='favor').length}⚽ · {match.goals.filter(g=>g.type==='contra').length}❌ · {(match.cards||[]).length}🟨 · {match.moments.length} moments
              </p>
              <div className="mt-2 pt-2 border-t border-white/5 space-y-0.5">
                <p className="text-[10px] text-gray-600">
                  {season.label} · {format.label} · {format.fieldPlayers} de camp + porter
                </p>
                <p className="text-[10px] text-gray-600 font-mono">
                  ✎ {paths?.matchesDir}/{matchFileName(newId)}
                </p>
                {!isEdit && (
                  <p className="text-[10px] text-gray-600 font-mono">✎ {paths?.indexPath} (import + matches)</p>
                )}
              </div>
            </div>
            <button onClick={handlePush}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl transition-all flex items-center justify-center gap-2">
              <Github className="w-4 h-4"/> {isEdit ? 'Guardar canvis a GitHub' : 'Pujar a GitHub'} → deploy automàtic
            </button>
            <p className="text-[10px] text-gray-600 text-center">La web s'actualitzarà en ~2 minuts</p>
          </div>
        )}

        {screen === 'saving' && (
          <div className="flex flex-col items-center py-20 gap-4">
            <Loader className="w-10 h-10 text-[#E5C07B] animate-spin"/>
            <p className="text-white font-bold">{isEdit ? 'Actualitzant...' : 'Pujant...'}</p>
          </div>
        )}

        {screen === 'done' && (
          <div className="flex flex-col items-center py-20 gap-4">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <Check className="w-8 h-8 text-emerald-400"/>
            </div>
            <p className="text-white font-bold text-lg">Fet! ✅</p>
            <p className="text-gray-500 text-sm text-center">{isEdit ? 'Canvis guardats.' : 'Partit pujat.'} Web actualitzada en ~2 min.</p>
            <button onClick={() => setScreen('select')} className="px-6 py-2 bg-[#E5C07B]/15 border border-[#E5C07B]/30 text-[#E5C07B] rounded-xl text-sm font-bold">
              ← Tornar als partits
            </button>
          </div>
        )}

        {screen === 'error' && (
          <div className="flex flex-col items-center py-12 gap-4">
            <div className="w-16 h-16 rounded-full bg-[#C0392B]/20 flex items-center justify-center">
              <AlertCircle className="w-8 h-8 text-[#C0392B]"/>
            </div>
            <p className="text-white font-bold">Error</p>
            <p className="text-gray-500 text-sm text-center max-w-xs">{errorMsg}</p>
            {/* Encara que GitHub falli, el codi no s'ha de perdre */}
            <button onClick={async () => {
                try { await navigator.clipboard.writeText(generatedCode); setCopied(true); setTimeout(()=>setCopied(false), 2000); }
                catch { window.prompt('Copia el codi:', generatedCode); }
              }}
              className="px-4 py-2 bg-[#E5C07B]/15 border border-[#E5C07B]/30 text-[#E5C07B] rounded-lg text-sm font-bold">
              {copied ? '✓ Copiat' : '📋 Copiar el codi i desar-lo a mà'}
            </button>
            <p className="text-[10px] text-gray-600 font-mono text-center">
              → {paths?.matchesDir}/{matchFileName(newId)}
            </p>
            <div className="flex gap-3">
              <button onClick={()=>setScreen('preview')} className="px-4 py-2 bg-white/5 border border-white/10 text-white rounded-lg text-sm">← Tornar</button>
              {(errorMsg.includes('401') || errorMsg.includes('token')) && (
                <button onClick={()=>{localStorage.removeItem('gh_token');setTokenSaved(false);setScreen('form');}}
                  className="px-4 py-2 bg-[#E5C07B]/15 border border-[#E5C07B]/30 text-[#E5C07B] rounded-lg text-sm">
                  Canviar token
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
   </AdminCtx.Provider>
  );
}
