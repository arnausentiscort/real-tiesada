// Última mirada: què canvia, què no quadra, i pujar
import React, { useState } from 'react';
import { Check, CircleAlert, TriangleAlert, Loader } from 'lucide-react';
import { diffForms, SEASON_PATHS, matchFileName } from './model.js';
import { PROVA, token } from './repo.js';
import { Btn, inputCls } from './kit.jsx';

export default function Pujar({ base, match, isNew, dirty, checks, code, id, seasonId, state, onPush, onGo, onUseRemote, onList }) {
  const [tk, setTk] = useState('');
  const [hasTk, setHasTk] = useState(PROVA || !!token.get());
  const [copied, setCopied] = useState(false);
  const errors = checks.filter(c => c.level === 'error'), warns = checks.filter(c => c.level === 'warn'), oks = checks.filter(c => c.level === 'ok');
  const diff = diffForms(base, match), perd = diff.filter(d => d.perd);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt('Copia el codi:', code); }
  };
  const Fila = ({ c, Icon, cls }) => {
    const t = c.text.match(/\d{2,3}:\d{2}/)?.[0];
    return <li className="flex items-start gap-3 py-3 border-t border-ratlla"><Icon className={`w-5 h-5 mt-0.5 shrink-0 ${cls}`}/><span className="flex-1 leading-snug">{c.text}</span>
      {t && c.level !== 'ok' && <button type="button" onClick={() => onGo(t)} className="-my-2.5 min-h-[44px] px-2 font-semibold text-gold hover:underline underline-offset-4 whitespace-nowrap">Anar-hi</button>}</li>;
  };

  if (state.kind === 'fet') return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <span className="inline-flex w-16 h-16 rounded-full bg-gold text-ink-950 items-center justify-center"><Check className="w-8 h-8" strokeWidth={3}/></span>
      <h2 className="font-display font-bold text-5xl leading-none mt-6">{PROVA ? 'Provat' : 'Pujat'}</h2>
      <p className="text-sorra text-lg mt-3">{PROVA ? 'És el mode de prova: no s\'ha tocat res de la web. A la de debò, ara estaria publicat.' : 'La web tindrà el partit al dia d\'aquí a un parell de minuts.'}</p>
      <Btn className="mt-8" onClick={onList}>Tornar als partits</Btn>
    </div>
  );
  const pushing = state.kind === 'pujant';
  return (
    <div className="max-w-3xl mx-auto px-4 lg:px-8 py-6 lg:py-10 space-y-8">
      <section>
        <h2 className="font-display font-bold text-4xl leading-none">{isNew ? 'Partit nou' : dirty ? 'Què canvia' : 'No hi ha res per pujar'}</h2>
        <p className="text-[17px] text-sorra mt-2.5 leading-relaxed">{!isNew && !dirty ? 'El que veus és igual que el que hi ha a la web.' : diff.filter(d => !d.perd).map(d => d.text).join(', ') || 'Retocs en coses que ja hi eren'}{(isNew || dirty) && '.'}</p>
        {perd.length > 0 && <p className="mt-3 text-[17px] text-garnet-clar flex gap-2.5"><TriangleAlert className="w-5 h-5 mt-1 shrink-0"/>Se'n treu: {perd.map(d => d.text).join(', ')}. Mira que sigui volgut.</p>}
      </section>

      <section>
        <h3 className="font-display font-bold text-2xl leading-none pb-3">{errors.length ? `${errors.length} ${errors.length === 1 ? 'cosa no quadra' : 'coses no quadren'}` : warns.length ? `${warns.length} ${warns.length === 1 ? 'cosa per mirar' : 'coses per mirar'}` : 'Tot quadra'}</h3>
        <ul>
          {errors.map((c, i) => <Fila key={`e${i}`} c={c} Icon={CircleAlert} cls="text-garnet-clar"/>)}
          {warns.map((c, i) => <Fila key={`w${i}`} c={c} Icon={TriangleAlert} cls="text-gold"/>)}
          {oks.map((c, i) => <Fila key={`o${i}`} c={c} Icon={Check} cls="text-pols"/>)}
        </ul>
      </section>

      {state.kind === 'canviat' && <section className="rounded-lg bg-garnet/15 p-5 space-y-4">
        <p className="text-[17px] leading-snug"><b>Aquest partit ha canviat a GitHub des que el vas obrir</b> (un «importar», o l'altre ordinador). Si puges, el que hi ha allà es perd.</p>
        <div className="flex flex-wrap gap-2"><Btn onClick={onUseRemote}>Quedar-me el de GitHub</Btn><Btn tone="bad" onClick={() => onPush(true)}>Pujar el meu igualment</Btn></div>
      </section>}
      {state.kind === 'error' && <section className="rounded-lg bg-garnet/15 p-5 space-y-3">
        <p className="text-[17px]"><b>No s'ha pogut pujar.</b> El que has apuntat segueix desat en aquest ordinador.</p><p className="text-[15px] text-sorra break-words">{state.msg}</p>
        {/401|credential|token/i.test(state.msg) && <Btn onClick={() => { token.set(''); setHasTk(false); }}>Canviar el token</Btn>}
      </section>}

      {!hasTk && <form className="space-y-2" onSubmit={e => { e.preventDefault(); token.set(tk.trim()); setHasTk(true); }}>
        <label className="block text-[15px] text-sorra" htmlFor="gh">Token de GitHub, només el primer cop</label>
        <div className="flex gap-2"><input id="gh" type="password" value={tk} onChange={e => setTk(e.target.value)} className={inputCls}/><Btn type="submit" disabled={!tk.trim()}>Desar</Btn></div></form>}

      <div className="sticky bottom-0 bg-ink-900 py-4 border-t border-ratlla flex flex-wrap items-center gap-2">
        {state.kind !== 'canviat' && <Btn tone={errors.length ? 'bad' : 'gold'} className="min-h-[52px] px-7 text-[17px] flex-1 sm:flex-none" disabled={pushing || !hasTk || (!isNew && !dirty)} onClick={() => onPush(false)}>
          {pushing ? <><Loader className="w-5 h-5 animate-spin motion-reduce:animate-none"/>Pujant</> : errors.length ? 'Pujar tal com està' : PROVA ? 'Pujar (de prova)' : 'Pujar a la web'}</Btn>}
        <Btn tone="bare" onClick={copy}>{copied ? 'Copiat' : 'Copiar el fitxer'}</Btn>
      </div>
      <details><summary className="min-h-[44px] flex items-center cursor-pointer text-[15px] text-pols hover:text-crema">Veure el fitxer ({SEASON_PATHS[seasonId]?.matchesDir}/{matchFileName(id)})</summary>
        <pre className="text-[13px] text-sorra whitespace-pre-wrap max-h-96 overflow-y-auto bg-ink-950 rounded-lg p-4">{code}</pre>
        {!PROVA && token.get() && <Btn tone="bare" className="mt-2 px-0" onClick={() => { token.set(''); setHasTk(false); }}>Canviar el token de GitHub</Btn>}</details>
    </div>
  );
}
