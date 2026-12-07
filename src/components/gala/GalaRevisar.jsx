import React, { useMemo, useState } from 'react';
import { Check, Play, Send } from 'lucide-react';
import { awardById } from '../../gala/premis.js';
import { REVIEW_AWARDS, reviewPool } from '../../gala/revisar.js';
import { clipFor } from '../../gala/clips.js';
import { sendFeedback } from '../../gala/api.js';
import ClipPlayer from './ClipPlayer.jsx';

const KEY = 'rt:gala:revisar';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

function Item({ n, item, active, onPlay, picked, onPick }) {
  const clip = clipFor(item.match, item.time);
  return (
    <li className={`rounded-2xl bg-[#1A1A1A] p-3 ring-1 ${picked ? 'ring-[#E5C07B]' : 'ring-white/10'}`}>
      {active ? (
        <ClipPlayer clip={clip} autoplay muted />
      ) : (
        <button type="button" onClick={onPlay} className="relative block w-full aspect-video rounded-2xl overflow-hidden bg-black">
          <img src={`https://i.ytimg.com/vi/${clip.youtubeId}/mqdefault.jpg`} alt="" loading="lazy" className="w-full h-full object-cover opacity-60" />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="w-14 h-14 rounded-full bg-black/60 flex items-center justify-center text-white"><Play className="w-6 h-6 ml-0.5" /></span>
          </span>
        </button>
      )}
      <div className="mt-2.5 flex items-center gap-3">
        <span className="w-8 text-center text-sm tabular-nums text-white/40">{n}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] text-white leading-snug">{item.title}</p>
          <p className="text-sm text-white/50">{item.label} · <span className="text-white/70">{item.tag}</span></p>
        </div>
        <button
          type="button"
          onClick={onPick}
          aria-pressed={picked}
          className={`shrink-0 min-w-[64px] min-h-[44px] px-3 rounded-xl text-sm font-medium flex items-center justify-center gap-1 ${
            picked ? 'bg-[#E5C07B] text-[#121212]' : 'bg-[#1E1E1E] text-white ring-1 ring-white/15'
          }`}
        >
          {picked ? <><Check className="w-4 h-4" /> Sí</> : 'Sí'}
        </button>
      </div>
    </li>
  );
}

export default function GalaRevisar() {
  const [tab, setTab] = useState(REVIEW_AWARDS[0]);
  const [active, setActive] = useState(null);
  const [state, setState] = useState(null);
  const pool = useMemo(() => reviewPool(tab), [tab]);
  const [picks, setPicks] = useState(() => {
    const saved = load();
    const out = {};
    for (const a of REVIEW_AWARDS) out[a] = saved[a] || reviewPool(a).filter((x) => x.chosen).map((x) => x.key);
    return out;
  });

  const mine = picks[tab] || [];
  const toggle = (key) => {
    const next = { ...picks, [tab]: mine.includes(key) ? mine.filter((k) => k !== key) : [...mine, key] };
    setPicks(next);
    localStorage.setItem(KEY, JSON.stringify(next));
    setState(null);
  };

  const send = async () => {
    setState('sending');
    const lines = pool.filter((x) => mine.includes(x.key)).map((x) => `${x.label} · ${x.title}`);
    try {
      await sendFeedback('Arnau Sentis', `Revisar · ${awardById(tab).name}`, lines.join('\n') || '(cap)');
      setState('ok');
    } catch {
      setState('error');
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 pt-6 pb-32">
      <h1 className="text-2xl font-semibold text-white">Revisar jugades</h1>
      <p className="mt-1 text-white/55">Mira-les i marca amb «Sí» les que han d'entrar. Quan acabis, envia.</p>

      <div className="mt-5 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#1E1E1E]">
        {REVIEW_AWARDS.map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => { setTab(a); setActive(null); setState(null); window.scrollTo(0, 0); }}
            className={`min-h-[44px] rounded-lg text-sm font-medium ${tab === a ? 'bg-[#121212] text-white' : 'text-white/55'}`}
          >
            {awardById(a).name} <span className="text-white/40">{reviewPool(a).length}</span>
          </button>
        ))}
      </div>

      <ol className="mt-5 space-y-3">
        {pool.map((item, i) => (
          <Item
            key={item.key}
            n={i + 1}
            item={item}
            active={active === item.key}
            onPlay={() => setActive(item.key)}
            picked={mine.includes(item.key)}
            onPick={() => toggle(item.key)}
          />
        ))}
      </ol>

      <div className="fixed inset-x-0 bottom-0 z-40 bg-[#121212]/95 backdrop-blur border-t border-white/10 px-4 py-3">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <p className="flex-1 text-sm text-white/70">
            {state === 'ok' ? 'Enviat. Gràcies!' : state === 'error' ? "No s'ha pogut enviar" : `${mine.length} marcades`}
          </p>
          <button
            type="button"
            onClick={send}
            disabled={state === 'sending'}
            className="min-h-[48px] px-5 rounded-xl bg-[#E5C07B] disabled:opacity-50 text-[#121212] font-semibold flex items-center gap-2"
          >
            <Send className="w-4 h-4" /> {state === 'sending' ? 'Enviant…' : 'Enviar'}
          </button>
        </div>
      </div>
    </div>
  );
}
