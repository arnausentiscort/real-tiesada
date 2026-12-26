import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Smartphone,
  CloudOff,
  Download,
  ThumbsUp,
  ThumbsDown,
  ListOrdered,
  Pause,
  Pencil,
  Star,
  Play,
  RotateCcw,
  RotateCw,
  Scissors,
  RectangleHorizontal,
  RectangleVertical,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { buildFeed, KINDS } from '../../jugades/feed.js';
import {
  exportList,
  loadMarks,
  setCrop,
  setMark,
  setInfo,
  setTrim,
  syncMarks,
  onSyncState,
  setCode,
  withTrim,
} from '../../jugades/marques.js';

let ytApiPromise = null;
function loadYTApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (typeof prev === 'function') prev(); resolve(window.YT); };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s);
    }
  });
  return ytApiPromise;
}

const FILTERS = [
  { key: 'totes', label: 'Marques' },
  { key: 'pendents', label: 'Per mirar' },
  { key: 'mola', label: 'Bones' },
  { key: 'cagada', label: 'Dolentes' },
  { key: 'malgravada', label: 'Mal gravades' },
  { key: 'arxivades', label: 'Arxivades' },
];

const TYPES = [
  { key: 'tots', label: 'Totes' },
  { key: 'gol', label: 'Gols', kinds: ['gol'] },
  { key: 'assistencia', label: 'Assistències', kinds: ['assistencia'] },
  { key: 'passada', label: 'Passades clau', kinds: ['passada'] },
  { key: 'xut', label: 'Xuts', kinds: ['pal', 'porta', 'fora'] },
  { key: 'regat', label: 'Regats', kinds: ['regat'] },
  { key: 'sortida', label: 'Sortides jugant', kinds: ['sortida'] },
  { key: 'defensa', label: 'Defensa', kinds: ['defensa'] },
  { key: 'moment', label: 'Moments', kinds: ['moment'] },
];

const STARS = ['', 'Bona', 'Molt bona', 'Top'];

const typing = (e) => ['INPUT', 'TEXTAREA'].includes(e.target?.tagName);

function EditSheet({ play, onInfo, onClose }) {
  const [title, setTitle] = useState(play.title === play.autoTitle ? '' : play.title);
  const save = (info) => onInfo(play.id, info);
  const close = () => {
    save({ title: title.trim() || null });
    onClose();
  };
  return (
    <div className="absolute inset-0 z-40 flex items-end bg-black/50" onClick={(e) => { e.stopPropagation(); close(); }}>
      <div className="w-full max-h-[80%] overflow-y-auto rounded-t-3xl bg-[#1E1E1E] border-t border-white/10 p-5 pb-8 flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}>
        <label className="flex flex-col gap-2">
          <span className="text-sm text-white/60">Títol</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={play.autoTitle} maxLength={70}
            onKeyDown={(e) => { if (e.key === 'Enter') close(); }}
            className="h-12 rounded-xl bg-[#121212] border border-white/15 px-4 text-base text-white placeholder:text-white/35 focus:outline-none focus:border-[#E5C07B]" />
        </label>
        <div className="flex flex-col gap-2">
          <span className="text-sm text-white/60">Tipus</span>
          <div className="flex flex-wrap gap-2">
            {Object.entries(KINDS).map(([k, label]) => (
              <button key={k} type="button" onClick={() => save({ kind: k })}
                className={`h-11 px-4 rounded-full text-sm border ${play.kind === k ? 'bg-[#E5C07B] text-[#121212] border-[#E5C07B] font-semibold' : 'bg-[#121212] text-white border-white/15'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm text-white/60">Valoració{play.stars ? ` · ${STARS[play.stars]}` : ''}</span>
          <div className="flex gap-1">
            {[1, 2, 3].map((n) => (
              <button key={n} type="button" onClick={() => save({ stars: play.stars === n ? 0 : n })} aria-label={STARS[n]}
                className="w-12 h-12 flex items-center justify-center">
                <Star className={`w-8 h-8 ${n <= play.stars ? 'text-[#E5C07B] fill-[#E5C07B]' : 'text-white/30'}`} />
              </button>
            ))}
          </div>
        </div>
        <button type="button" onClick={close} className="h-12 rounded-full bg-[#E5C07B] text-[#121212] font-bold">Fet</button>
      </div>
    </div>
  );
}

const ACTIONS = [
  { key: 'mola', label: 'Bona', Icon: ThumbsUp },
  { key: 'cagada', label: 'Dolenta', Icon: ThumbsDown },
  { key: 'malgravada', label: 'Mal gravada', Icon: VideoOff },
  { key: 'no', label: 'No val', Icon: X },
];

function slugifyPlayer(name) {
  return (name || 'jugador')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'jugador';
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

const mmss = (t) => {
  const v = Math.max(0, Math.round(t));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
};

function Ctl({ onClick, label, children, active = false, wide: w = false }) {
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      aria-label={label}
      className={`h-11 ${w ? 'px-3' : 'w-11'} shrink-0 rounded-full flex items-center justify-center gap-1 text-xs font-semibold border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C07B] ${
        active ? 'bg-[#E5C07B] text-[#121212] border-[#E5C07B]' : 'bg-[#1E1E1E]/80 text-white border-white/15 hover:bg-[#1E1E1E]'
      }`}
    >
      {children}
    </button>
  );
}

function TrimRow({ label, value, onMinus, onPlus, onHere }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="w-12 flex flex-col leading-tight">
        <span className="text-[11px] text-white/60">{label}</span>
        <span className="text-sm font-semibold tabular-nums text-[#E5C07B]">{mmss(value)}</span>
      </span>
      <Ctl onClick={onMinus} label={`${label} 2 segons abans`}>−2</Ctl>
      <Ctl onClick={onPlus} label={`${label} 2 segons després`}>+2</Ctl>
      <Ctl onClick={onHere} label={`${label} on és ara el vídeo`} wide>Aquí</Ctl>
    </div>
  );
}

function YouTubeClipPlayer({ play, active, muted, paused, onReadyChange, onTime, apiRef }) {
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const readyRef = useRef(false);
  const mutedRef = useRef(muted);
  const pausedRef = useRef(paused);
  // inactiu = precarrega la jugada següent: va sonant muda i amagada (pausar-la fa sortir la capa de YouTube)
  const activeRef = useRef(active);
  activeRef.current = active;

  const startRef = useRef(play.start);
  const endRef = useRef(play.end);

  mutedRef.current = muted;
  pausedRef.current = paused;
  startRef.current = play.start;
  endRef.current = play.end;

  useEffect(() => {
    if (!apiRef) return undefined;
    const now = () => playerRef.current?.getCurrentTime?.() ?? startRef.current;
    const seekTo = (t) => {
      if (!readyRef.current || !playerRef.current) return;
      const target = Math.max(0, t);
      playerRef.current.seekTo(target, true);
      onTime(target);
    };
    apiRef.current = { now, seekTo, seekBy: (d) => seekTo(now() + d) };
    return () => { apiRef.current = null; };
  }, [apiRef, onTime]);

  useEffect(() => {
    let cancelled = false;
    let pollId = null;
    const host = hostRef.current;
    if (!host) return undefined;

    onReadyChange(false);
    onTime(play.start);

    loadYTApi().then((YT) => {
      if (cancelled || !hostRef.current) return;

      const mount = document.createElement('div');
      hostRef.current.innerHTML = '';
      hostRef.current.appendChild(mount);

      const player = new YT.Player(mount, {
        videoId: play.youtubeId,
        width: '100%',
        height: '100%',
        playerVars: {
          start: Math.floor(play.start),
          autoplay: 1,
          mute: 1,
          controls: 0,
          rel: 0,
          playsinline: 1,
          modestbranding: 1,
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            readyRef.current = true;
            const iframe = event.target.getIframe?.();
            if (iframe) {
              iframe.style.width = '100%';
              iframe.style.height = '100%';
              iframe.style.pointerEvents = 'none';
            }
            if (mutedRef.current || !activeRef.current) {
              event.target.mute();
            } else {
              event.target.unMute();
            }
            if (pausedRef.current && activeRef.current) {
              event.target.pauseVideo();
            } else {
              event.target.playVideo();
            }
          },
          onStateChange: (event) => {
            if (cancelled) return;
            if (event.data === YT.PlayerState.PLAYING) {
              onReadyChange(true);
            } else if (event.data === YT.PlayerState.ENDED) {
              event.target.seekTo(startRef.current, true);
              if (!pausedRef.current) event.target.playVideo();
              onTime(startRef.current);
            }
          },
        },
      });

      playerRef.current = player;

      pollId = window.setInterval(() => {
        if (cancelled || !readyRef.current || !playerRef.current) return;
        try {
          const current = playerRef.current.getCurrentTime?.();
          if (typeof current !== 'number' || Number.isNaN(current)) return;
          if (current >= endRef.current - 0.15 && !pausedRef.current) {
            playerRef.current.seekTo(startRef.current, true);
            if (activeRef.current) onTime(startRef.current);
          } else if (activeRef.current) {
            onTime(current);
          }
        } catch {
        }
      }, 100);
    });

    return () => {
      cancelled = true;
      readyRef.current = false;
      if (pollId !== null) window.clearInterval(pollId);
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
        }
        playerRef.current = null;
      }
      if (host) host.innerHTML = '';
    };
  }, [play.id, play.youtubeId, onReadyChange, onTime]);

  // la jugada precarregada passa a ser la que es mira: torna a l'inici i arrenca
  useEffect(() => {
    if (!active || !readyRef.current || !playerRef.current) return;
    try {
      const p = playerRef.current;
      p.seekTo(startRef.current, true);
      onTime(startRef.current);
      if (mutedRef.current) p.mute(); else p.unMute();
      if (!pausedRef.current) p.playVideo();
    } catch {
    }
  }, [active, onTime]);

  useEffect(() => {
    if (!active || !readyRef.current || !playerRef.current) return;
    try {
      if (muted) {
        playerRef.current.mute();
      } else {
        playerRef.current.unMute();
      }
    } catch {
    }
  }, [muted]);

  useEffect(() => {
    if (!active || !readyRef.current || !playerRef.current) return;
    try {
      if (paused) {
        playerRef.current.pauseVideo();
      } else {
        playerRef.current.playVideo();
      }
    } catch {
    }
  }, [paused]);

  return <div ref={hostRef} className="w-full h-full pointer-events-none" />;
}

function JugadaSlide({
  play,
  index,
  isActive,
  isNext,
  isDismissing,
  mark,
  savedCrop,
  muted,
  stageW,
  stageH,
  wide,
  reducedMotion,
  uiOn,
  registerSlide,
  onSelectMark,
  onCommitCrop,
  onTrim,
  onInfo,
}) {
  const [draftCrop, setDraftCrop] = useState(savedCrop);
  const [paused, setPaused] = useState(false);
  const [playerReady, setPlayerReady] = useState(false);
  const [now, setNow] = useState(play.start);
  const [trimOpen, setTrimOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const show = uiOn || trimOpen || editOpen || paused;
  const gestureRef = useRef(null);
  const apiRef = useRef(null);
  const progress = clamp((now - play.start) / Math.max(1, play.end - play.start), 0, 1);

  const seekBy = (d) => apiRef.current?.seekBy(d);
  const seekTo = (t) => apiRef.current?.seekTo(t);
  const curr = () => apiRef.current?.now() ?? now;
  const trim = (start, end) => onTrim(play.id, start, end);
  const trimStart = (t) => {
    const start = clamp(t, 0, play.end - 1);
    trim(start, play.end);
    seekTo(start);
  };
  const trimEnd = (t) => {
    const end = Math.max(play.start + 1, t);
    trim(play.start, end);
    seekTo(Math.max(play.start, end - 3));
  };

  useEffect(() => {
    if (!isActive) return undefined;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
      if (e.key === ' ') { e.preventDefault(); setPaused((p) => !p); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); seekBy(-5); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); seekBy(5); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isActive]);

  useEffect(() => {
    setDraftCrop(savedCrop);
  }, [savedCrop]);

  useEffect(() => {
    if (!isActive) {
      setPaused(false);
      setTrimOpen(false);
      setEditOpen(false);
      setNow(play.start);
    }
  }, [isActive]);

  const videoW = wide ? Math.min(stageW, (stageH * 16) / 9) : Math.max(stageW, (stageH * 16) / 9);
  const videoH = wide ? (videoW * 9) / 16 : stageH;
  const overflowX = wide ? 0 : Math.max(0, videoW - stageW);
  const leftPx = wide ? (stageW - videoW) / 2 : -overflowX * draftCrop;
  const topPx = wide ? (stageH - videoH) / 2 : 0;

  const handlePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    gestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: draftCrop,
      latestCrop: draftCrop,
      axis: null,
      uiWasOn: uiOn,
    };
  };

  const handlePointerMove = (e) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;

    if (!g.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        g.axis = 'x';
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
        }
      } else {
        g.axis = 'y';
        return;
      }
    }

    if (g.axis === 'x' && overflowX > 0) {
      const nextCrop = clamp(g.startCrop - dx / overflowX, 0, 1);
      g.latestCrop = nextCrop;
      setDraftCrop(nextCrop);
    }
  };

  const handlePointerUp = (e) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    gestureRef.current = null;

    if (g.axis === 'x') {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
      }
      onCommitCrop(play.id, g.latestCrop);
    } else if (!g.axis && isActive && g.uiWasOn) {
      setPaused((p) => !p);
    }
  };

  const handlePointerCancel = (e) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    gestureRef.current = null;
    if (g.axis === 'x') {
      onCommitCrop(play.id, g.latestCrop);
    }
  };

  return (
    <section
      ref={(el) => registerSlide(index, el)}
      data-index={index}
      className={`relative h-[100dvh] w-full snap-start snap-always flex items-center justify-center overflow-hidden bg-black ${
        reducedMotion ? '' : 'transition-all duration-200 ease-out'
      } ${isDismissing ? 'opacity-0 -translate-x-10 scale-95' : 'opacity-100 translate-x-0 scale-100'}`}
    >
      <div
        className="relative h-full overflow-clip bg-black"
        style={{ width: stageW, height: stageH }}
      >
        <div
          className="absolute pointer-events-none"
          style={{ width: videoW, height: videoH, left: leftPx, top: topPx }}
        >
          {isActive && !playerReady && (
            <div className="absolute inset-0 flex items-center justify-center" aria-label="Carregant">
              <span className={`h-7 w-7 rounded-full border-2 border-white/15 border-t-white/60 ${reducedMotion ? '' : 'animate-spin'}`} />
            </div>
          )}
          {(isActive || isNext) && (
            <div
              className={`absolute inset-0 ${
                reducedMotion ? '' : 'transition-opacity duration-200'
              } ${isActive && playerReady ? 'opacity-100' : 'opacity-0'}`}
            >
              <YouTubeClipPlayer
                key={play.id}
                play={play}
                active={isActive}
                muted={muted}
                paused={paused}
                onReadyChange={setPlayerReady}
                onTime={setNow}
                apiRef={apiRef}
              />
            </div>
          )}
        </div>

        <div
          className={`absolute inset-0 z-10 ${wide ? '' : 'cursor-grab active:cursor-grabbing'}`}
          style={{ touchAction: 'pan-y' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          aria-label="Arrossega horitzontalment per enquadrar o toca per pausar"
        />

        {isActive && paused && (
          <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full bg-black/55 border border-white/20 flex items-center justify-center">
              <Play className="w-8 h-8 text-[#E5C07B] fill-[#E5C07B] ml-1" />
            </div>
          </div>
        )}

        <div className={`absolute inset-x-0 bottom-0 z-20 pt-24 pb-5 pl-4 pr-20 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none transition-opacity duration-300 ${show ? 'opacity-100' : 'opacity-0 [&_*]:!pointer-events-none'}`}>
          {isActive && (
            <div className="pointer-events-auto mb-3 flex flex-col gap-2">
              {trimOpen && (
                <div className="flex flex-col gap-1.5 self-start rounded-2xl bg-black/60 border border-white/10 p-2.5 backdrop-blur">
                  <TrimRow label="Inici" value={play.start}
                    onMinus={() => trimStart(play.start - 2)} onPlus={() => trimStart(play.start + 2)}
                    onHere={() => trimStart(curr())} />
                  <TrimRow label="Final" value={play.end}
                    onMinus={() => trimEnd(play.end - 2)} onPlus={() => trimEnd(play.end + 2)}
                    onHere={() => trimEnd(curr())} />
                  {play.trimmed && (
                    <button type="button" onClick={(e) => { e.stopPropagation(); trim(null, null); }}
                      className="self-start min-h-[44px] px-1 text-xs text-white/60 underline underline-offset-2">
                      Tornar a l'original
                    </button>
                  )}
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <Ctl onClick={() => seekBy(-5)} label="5 segons enrere"><RotateCcw className="w-4 h-4" /></Ctl>
                <Ctl onClick={() => setPaused((p) => !p)} label={paused ? 'Reprendre' : 'Pausar'}>
                  {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </Ctl>
                <Ctl onClick={() => seekBy(5)} label="5 segons endavant"><RotateCw className="w-4 h-4" /></Ctl>
                <Ctl onClick={() => setTrimOpen((o) => !o)} label="Retallar" active={trimOpen || play.trimmed} wide>
                  <Scissors className="w-4 h-4" /> Retallar
                </Ctl>
                <span className="ml-1 text-xs tabular-nums text-white/70">{mmss(now)}</span>
              </div>
            </div>
          )}
          <h2 className="text-xl font-bold leading-tight text-white drop-shadow flex items-center gap-2">
            <span>{play.title}</span>
            {play.stars > 0 && (
              <span className="flex shrink-0" aria-label={STARS[play.stars]}>
                {Array.from({ length: play.stars }, (_, i) => <Star key={i} className="w-4 h-4 text-[#E5C07B] fill-[#E5C07B]" />)}
              </span>
            )}
          </h2>
          {play.subtitle && (
            <p className="text-xs text-white/75 mt-1 tracking-wide">
              {play.subtitle}
            </p>
          )}
          {play.description && (
            <p className="text-sm text-white/90 mt-1.5 leading-snug line-clamp-2">
              {play.description}
            </p>
          )}
        </div>

        <div className={`absolute right-3 bottom-7 z-30 flex flex-col items-center gap-3.5 transition-opacity duration-300 ${show ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          <button type="button" onClick={(e) => { e.stopPropagation(); setEditOpen(true); }}
            className="flex flex-col items-center gap-1 min-w-[48px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C07B] rounded-xl"
            aria-label="Editar">
            <span className={`w-12 h-12 rounded-full flex items-center justify-center border ${play.stars || play.title !== play.autoTitle ? 'bg-[#1E1E1E] text-[#E5C07B] border-[#E5C07B]/60' : 'bg-[#1E1E1E]/80 text-white border-white/15'}`}>
              <Pencil className="w-5 h-5" strokeWidth={2} />
            </span>
            <span className="text-[11px] font-medium leading-none text-white drop-shadow">Editar</span>
          </button>
          {ACTIONS.map(({ key, label, Icon }) => {
            const active = mark === key;
            return (
              <button
                key={key}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectMark(play.id, key);
                }}
                className="flex flex-col items-center gap-1 min-w-[48px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C07B] rounded-xl"
                aria-pressed={active}
                aria-label={label}
              >
                <span
                  className={`w-12 h-12 rounded-full flex items-center justify-center border ${
                    reducedMotion ? '' : 'transition-colors duration-150'
                  } ${
                    active
                      ? 'bg-[#E5C07B] text-[#121212] border-[#E5C07B]'
                      : 'bg-[#1E1E1E]/80 text-white border-white/15 hover:bg-[#1E1E1E]'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={2} />
                </span>
                <span className="text-[11px] font-medium leading-none text-white drop-shadow">
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        {editOpen && <EditSheet play={play} onInfo={onInfo} onClose={() => setEditOpen(false)} />}

        <div className="absolute inset-x-0 bottom-0 z-30 h-[3px] bg-white/20 pointer-events-none">
          <div
            className="h-full bg-[#E5C07B]"
            style={{ width: `${(isActive ? progress : 0) * 100}%` }}
          />
        </div>
      </div>
    </section>
  );
}

export default function Jugades({ db, playerName, onClose }) {
  const allPlays = useMemo(() => buildFeed(db, playerName), [db, playerName]);
  const [marks, setMarks] = useState(() => loadMarks());
  const [filterIndex, setFilterIndex] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [syncState, setSyncState] = useState('ok');
  useEffect(() => onSyncState(setSyncState), []);
  const askCode = () => {
    const code = window.prompt('Codi per desar les marques per a tothom:');
    if (!code?.trim()) return;
    setCode(code);
    syncMarks().then(setMarks);
  };
  const [uiOn, setUiOn] = useState(true);
  const uiTimer = useRef(null);
  const poke = useCallback(() => {
    setUiOn(true);
    window.clearTimeout(uiTimer.current);
    uiTimer.current = window.setTimeout(() => setUiOn(false), 3500);
  }, []);
  useEffect(() => { poke(); return () => window.clearTimeout(uiTimer.current); }, [poke]);
  const [hideRotate, setHideRotate] = useState(() => localStorage.getItem('rt:jugades:girar') === '1');
  const [wide, setWide] = useState(() => localStorage.getItem('rt:jugades:mode') !== 'vertical');
  const toggleWide = () => setWide((w) => {
    localStorage.setItem('rt:jugades:mode', w ? 'vertical' : 'horitzontal');
    return !w;
  });
  const [dismissingId, setDismissingId] = useState(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));

  const rootRef = useRef(null);
  const scrollRef = useRef(null);
  const slideRefs = useRef([]);
  const dismissTimerRef = useRef(null);

  const currentFilter = FILTERS[filterIndex];

  const [typeKey, setTypeKey] = useState('tots');
  const [starSnap, setStarSnap] = useState(null);

  // «Per mirar»: les que no has tocat (sense marca, estrelles, títol ni retall). Es congela en triar-lo,
  // perquè una jugada no desaparegui de sota el dit mentre la puntues.
  const [pendingSnap, setPendingSnap] = useState(null);
  const marksRef = useRef(marks);
  marksRef.current = marks;
  useEffect(() => {
    if (currentFilter.key !== 'pendents') { setPendingSnap(null); return; }
    const untouched = (e) => !e || (!e.mark && !e.stars && !e.title && e.start == null && e.end == null);
    setPendingSnap(new Set(allPlays.filter((p) => untouched(marksRef.current[p.id])).map((p) => p.id)));
  }, [currentFilter.key, allPlays]);

  const marked = useMemo(() => allPlays.filter((play) => {
    const m = marks[play.id]?.mark || null;
    if (currentFilter.key === 'pendents') return !!pendingSnap?.has(play.id);
    if (currentFilter.key === 'totes') return m !== 'no';
    if (currentFilter.key === 'arxivades') return m === 'no';
    return m === currentFilter.key;
  }), [allPlays, marks, currentFilter.key, pendingSnap]);

  const splits = useMemo(() => [...new Set(allPlays.map((p) => p.split).filter(Boolean))].sort().reverse(), [allPlays]);
  const [splitKey, setSplitKey] = useState(() => splits[0] || 'tots');
  const splitCounts = useMemo(() => {
    const c = { tots: marked.length };
    for (const s of splits) c[s] = marked.filter((p) => p.split === s).length;
    return c;
  }, [marked, splits]);
  const byMark = useMemo(() => (splitKey === 'tots' ? marked : marked.filter((p) => p.split === splitKey)), [marked, splitKey]);

  const kindOf = useCallback((play) => marks[play.id]?.kind || play.kind, [marks]);
  // una jugada surt a un tipus si n'és el principal o si el porta a dins (p. ex. un xut dins d'un moment)
  const isType = useCallback(
    (t, play) => t.kinds.includes(kindOf(play)) || (!marks[play.id]?.kind && (play.tags || []).some((k) => t.kinds.includes(k))),
    [kindOf, marks],
  );

  const typeCounts = useMemo(() => {
    const c = {};
    for (const t of TYPES) c[t.key] = t.kinds ? byMark.filter((p) => isType(t, p)).length : byMark.length;
    return c;
  }, [byMark, isType]);

  const visiblePlays = useMemo(() => {
    const t = TYPES.find((x) => x.key === typeKey);
    const list = t?.kinds ? byMark.filter((p) => isType(t, p)) : byMark;
    if (!starSnap) return list;
    return [...list].sort((a, b) => (starSnap[b.id] || 0) - (starSnap[a.id] || 0));
  }, [byMark, typeKey, isType, starSnap]);

  const goTop = () => {
    setActiveIndex(0);
    scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  };
  const pickType = (k) => { setTypeKey(k); goTop(); };
  const pickSplit = (k) => { setSplitKey(k); setTypeKey('tots'); goTop(); };
  const toggleSort = () => {
    setStarSnap((s) => (s ? null : Object.fromEntries(Object.entries(marks).map(([id, e]) => [id, e?.stars || 0]))));
    goTop();
  };

  useEffect(() => {
    let mounted = true;
    syncMarks().then((merged) => {
      if (!mounted) return;
      setMarks(merged);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setViewport({ w: rect.width, h: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => () => {
    if (dismissTimerRef.current) window.clearTimeout(dismissTimerRef.current);
  }, []);

  useEffect(() => {
    if (visiblePlays.length === 0) {
      setActiveIndex(0);
    } else if (activeIndex >= visiblePlays.length) {
      setActiveIndex(visiblePlays.length - 1);
    }
  }, [visiblePlays.length, activeIndex]);

  const slidesSignature = useMemo(
    () => visiblePlays.map((p) => p.id).join('|'),
    [visiblePlays]
  );

  useEffect(() => {
    const container = scrollRef.current;
    if (!container || visiblePlays.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number(entry.target.dataset.index);
            if (!Number.isNaN(idx)) setActiveIndex(idx);
          }
        }
      },
      { root: container, threshold: 0.6 }
    );

    slideRefs.current.slice(0, visiblePlays.length).forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [slidesSignature, visiblePlays.length]);

  const registerSlide = useCallback((idx, el) => {
    slideRefs.current[idx] = el;
  }, []);

  const scrollToIndex = useCallback(
    (idx) => {
      const clamped = clamp(idx, 0, Math.max(0, visiblePlays.length - 1));
      const target = slideRefs.current[clamped];
      if (target) {
        target.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    },
    [visiblePlays.length, reducedMotion]
  );

  const handleSelectMark = useCallback(
    (id, kind) => {
      const current = marks[id]?.mark || null;
      const next = current === kind ? null : kind;

      if (next === 'no' && currentFilter.key !== 'arxivades') {
        if (dismissTimerRef.current) window.clearTimeout(dismissTimerRef.current);
        if (reducedMotion) {
          setMarks(setMark(id, 'no'));
          return;
        }
        setDismissingId(id);
        dismissTimerRef.current = window.setTimeout(() => {
          setMarks(setMark(id, 'no'));
          setDismissingId(null);
        }, 200);
        return;
      }

      setMarks(setMark(id, next));
    },
    [marks, currentFilter.key, reducedMotion]
  );

  const handleCommitCrop = useCallback((id, crop) => {
    setMarks(setCrop(id, crop));
  }, []);

  const handleTrim = useCallback((id, start, end) => {
    setMarks(setTrim(id, start, end));
  }, []);

  const handleInfo = useCallback((id, info) => {
    setMarks(setInfo(id, info));
  }, []);

  const handleCycleFilter = () => {
    setFilterIndex((i) => (i + 1) % FILTERS.length);
    setActiveIndex(0);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleDownload = () => {
    const p = db?.roster?.find((r) => r.name === playerName) || {};
    const payload = exportList(allPlays, marks, { name: playerName, shirtName: p.shirtName || playerName, number: p.number ?? null, photo: p.photo || null });
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jugades-${slugifyPlayer(playerName)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      } else if (e.key === 'l' || e.key === 'L') {
        const currentPlay = visiblePlays[activeIndex];
        if (currentPlay) {
          e.preventDefault();
          handleSelectMark(currentPlay.id, 'mola');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, visiblePlays, onClose, scrollToIndex, handleSelectMark]);

  const stageH = viewport.h;
  const stageW = wide ? viewport.w : Math.min(viewport.w, (viewport.h * 9) / 16);

  return (
    <div
      ref={rootRef}
      className="fosc fixed inset-0 z-50 bg-black text-white select-none overflow-hidden"
      onPointerDownCapture={poke}
      onKeyDownCapture={poke}
      style={{
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif',
      }}
    >
      {wide && !hideRotate && viewport.h > viewport.w && (
        <div className={`fixed left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-full bg-[#1E1E1E]/90 border border-white/10 pl-4 pr-1 py-1 text-sm text-white transition-opacity duration-300 ${uiOn ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
          style={{ top: Math.max(130, (viewport.h - (viewport.w * 9) / 16) / 2 - 56) }}>
          <Smartphone className="w-4 h-4 rotate-90 text-[#E5C07B]" /> Gira el mòbil per veure-ho gran
          <button type="button" aria-label="Amagar" onClick={() => { localStorage.setItem('rt:jugades:girar', '1'); setHideRotate(true); }}
            className="w-9 h-9 flex items-center justify-center text-white/60"><X className="w-4 h-4" /></button>
        </div>
      )}

      <header className={`fixed top-0 inset-x-0 z-40 pointer-events-none bg-gradient-to-b from-black/80 via-black/35 to-transparent transition-opacity duration-300 ${uiOn ? 'opacity-100' : 'opacity-0 [&_*]:!pointer-events-none'}`}>
        <div
          className="mx-auto flex items-center justify-between gap-2 px-2 py-2.5"
          style={{ maxWidth: Math.max(stageW, 480) }}
        >
          <div className="flex items-center gap-1.5 min-w-0 pointer-events-auto">
            <button
              type="button"
              onClick={onClose}
              className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center bg-[#1E1E1E]/75 border border-white/15 hover:bg-[#1E1E1E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C07B]"
              aria-label="Tornar"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0 px-1">
              <div className="text-sm font-semibold truncate leading-tight">
                {playerName}
              </div>
              <div className="text-xs text-white/70 tabular-nums leading-tight">
                {visiblePlays.length > 0
                  ? `${Math.min(activeIndex + 1, visiblePlays.length)} / ${visiblePlays.length}`
                  : '0 / 0'}
              </div>
              {syncState !== 'ok' && (
                <button type="button" onClick={syncState === 'codi' ? askCode : () => syncMarks().then(setMarks)}
                  className="flex items-center gap-1 min-h-[32px] text-[11px] text-[#E5C07B] leading-tight text-left pointer-events-auto"
                  title="Les marques i retalls no es comparteixen amb altres dispositius">
                  <CloudOff className="w-3 h-3 shrink-0" /> Només en aquest navegador · <b className="underline">{syncState === 'codi' ? 'Posa el codi' : 'Torna-ho a provar'}</b>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 pointer-events-auto">
            <button
              type="button"
              onClick={handleCycleFilter}
              className={`min-h-[44px] px-3 rounded-full text-xs font-medium border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C07B] ${
                currentFilter.key !== 'totes'
                  ? 'bg-[#E5C07B] text-[#121212] border-[#E5C07B]'
                  : 'bg-[#1E1E1E]/75 text-white border-white/15 hover:bg-[#1E1E1E]'
              }`}
              aria-label={`Filtre: ${currentFilter.label}`}
            >
              {currentFilter.label}
            </button>

            <button
              type="button"
              onClick={toggleWide}
              className="w-11 h-11 rounded-full flex items-center justify-center bg-[#1E1E1E]/75 border border-white/15 hover:bg-[#1E1E1E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C07B]"
              aria-label={wide ? 'Veure en vertical' : 'Veure en horitzontal'}
            >
              {wide ? <RectangleVertical className="w-4 h-4" /> : <RectangleHorizontal className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="w-11 h-11 rounded-full flex items-center justify-center bg-[#1E1E1E]/75 border border-white/15 hover:bg-[#1E1E1E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C07B]"
              aria-label="Descarregar selecció JSON"
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className={`w-11 h-11 rounded-full flex items-center justify-center border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C07B] ${
                muted
                  ? 'bg-[#1E1E1E]/75 text-white border-white/15 hover:bg-[#1E1E1E]'
                  : 'bg-[#E5C07B] text-[#121212] border-[#E5C07B]'
              }`}
              aria-label={muted ? 'Activar so' : 'Silenciar'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div className="mx-auto flex items-center gap-1.5 px-2 pb-2 overflow-x-auto pointer-events-auto [&::-webkit-scrollbar]:hidden"
          style={{ maxWidth: Math.max(stageW, 480), scrollbarWidth: 'none' }}>
          {splits.length > 1 && (
            <div className="flex shrink-0 rounded-full bg-[#1E1E1E]/75 border border-white/15 p-0.5 mr-1">
              {[...splits, 'tots'].map((k) => (
                <button key={k} type="button" onClick={() => pickSplit(k)}
                  className={`h-8 px-3 rounded-full text-xs font-semibold ${splitKey === k ? 'bg-[#E5C07B] text-[#121212]' : 'text-white/80'}`}>
                  {k === 'tots' ? 'Tots' : k} <span className="opacity-60 tabular-nums">{splitCounts[k]}</span>
                </button>
              ))}
            </div>
          )}
          <button type="button" onClick={toggleSort} aria-label="Ordenar per valoració"
            className={`h-9 shrink-0 px-3 rounded-full text-xs font-medium border flex items-center gap-1.5 ${starSnap ? 'bg-[#E5C07B] text-[#121212] border-[#E5C07B]' : 'bg-[#1E1E1E]/75 text-white border-white/15'}`}>
            <ListOrdered className="w-3.5 h-3.5" /> Millors
          </button>
          {TYPES.filter((t) => t.key === 'tots' || typeCounts[t.key] > 0 || t.key === typeKey).map((t) => (
            <button key={t.key} type="button" onClick={() => pickType(t.key)}
              className={`h-9 shrink-0 px-3 rounded-full text-xs font-medium border ${typeKey === t.key ? 'bg-white text-[#121212] border-white' : 'bg-[#1E1E1E]/75 text-white border-white/15'}`}>
              {t.label} <span className="opacity-60 tabular-nums">{typeCounts[t.key]}</span>
            </button>
          ))}
        </div>
      </header>

      {visiblePlays.length === 0 ? (
        <div className="h-[100dvh] w-full flex flex-col items-center justify-center px-6 text-center bg-[#121212]">
          <p className="text-base font-medium text-white max-w-xs">
            {allPlays.length === 0
              ? 'No hi ha jugades amb vídeo per a aquest jugador.'
              : `No hi ha cap jugada a «${currentFilter.label}».`}
          </p>
          <div className="mt-5 flex items-center gap-3">
            {allPlays.length > 0 && currentFilter.key !== 'totes' && (
              <button
                type="button"
                onClick={() => setFilterIndex(0)}
                className="min-h-[44px] px-5 rounded-full text-sm font-semibold bg-[#E5C07B] text-[#121212]"
              >
                Veure totes
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 rounded-full text-sm font-medium bg-[#1E1E1E] text-white border border-white/15"
            >
              Tornar
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="h-[100dvh] w-full overflow-y-scroll snap-y snap-mandatory [&::-webkit-scrollbar]:hidden"
          style={{ scrollbarWidth: 'none' }}
        >
          {visiblePlays.map((play, idx) => (
            <JugadaSlide
              key={play.id}
              play={withTrim(play, marks[play.id])}
              index={idx}
              isActive={idx === activeIndex}
              isNext={idx === activeIndex + 1}
              isDismissing={dismissingId === play.id}
              mark={marks[play.id]?.mark || null}
              savedCrop={
                typeof marks[play.id]?.crop === 'number'
                  ? marks[play.id].crop
                  : 0.5
              }
              muted={muted}
              stageW={stageW}
              stageH={stageH}
              wide={wide}
              reducedMotion={reducedMotion}
              registerSlide={registerSlide}
              onSelectMark={handleSelectMark}
              onCommitCrop={handleCommitCrop}
              onTrim={handleTrim}
              onInfo={handleInfo}
              uiOn={uiOn}
            />
          ))}
        </div>
      )}
    </div>
  );
}
