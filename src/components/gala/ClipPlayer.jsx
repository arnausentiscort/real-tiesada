import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Play, Pause, RotateCcw, Maximize2, Minimize2 } from 'lucide-react';

const fmt = (s) => {
  const t = Math.max(0, Math.round(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

let ytApiPromise = null;

function loadYTApi() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') prev();
      resolve(window.YT);
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

export default function ClipPlayer({ clip, autoplay = true, muted = true, className = '' }) {
  const limitRef = useRef(clip?.end ?? 0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [now, setNow] = useState(clip?.start ?? 0);
  const [limit, setLimit] = useState(clip?.end ?? 0);
  const [big, setBig] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    if (!big) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') closeBig(); };
    const onFs = () => { if (!document.fullscreenElement) setBig(false); };
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, [big]);

  const openBig = () => {
    setBig(true);
    const el = boxRef.current;
    if (el?.requestFullscreen) {
      el.requestFullscreen()
        .then(() => window.screen?.orientation?.lock?.('landscape').catch(() => {}))
        .catch(() => {});
    }
  };

  function closeBig() {
    setBig(false);
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const readyRef = useRef(false);
  const clipRef = useRef(clip);
  const [isMuted, setIsMuted] = useState(muted);
  const [ready, setReady] = useState(false);

  clipRef.current = clip;

  useEffect(() => {
    setIsMuted(muted);
    if (readyRef.current && playerRef.current) {
      if (muted) playerRef.current.mute?.();
      else playerRef.current.unMute?.();
    }
  }, [muted]);

  useEffect(() => {
    if (!clip?.youtubeId || !hostRef.current) return undefined;

    let cancelled = false;
    let loopTimer = null;
    const mountNode = document.createElement('div');
    mountNode.className = 'w-full h-full';
    hostRef.current.innerHTML = '';
    hostRef.current.appendChild(mountNode);
    readyRef.current = false;
    setReady(false);

    const startSec = Math.floor(clip.start);

    loadYTApi().then((YT) => {
      if (cancelled || !YT?.Player || !hostRef.current) return;

      const player = new YT.Player(mountNode, {
        videoId: clip.youtubeId,
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        playerVars: {
          start: startSec,
          autoplay: autoplay ? 1 : 0,
          mute: isMuted ? 1 : 0,
          controls: 0,
          rel: 0,
          playsinline: 1,
          modestbranding: 1,
          disablekb: 1,
        },
        events: {
          onReady: (e) => {
            if (cancelled) return;
            readyRef.current = true;
            setReady(true);
            if (isMuted) e.target.mute();
            else e.target.unMute();
            if (autoplay) e.target.playVideo();
          },
          onStateChange: (e) => {
            if (cancelled) return;
            setPlaying(e.data === YT.PlayerState.PLAYING);
            if (e.data === YT.PlayerState.ENDED) setEnded(true);
          },
        },
      });

      playerRef.current = player;

      loopTimer = window.setInterval(() => {
        if (!readyRef.current || !playerRef.current || !clipRef.current) return;
        const p = playerRef.current;
        if (typeof p.getCurrentTime !== 'function' || typeof p.getPlayerState !== 'function') return;
        const state = p.getPlayerState();
        const current = p.getCurrentTime();
        if (state === YT.PlayerState.PLAYING) setNow(current);
        if (state === YT.PlayerState.PLAYING && current >= limitRef.current - 0.2) {
          p.pauseVideo();
          setEnded(true);
        }
      }, 250);
    });

    return () => {
      cancelled = true;
      if (loopTimer) window.clearInterval(loopTimer);
      readyRef.current = false;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignorem errors si el node ja s'ha tret del DOM
        }
        playerRef.current = null;
      }
      if (hostRef.current) hostRef.current.innerHTML = '';
    };
  }, [clip?.youtubeId]);

  useEffect(() => {
    const p = playerRef.current;
    if (!readyRef.current || !p || !clip?.youtubeId) return;
    setReady(false);
    const params = { videoId: clip.youtubeId, startSeconds: clip.start };
    if (autoplay) p.loadVideoById(params);
    else p.cueVideoById(params);
    const id = window.setTimeout(() => setReady(true), 250);
    return () => window.clearTimeout(id);
  }, [clip?.youtubeId, clip?.start, clip?.end, autoplay]);

  useEffect(() => {
    limitRef.current = clip?.end ?? 0;
    setLimit(clip?.end ?? 0);
    setNow(clip?.start ?? 0);
    setEnded(false);
  }, [clip?.youtubeId, clip?.start, clip?.end]);

  const seek = (t) => {
    const p = playerRef.current;
    if (!readyRef.current || !p) return;
    const to = Math.max(0, t);
    if (to > limitRef.current - 1) {
      limitRef.current = to + 5;
      setLimit(to + 5);
    }
    p.seekTo(to, true);
    setNow(to);
    setEnded(false);
  };

  const togglePlay = (e) => {
    e?.stopPropagation();
    const p = playerRef.current;
    if (!readyRef.current || !p) return;
    if (ended) {
      seek(clip.start);
      p.playVideo();
    } else if (playing) p.pauseVideo();
    else p.playVideo();
  };

  const skip = (d) => (e) => {
    e.stopPropagation();
    seek(now + d);
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    const next = !isMuted;
    setIsMuted(next);
    if (readyRef.current && playerRef.current) {
      if (next) playerRef.current.mute?.();
      else playerRef.current.unMute?.();
    }
  };

  if (!clip?.youtubeId) {
    return (
      <div className={`aspect-video w-full rounded-2xl bg-black flex items-center justify-center text-white/40 text-sm ${className}`}>
        Clip no disponible
      </div>
    );
  }

  const btn = 'min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl active:bg-white/10';

  return (
    <div
      ref={boxRef}
      className={big ? 'fixed inset-0 z-[90] bg-black flex flex-col items-center justify-center' : `w-full ${className}`}
    >
      <div
        className={`relative aspect-video w-full overflow-hidden bg-black ${big ? '' : 'rounded-2xl'}`}
        style={big ? { maxWidth: 'calc((100dvh - 7rem) * 16 / 9)' } : undefined}
      >
        <div
          ref={hostRef}
          className={`w-full h-full pointer-events-none transition-opacity duration-500 motion-reduce:transition-none ${
            ready ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {!ready && (
          <div className="absolute inset-0 bg-[#1A1A1A] animate-pulse motion-reduce:animate-none pointer-events-none" />
        )}
        <button
          type="button"
          onClick={togglePlay}
          aria-label={ended ? 'Tornar a veure' : playing ? 'Pausa' : 'Reproduir'}
          className="absolute inset-0 z-[5] flex items-center justify-center"
        >
          {ready && (!playing || ended) && (
            <span className="w-14 h-14 rounded-full bg-black/55 flex items-center justify-center text-white">
              {ended ? <RotateCcw className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
            </span>
          )}
        </button>
      </div>

      <div className="w-full pt-2" style={big ? { maxWidth: 'calc((100dvh - 7rem) * 16 / 9)' } : undefined}>
        <input
          type="range"
          min={clip.start}
          max={limit}
          step={0.5}
          value={Math.min(Math.max(now, clip.start), limit)}
          onChange={(e) => seek(Number(e.target.value))}
          aria-label="Posició del vídeo"
          className="w-full h-2 accent-[#E5C07B] cursor-pointer"
        />
        <div className="flex items-center gap-0.5 text-white/85">
          <button type="button" onClick={togglePlay} aria-label={playing ? 'Pausa' : 'Reproduir'} className={btn}>
            {ended ? <RotateCcw className="w-5 h-5" /> : playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </button>
          <button type="button" onClick={skip(-5)} aria-label="Enrere 5 segons" className={`${btn} text-sm tabular-nums`}>−5s</button>
          <button type="button" onClick={skip(5)} aria-label="Endavant 5 segons" className={`${btn} text-sm tabular-nums`}>+5s</button>
          <span className="ml-1 text-xs tabular-nums text-white/55">
            {fmt(Math.max(0, now - clip.start))} / {fmt(limit - clip.start)}
          </span>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Activar so' : 'Silenciar'}
            className={`ml-auto ${btn}`}
          >
            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5 text-[#E5C07B]" />}
          </button>
          <button
            type="button"
            onClick={big ? closeBig : openBig}
            aria-label={big ? 'Fer petit' : 'Veure en gran'}
            className={btn}
          >
            {big ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>
        </div>
      </div>
      {big && <p className="hidden portrait:block mt-6 text-sm text-white/45">Gira el mòbil per veure-ho més gran</p>}
    </div>
  );
}
