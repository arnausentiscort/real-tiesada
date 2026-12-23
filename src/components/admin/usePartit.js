// ── L'estat d'un partit obert ─────────────────────────────────────
// Desfer/refer tot, i un esborrany que es desa sol a cada canvi: tancar la
// pestanya, quedar-se sense bateria o que GitHub falli no fa perdre res.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { codeOf, syncGoals } from './model.js';

export const draftKey = (id) => `rt:live:${id || 'nou'}`;
export const readDraft = (id) => {
  try { const d = JSON.parse(localStorage.getItem(draftKey(id)) || 'null'); return d?.match ? d : null; } catch { return null; }
};
export const dropDraft = (id) => {
  try { localStorage.removeItem(draftKey(id)); localStorage.removeItem(`${draftKey(id)}:pos`); } catch { /* res */ }
};

const MAX = 200;

export function usePartit(base, initial) {
  const [h, setH] = useState({ past: [], now: initial || base, next: [], label: null });
  const [toast, setToast] = useState(null);
  const [savedAt, setSavedAt] = useState(null);   // hora, o 'error'
  const id = base._id;
  const baseCode = useMemo(() => codeOf(base), [base]);
  const dirty = useMemo(() => codeOf(h.now) !== baseCode, [h.now, baseCode]);

  // `group`: escriure en un camp és un sol pas per desfer, no un per lletra
  const edit = useCallback((fn, label = 'Canvi', group = null) => {
    setH(s => {
      const now = syncGoals(typeof fn === 'function' ? fn(s.now) : fn);
      if (now === s.now) return s;
      const same = group && s.group === group && Date.now() - s.at < 2500;
      return { past: same ? s.past : [...s.past, { m: s.now, label }].slice(-MAX), now, next: [], group, at: Date.now() };
    });
  }, []);
  const undo = useCallback(() => setH(s => {
    if (!s.past.length) return s;
    const last = s.past[s.past.length - 1];
    setToast({ text: `Desfet: ${last.label}`, redo: true, id: Date.now() });
    return { past: s.past.slice(0, -1), now: last.m, next: [{ m: s.now, label: last.label }, ...s.next] };
  }), []);
  const redo = useCallback(() => setH(s => {
    if (!s.next.length) return s;
    const [n, ...rest] = s.next;
    setToast({ text: `Refet: ${n.label}`, id: Date.now() });
    return { past: [...s.past, { m: s.now, label: n.label }], now: n.m, next: rest };
  }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  // Esborrany: a cada canvi, i un últim cop si la pàgina s'amaga o es tanca
  const pending = useRef(null);
  const flush = useCallback(() => {
    const job = pending.current;
    if (!job) return;
    pending.current = null;
    try {
      if (!job.dirty) { localStorage.removeItem(draftKey(id)); setSavedAt(null); return; }
      const at = Date.now();
      localStorage.setItem(draftKey(id), JSON.stringify({ v: 2, at, match: job.m, base: baseCode }));
      setSavedAt(at);
    } catch { setSavedAt('error'); }
  }, [id, baseCode]);
  const intacte = !h.past.length && !h.next.length;   // obrir i mirar no és començar res
  useEffect(() => {
    if (intacte) return;
    pending.current = { m: h.now, dirty };
    const t = setTimeout(flush, 200);
    return () => clearTimeout(t);
  }, [h.now, dirty, intacte, flush]);
  useEffect(() => {
    const now = () => flush();
    window.addEventListener('pagehide', now);
    document.addEventListener('visibilitychange', now);
    return () => { now(); window.removeEventListener('pagehide', now); document.removeEventListener('visibilitychange', now); };
  }, [flush]);

  return { match: h.now, edit, undo, redo, canUndo: h.past.length > 0, canRedo: h.next.length > 0, nextUndo: h.past[h.past.length - 1]?.label, dirty, savedAt, toast, say: (text) => setToast({ text, id: Date.now() }) };
}
