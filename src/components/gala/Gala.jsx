import React, { useEffect, useState } from 'react';
import { MessageCircle, RotateCcw, X, Send } from 'lucide-react';
import GalaHome from './GalaHome.jsx';
import GalaVota from './GalaVota.jsx';
import GalaEscenari from './GalaEscenari.jsx';
import GalaSobre from './GalaSobre.jsx';
import { VOTERS } from '../../gala/premis.js';
import { isProva, savedCode, saveCode, sendFeedback } from '../../gala/api.js';
import { seedProva, provaCode, clearVotesOf } from '../../gala/mock.js';
import { goTo } from '../../router.js';

const PAGES = { home: GalaHome, vota: GalaVota, escenari: GalaEscenari, sobre: GalaSobre };
const PAGE_LABEL = { home: 'Inici', vota: 'Votar', escenari: 'Escenari', sobre: 'Sobre del presentador' };

function screenName(page) {
  const h = document.querySelector('h1, h2')?.textContent?.trim();
  return [PAGE_LABEL[page] || page, h].filter(Boolean).join(' · ').slice(0, 120);
}

function Feedback({ page, who }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [state, setState] = useState(null);

  const submit = async () => {
    if (!text.trim()) return;
    setState('sending');
    try {
      await sendFeedback(who || null, screenName(page), text.trim());
      setText('');
      setState('ok');
      setTimeout(() => { setOpen(false); setState(null); }, 1400);
    } catch {
      setState('error');
    }
  };

  if (!open) return (
    <button type="button" onClick={() => setOpen(true)}
      className="fixed bottom-5 right-5 z-[60] min-h-[48px] px-4 rounded-full bg-[#E5C07B] text-[#121212] font-semibold shadow-lg shadow-black/40 flex items-center gap-2">
      <MessageCircle className="w-5 h-5" /> Comentar
    </button>
  );

  return (
    <div className="fixed inset-0 z-[70] bg-black/60 flex items-end sm:items-center justify-center p-3" onClick={() => setOpen(false)}>
      <div className="w-full max-w-md bg-[#1E1E1E] rounded-2xl p-5" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-lg font-semibold text-white">Què canviaries?</h3>
          <button type="button" onClick={() => setOpen(false)} aria-label="Tancar" className="w-11 h-11 flex items-center justify-center text-white/50"><X className="w-5 h-5" /></button>
        </div>
        <p className="text-sm text-white/50 mb-3">Sobre aquesta pantalla: {screenName(page)}</p>
        <textarea value={text} onChange={e => setText(e.target.value)} rows={4} autoFocus maxLength={1000}
          placeholder="Ex.: el vídeo tarda molt a sortir"
          className="w-full rounded-xl bg-[#121212] border border-white/10 p-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#E5C07B]/60" />
        <button type="button" onClick={submit} disabled={!text.trim() || state === 'sending'}
          className="mt-3 w-full min-h-[48px] rounded-xl bg-[#E5C07B] disabled:opacity-40 text-[#121212] font-semibold flex items-center justify-center gap-2">
          <Send className="w-4 h-4" /> {state === 'ok' ? 'Gràcies!' : state === 'sending' ? 'Enviant…' : 'Enviar'}
        </button>
        {state === 'error' && <p className="mt-2 text-sm text-[#e57373]">No s'ha pogut enviar. Torna-ho a provar.</p>}
      </div>
    </div>
  );
}

function ProvaBar({ who, onWho }) {
  const reset = () => { seedProva(); sessionStorage.removeItem('rt:gala:stage_step'); window.location.reload(); };
  const exit = () => { saveCode(null); sessionStorage.removeItem('rt:gala:prova'); sessionStorage.removeItem('rt:gala:stage_step'); goTo('/gala'); window.location.reload(); };
  return (
    <div className="sticky top-0 z-[55] bg-[#C0392B] text-white text-sm px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="font-semibold">Versió de prova</span>
      <span className="text-white/80">Vots inventats · codi d'admin: ADMIN</span>
      <label className="flex items-center gap-1.5 ml-auto">
        <span className="text-white/80">Sóc</span>
        <select value={who || ''} onChange={e => onWho(e.target.value)}
          className="bg-black/25 rounded-lg px-2 py-1.5 text-white">
          <option value="">—</option>
          {VOTERS.map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <button type="button" onClick={reset} className="min-h-[36px] px-2 flex items-center gap-1 text-white/90"><RotateCcw className="w-4 h-4" /> Reiniciar</button>
      <button type="button" onClick={exit} className="min-h-[36px] px-2 text-white/70 underline">Sortir</button>
    </div>
  );
}

const whoFromCode = () => VOTERS.find(n => provaCode(n) === savedCode()) || '';

export default function Gala({ page }) {
  const [, force] = useState(0);
  const [who, setWho] = useState(whoFromCode);

  useEffect(() => {
    if (page !== 'prova') return;
    sessionStorage.removeItem('rt:gala:stage_step');
    sessionStorage.setItem('rt:gala:prova', '1');
    seedProva();
    saveCode(null);
    setWho('');
    goTo('/gala');
    force(x => x + 1);
  }, [page]);

  const prova = isProva();
  const onWho = (name) => { if (name) clearVotesOf(name); saveCode(name ? provaCode(name) : null); setWho(name); };
  const Page = PAGES[page] || GalaHome;

  return (
    <div className="min-h-screen bg-[#121212] text-[#E2E8F0] font-sans antialiased">
      {prova && <ProvaBar who={who} onWho={onWho} />}
      <Page key={prova ? who : undefined} />
      {prova && <Feedback page={page} who={who} />}
    </div>
  );
}
