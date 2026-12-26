// ── El rellotge del partit ────────────────────────────────────────
// Un de sol per a tot: si hi ha vídeo, el minut és el del vídeo; si no n'hi ha,
// un cronòmetre que s'engega, s'atura i es pot posar a l'hora escrivint-la.
import { useEffect, useRef, useState, useCallback } from 'react';

export const ytIdOf = (url) => url?.match(/(?:v=|youtu\.be\/|embed\/)([^&?/]+)/)?.[1] || null;

let ytApi = null;
function loadYouTube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!ytApi) ytApi = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(s);
  });
  return ytApi;
}

const store = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ple */ } };
const read = (k) => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };

export function useRellotge(ytId, posKey, wrapRef) {
  const player = useRef(null);
  const crono = useRef({ at: 0, since: null });   // sense vídeo: segons acumulats i des de quan corre
  const target = useRef(null);
  const last = useRef(0);
  const [vt, setVt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [dur, setDur] = useState(0);
  const [rate, setRateState] = useState(1);
  const [ready, setReady] = useState(false);

  const real = useCallback(() => {
    if (ytId) return player.current?.getCurrentTime?.() ?? last.current;
    const c = crono.current;
    return c.at + (c.since ? (Date.now() - c.since) / 1000 : 0);
  }, [ytId]);
  // YouTube triga a aplicar un salt: mentrestant, l'hora bona és on s'ha demanat anar
  const time = useCallback(() => (target.current?.until > Date.now() ? target.current.t : real()), [real]);

  useEffect(() => {
    const start = Math.floor(read(posKey));
    last.current = start;
    let dead = false;
    if (ytId) loadYouTube().then((YT) => {
      if (dead || !wrapRef.current) return;
      const el = document.createElement('div');
      wrapRef.current.appendChild(el);
      player.current = new YT.Player(el, {
        videoId: ytId, width: '100%', height: '100%',
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, start },
        events: { onReady: () => !dead && setReady(true), onStateChange: (e) => setPlaying(e.data === 1) },
      });
    });
    else { crono.current = { at: start, since: null }; setVt(start); }
    let ticks = 0;
    const iv = setInterval(() => {
      const t = real();
      last.current = t;
      setVt(target.current?.until > Date.now() ? target.current.t : t);
      const d = player.current?.getDuration?.() || 0;
      if (d) setDur(d);
      if (++ticks % 10 === 0 && t > 0) store(posKey, String(t));
    }, 200);
    return () => {
      dead = true; clearInterval(iv); setReady(false);
      if (last.current > 0) store(posKey, String(last.current));
      try { player.current?.destroy(); } catch { /* ja no hi és */ }
      player.current = null;
      if (wrapRef.current) wrapRef.current.innerHTML = '';
    };
  }, [ytId, posKey]);

  const seekTo = useCallback((s) => {
    const t = Math.max(0, s);
    if (ytId) { target.current = { t, until: Date.now() + 1000 }; player.current?.seekTo?.(t, true); }
    else crono.current = { at: t, since: crono.current.since ? Date.now() : null };
    setVt(t);
  }, [ytId]);
  const seek = useCallback((d) => seekTo(time() + d), [seekTo, time]);
  const play = useCallback(() => {
    if (ytId) return player.current?.playVideo?.();
    if (!crono.current.since) crono.current.since = Date.now();
    setPlaying(true);
  }, [ytId]);
  const pause = useCallback(() => {
    if (ytId) return player.current?.pauseVideo?.();
    crono.current = { at: real(), since: null };
    setPlaying(false);
  }, [ytId, real]);
  const setRate = useCallback((r) => { player.current?.setPlaybackRate?.(r); setRateState(r); }, []);

  return { ready, vt, dur, playing, rate, setRate, time, seekTo, seek, play, pause, toggle: () => (playing ? pause() : play()) };
}
