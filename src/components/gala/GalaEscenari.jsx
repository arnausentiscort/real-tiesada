import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  Trophy,
  Lock,
} from 'lucide-react';
import { AWARDS, GALA, VOTERS, playerPool } from '../../gala/premis.js';
import { status, openGala, finalists, winner, isProva } from '../../gala/api.js';
import { assignPresenters } from '../../gala/presenters.js';
import { clipFor, matchById } from '../../gala/clips.js';
import { player } from '../../gala/stats.js';
import Confetti from '../Confetti.jsx';
import ClipPlayer from './ClipPlayer.jsx';
import { Ratlles } from '../ui.jsx';
import PlayerRecap from './PlayerRecap.jsx';

const STEP_KEY = 'rt:gala:stage_step';

function playTensionChord() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [220, 277.18, 329.63, 415.3];
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.exponentialRampToValueAtTime(0.14, now + 0.45);
    master.gain.exponentialRampToValueAtTime(0.001, now + 2.1);
    master.connect(ctx.destination);

    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(master);
      osc.start(now);
      osc.stop(now + 2.15);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 2400);
  } catch {
    // Web Audio no disponible
  }
}

function StageAvatar({ name, sizeClass = 'w-14 h-14 text-lg' }) {
  const [broken, setBroken] = useState(false);
  const p = player(name);
  const initials = name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  if (p.photo && !broken) {
    return (
      <img
        src={`${import.meta.env.BASE_URL}${p.photo}`}
        alt={p.name}
        onError={() => setBroken(true)}
        className={`${sizeClass} rounded-full object-cover ring-2 ring-gold/70`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-ink-800 ring-2 ring-gold/70 flex items-center justify-center font-semibold text-white`}
    >
      {initials}
    </div>
  );
}

function EnvelopeGraphic() {
  return (
    <svg viewBox="0 0 220 150" className="w-56 sm:w-72 mx-auto drop-shadow-[0_20px_50px_rgba(229,192,123,0.18)]">
      <rect
        x="4"
        y="8"
        width="212"
        height="134"
        rx="16"
        fill="#1E1E1E"
        stroke="#E5C07B"
        strokeWidth="3"
      />
      <path
        d="M10 14 L110 86 L210 14"
        fill="none"
        stroke="#E5C07B"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="110" cy="86" r="14" fill="#E5C07B" />
      <circle cx="110" cy="86" r="7" fill="#121212" />
    </svg>
  );
}

export default function GalaEscenari() {
  const [loading, setLoading] = useState(true);
  const [galaStatus, setGalaStatus] = useState({ open: false, done: [] });
  const prova = isProva();
  const [adminCode, setAdminCode] = useState(prova ? 'ADMIN' : '');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [openError, setOpenError] = useState('');
  const [opening, setOpening] = useState(false);

  const [finalistsMap, setFinalistsMap] = useState(null);
  const [winnersMap, setWinnersMap] = useState({});
  const [winnerLoading, setWinnerLoading] = useState(false);

  const [stepIndex, setStepIndex] = useState(() => {
    const saved = Number(sessionStorage.getItem(STEP_KEY));
    return Number.isFinite(saved) && saved >= 0 ? saved : 0;
  });

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimerRef = useRef(null);

  const loadGalaData = useCallback(async () => {
    const results = await Promise.all(
      AWARDS.map((a) => finalists(a.id, a.finalists).catch(() => []))
    );
    const map = Object.fromEntries(AWARDS.map((a, idx) => [a.id, results[idx] || []]));
    setFinalistsMap(map);
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const st = await status();
        if (!active) return;
        const parsed = {
          open: Boolean(st?.open),
          done: Array.isArray(st?.done) ? st.done : [],
        };
        setGalaStatus(parsed);
        if (parsed.open) {
          await loadGalaData();
        }
      } catch (e) {
        if (active) setOpenError(e.message || 'Error carregant la gala');
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [loadGalaData]);

  useEffect(() => {
    if (galaStatus.open) return undefined;
    const timer = window.setInterval(async () => {
      try {
        const st = await status();
        setGalaStatus({
          open: Boolean(st?.open),
          done: Array.isArray(st?.done) ? st.done : [],
        });
      } catch {
        // Reintentarem al següent cicle
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [galaStatus.open]);

  const presenters = useMemo(
    () => (finalistsMap ? assignPresenters(finalistsMap) : {}),
    [finalistsMap]
  );

  const steps = useMemo(() => {
    if (!finalistsMap) return [];
    const list = [{ type: 'cover' }];

    AWARDS.forEach((award, awardIndex) => {
      const fList = finalistsMap[award.id] || [];
      if (fList.length === 0) {
        list.push({ type: 'desert', award, awardIndex });
        return;
      }

      list.push({
        type: 'title',
        award,
        awardIndex,
        presenter: presenters[award.id] || null,
      });

      if (award.kind === 'player') {
        list.push({ type: 'finalists_summary', award, finalists: fList });
        fList.forEach((name, idx) => {
          list.push({
            type: 'finalist_player',
            award,
            name,
            idx,
            total: fList.length,
          });
        });
      } else {
        fList.forEach((playId, idx) => {
          list.push({
            type: 'finalist_play',
            award,
            playId,
            idx,
            total: fList.length,
          });
        });
      }

      list.push({
        type: 'envelope',
        award,
        presenter: presenters[award.id] || null,
      });

      list.push({ type: 'winner', award });
    });

    list.push({ type: 'palmares' });
    return list;
  }, [finalistsMap, presenters]);

  useEffect(() => {
    if (steps.length === 0) return;
    const clamped = Math.min(stepIndex, steps.length - 1);
    if (clamped !== stepIndex) setStepIndex(clamped);
    sessionStorage.setItem(STEP_KEY, String(clamped));
  }, [stepIndex, steps.length]);

  const currentStep = steps[stepIndex] || null;

  const ensureWinner = useCallback(
    async (awardId) => {
      if (winnersMap[awardId]) return winnersMap[awardId];
      const res = await winner(awardId);
      const list = Array.isArray(res) ? res : [];
      setWinnersMap((prev) => ({ ...prev, [awardId]: list }));
      return list;
    },
    [winnersMap]
  );

  useEffect(() => {
    if (!currentStep) return;
    if (currentStep.type === 'winner' && !winnersMap[currentStep.award.id]) {
      ensureWinner(currentStep.award.id).catch(() => {});
    }
    if (currentStep.type === 'palmares' && finalistsMap) {
      AWARDS.forEach((a) => {
        if ((finalistsMap[a.id] || []).length > 0 && !winnersMap[a.id]) {
          ensureWinner(a.id).catch(() => {});
        }
      });
    }
  }, [currentStep, finalistsMap, winnersMap, ensureWinner]);

  const handleOpenEnvelope = useCallback(
    async (awardId) => {
      if (winnerLoading) return;
      setWinnerLoading(true);
      if (soundEnabled) playTensionChord();
      try {
        await ensureWinner(awardId);
      } finally {
        setWinnerLoading(false);
        setStepIndex((i) => Math.min(steps.length - 1, i + 1));
      }
    },
    [winnerLoading, soundEnabled, ensureWinner, steps.length]
  );

  const goNext = useCallback(() => {
    if (!currentStep) return;
    if (currentStep.type === 'envelope') {
      handleOpenEnvelope(currentStep.award.id);
      return;
    }
    setStepIndex((i) => Math.min(steps.length - 1, i + 1));
  }, [currentStep, handleOpenEnvelope, steps.length]);

  const goPrev = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  useEffect(() => {
    if (!galaStatus.open || steps.length === 0) return undefined;
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [galaStatus.open, steps.length, goNext, goPrev]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const reveal = () => {
      setControlsVisible(true);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = window.setTimeout(() => setControlsVisible(false), 3000);
    };
    reveal();
    window.addEventListener('mousemove', reveal);
    return () => {
      window.removeEventListener('mousemove', reveal);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleConfirmOpenGala = async () => {
    const code = adminCode.trim();
    if (!code) return;
    setOpening(true);
    setOpenError('');
    try {
      const ok = await openGala(code);
      if (!ok) {
        setOpenError('Codi incorrecte');
        setConfirmOpen(false);
        return;
      }
      setConfirmOpen(false);
      setGalaStatus((s) => ({ ...s, open: true }));
      await loadGalaData();
    } catch (e) {
      setOpenError(e.message || 'Error en obrir la gala');
    } finally {
      setOpening(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-ink-900 text-white flex items-center justify-center">
        <p className="text-xl text-white/60">Carregant la gala…</p>
      </div>
    );
  }

  if (!galaStatus.open) {
    return (
      <div className="min-h-screen bg-ink-900 text-white flex flex-col items-center justify-center px-8 text-center">
        <img
          src={`${import.meta.env.BASE_URL}escut.svg`}
          alt="Escut Real Tiesada"
          className="w-24 h-24 object-contain mb-8"
        />
        <p className="text-3xl sm:text-4xl font-semibold text-white">
          La votació encara és oberta
        </p>
        <p className="mt-3 text-2xl text-gold">
          {galaStatus.done.length} de {VOTERS.length} han votat
        </p>

        <div className="mt-12 w-full max-w-sm">
          {prova ? (
            <p className="text-sm text-white/55">A la prova no cal codi: així es veurà la gala el dissabte.</p>
          ) : (<>
          <label className="block text-sm text-white/60 mb-2">Codi d'admin</label>
          <input
            type="password"
            value={adminCode}
            onChange={(e) => {
              setOpenError('');
              setAdminCode(e.target.value);
            }}
            placeholder="••••••"
            className="w-full min-h-[52px] rounded-2xl bg-ink-800 px-4 text-center text-xl text-white placeholder:text-white/25 outline-none ring-1 ring-white/15 focus:ring-2 focus:ring-gold"
          />
          </>)}

          {openError && <p className="mt-3 text-sm text-garnet-clar">{openError}</p>}

          {!confirmOpen ? (
            <button
              type="button"
              disabled={!adminCode.trim() || opening}
              onClick={() => (prova ? handleConfirmOpenGala() : setConfirmOpen(true))}
              className="mt-5 w-full min-h-[52px] rounded-2xl bg-gold hover:bg-[#f0d298] disabled:opacity-40 text-ink-950 font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Lock className="w-5 h-5" />
              <span>{prova ? 'Veure la gala' : 'Tancar la votació i començar la gala'}</span>
            </button>
          ) : (
            <div className="mt-5 rounded-2xl bg-ink-800 p-5 ring-1 ring-gold/50">
              <p className="text-base text-white font-medium">
                Ningú més podrà votar. Vols començar la gala?
              </p>
              <div className="mt-4 flex gap-3">
                <button
                  type="button"
                  disabled={opening}
                  onClick={() => setConfirmOpen(false)}
                  className="flex-1 min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-medium"
                >
                  Cancel·lar
                </button>
                <button
                  type="button"
                  disabled={opening}
                  onClick={handleConfirmOpenGala}
                  className="flex-1 min-h-[44px] rounded-xl bg-gold hover:bg-[#f0d298] text-ink-950 text-sm font-semibold"
                >
                  {opening ? 'Obrint…' : 'Sí, començar'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-ink-900 text-white overflow-hidden flex flex-col justify-center px-8 py-12">
      <style>{`
        @keyframes stageEnter {
          from { opacity: 0; transform: translateY(14px) scale(0.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes titleZoom {
          from { opacity: 0; transform: scale(0.94); }
          to { opacity: 1; transform: scale(1); }
        }
        .stage-enter {
          animation: stageEnter 500ms cubic-bezier(.2,.8,.2,1) both;
        }
        .stage-zoom {
          animation: titleZoom 600ms cubic-bezier(.2,.8,.2,1) both;
        }
      `}</style>

      <Ratlles className={`absolute inset-x-0 bottom-0 h-[60%] [--w:6.25vw] transition-opacity duration-700 motion-reduce:transition-none ${['cover', 'envelope', 'winner'].includes(currentStep?.type) ? 'opacity-60' : 'opacity-20'}`}/>
      <Confetti active={currentStep?.type === 'winner'} />

      <div key={stepIndex} className="relative w-full max-w-7xl mx-auto stage-enter motion-reduce:animate-none">
        {currentStep?.type === 'cover' && (
          <div className="text-center py-12 stage-zoom motion-reduce:animate-none">
            <img
              src={`${import.meta.env.BASE_URL}escut.svg`}
              alt="Escut Real Tiesada"
              className="w-36 h-36 sm:w-44 sm:h-44 mx-auto object-contain mb-10"
            />
            <h1 className="text-5xl sm:text-9xl font-display font-extrabold text-white">
              Gala del <span className="text-gold">{GALA.title}</span>
            </h1>
            <p className="mt-6 text-2xl sm:text-3xl text-white/65">
              Real Tiesada, Split 3
            </p>
          </div>
        )}

        {currentStep?.type === 'desert' && (
          <div className="text-center py-12">
            <p className="text-xl text-white/50">
              Premi {currentStep.awardIndex + 1} de {AWARDS.length}
            </p>
            <h2 className="mt-4 text-6xl sm:text-8xl font-display font-extrabold leading-none text-white">
              {currentStep.award.name}
            </h2>
            <p className="mt-8 text-3xl text-gold">Premi desert</p>
          </div>
        )}

        {currentStep?.type === 'title' && (
          <div className="text-center py-8 stage-zoom motion-reduce:animate-none">
            <p className="text-xl sm:text-2xl text-gold">
              Premi {currentStep.awardIndex + 1} de {AWARDS.length}
            </p>
            <h2 className="mt-5 text-6xl sm:text-[9rem] font-display font-extrabold leading-none text-white">
              {currentStep.award.name}
            </h2>
            <p className="mt-5 text-2xl sm:text-3xl text-white/65 max-w-3xl mx-auto">
              {currentStep.award.desc}
            </p>
            {currentStep.presenter && (
              <div className="mt-14 inline-flex items-center gap-4 px-6 py-3 rounded-full bg-ink-800">
                <span className="text-xl text-white/70">Presenta:</span>
                <StageAvatar name={currentStep.presenter} sizeClass="w-12 h-12 text-base" />
                <span className="text-2xl font-semibold text-white">
                  {currentStep.presenter}
                </span>
              </div>
            )}
          </div>
        )}

        {currentStep?.type === 'finalists_summary' && (
          <div className="text-center">
            <p className="text-xl text-gold">{currentStep.award.name}</p>
            <h2 className="mt-3 text-5xl sm:text-7xl font-display font-extrabold leading-none text-white">
              Els finalistes
            </h2>
            <div className="mt-14 flex flex-wrap items-center justify-center gap-10 sm:gap-14">
              {currentStep.finalists.map((name) => (
                <PlayerRecap
                  key={name}
                  name={name}
                  pool={playerPool(currentStep.award)}
                  compact
                />
              ))}
            </div>
          </div>
        )}

        {currentStep?.type === 'finalist_player' && (
          <div>
            <div className="mb-8 flex items-center justify-between text-lg text-white/55">
              <span className="text-gold">{currentStep.award.name}</span>
              <span>
                Finalista {currentStep.idx + 1} de {currentStep.total}
              </span>
            </div>
            <PlayerRecap
              name={currentStep.name}
              pool={playerPool(currentStep.award)}
            />
          </div>
        )}

        {currentStep?.type === 'finalist_play' && (() => {
          const c = currentStep.award.candidates.find((x) => x.id === currentStep.playId);
          if (!c) return null;
          const clip = clipFor(c.match, c.time, c.pre, c.len);
          const match = matchById(c.match);
          return (
            <div className="max-w-5xl mx-auto text-center">
              <div className="mb-4 flex items-center justify-between text-lg text-white/55">
                <span className="text-gold">{currentStep.award.name}</span>
                <span>
                  Finalista {currentStep.idx + 1} de {currentStep.total}
                </span>
              </div>
              <ClipPlayer clip={clip} autoplay muted className="max-w-[92vh] mx-auto" />
              <h2 className="mt-3 text-4xl sm:text-6xl font-display font-extrabold leading-none text-white">
                {c.title}
              </h2>
              <p className="mt-2 text-xl text-white/60">
                {[match?.jornada, match?.opponent, c.time].filter(Boolean).join(', ')}
              </p>
            </div>
          );
        })()}

        {currentStep?.type === 'envelope' && (
          <div className="text-center py-8">
            <p className="text-2xl text-gold">{currentStep.award.name}</p>
            <h2 className="mt-3 text-5xl sm:text-8xl font-display font-extrabold leading-none text-white">
              I el guanyador és…
            </h2>
            <div className="my-12">
              <EnvelopeGraphic />
            </div>
            <button
              type="button"
              disabled={winnerLoading}
              onClick={() => handleOpenEnvelope(currentStep.award.id)}
              className="min-h-[56px] px-10 rounded-2xl bg-gold hover:bg-[#f0d298] disabled:opacity-50 text-ink-950 font-semibold text-xl transition-colors"
            >
              {winnerLoading ? 'Obrint…' : 'Obrir el sobre'}
            </button>
          </div>
        )}

        {currentStep?.type === 'winner' && (() => {
          const winners = winnersMap[currentStep.award.id] || [];
          const isPlay = currentStep.award.kind === 'play';

          return (
            <div className="text-center stage-zoom motion-reduce:animate-none">
              <p className="text-2xl sm:text-3xl text-gold font-medium">
                {currentStep.award.name}
              </p>

              {winners.length === 0 ? (
                <p className="mt-10 text-5xl font-semibold text-white/70">Desert</p>
              ) : (
                <>
                  {winners.length > 1 && (
                    <p className="mt-4 text-xl text-white/70">Ex aequo</p>
                  )}

                  {isPlay ? (
                    <div className="mt-5 space-y-8 max-w-5xl mx-auto">
                      {winners.map((playId) => {
                        const c = currentStep.award.candidates.find((x) => x.id === playId);
                        if (!c) return null;
                        const clip = clipFor(c.match, c.time, c.pre, c.len);
                        const match = matchById(c.match);
                        return (
                          <div key={playId}>
                            <ClipPlayer clip={clip} autoplay muted className="max-w-[92vh] mx-auto" />
                            <h2 className="mt-3 text-5xl sm:text-7xl font-display font-extrabold leading-none text-white">
                              {c.title}
                            </h2>
                            <p className="mt-2 text-xl text-white/65">
                              {[
                                c.players?.join(', '),
                                match?.jornada,
                                match?.opponent,
                                c.time,
                              ]
                                .filter(Boolean)
                                .join(', ')}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="mt-10 flex flex-wrap items-center justify-center gap-12">
                      {winners.map((name) => (
                        <div key={name} className="flex flex-col items-center">
                          <StageAvatar
                            name={name}
                            sizeClass={
                              winners.length > 1
                                ? 'w-44 h-44 text-5xl'
                                : 'w-56 h-56 sm:w-64 sm:h-64 text-6xl'
                            }
                          />
                          <h2 className="mt-8 text-6xl sm:text-[9rem] font-display font-extrabold leading-none text-white">
                            {name}
                          </h2>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })()}

        {currentStep?.type === 'palmares' && (
          <div>
            <div className="text-center mb-10">
              <div className="inline-flex items-center gap-3 text-gold">
                <Trophy className="w-8 h-8" />
                <h2 className="text-5xl sm:text-7xl font-display font-extrabold leading-none text-white">
                  Palmarès del {GALA.title}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10">
              {AWARDS.map((a, idx) => {
                const ws = winnersMap[a.id] || [];
                const isPlay = a.kind === 'play';

                return (
                  <div
                    key={a.id}
                    style={{ animationDelay: `${idx * 90}ms` }}
                    className="stage-enter motion-reduce:animate-none border-t border-ratlla py-4 flex items-center gap-4"
                  >
                    {ws.length === 0 ? (
                      <div className="min-w-0">
                        <p className="text-sm text-gold">{a.name}</p>
                        <p className="mt-1 text-lg text-white/50">Premi desert</p>
                      </div>
                    ) : isPlay ? (
                      <div className="min-w-0">
                        <p className="text-sm text-gold">{a.name}</p>
                        {ws.map((id) => {
                          const c = a.candidates.find((x) => x.id === id);
                          if (!c) return null;
                          return (
                            <div key={id} className="mt-1">
                              <p className="font-display font-bold text-2xl leading-tight text-white">
                                {c.title}
                              </p>
                              {c.players?.length > 0 && (
                                <p className="text-sm text-white/60 truncate">
                                  {c.players.join(', ')}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <>
                        <StageAvatar name={ws[0]} sizeClass="w-14 h-14 text-lg shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm text-gold">{a.name}</p>
                          <p className="mt-1 font-display font-bold text-3xl leading-tight text-white">
                            {ws.join(', ')}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div
        className={`fixed bottom-4 inset-x-6 z-20 flex items-center justify-between transition-opacity duration-300 motion-reduce:transition-none ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={goPrev}
            aria-label="Pas anterior"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-ink-800/90 hover:bg-white/15 disabled:opacity-25 flex items-center justify-center text-white"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={stepIndex >= steps.length - 1}
            onClick={goNext}
            aria-label="Pas següent"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-ink-800/90 hover:bg-white/15 disabled:opacity-25 flex items-center justify-center text-white"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <span className="ml-2 text-sm text-white/45 tabular-nums">
            {stepIndex + 1} / {steps.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            aria-label={soundEnabled ? 'Silenciar efectes' : 'Activar efectes'}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-ink-800/90 hover:bg-white/15 flex items-center justify-center text-white/80"
          >
            {soundEnabled ? (
              <Volume2 className="w-5 h-5 text-gold" />
            ) : (
              <VolumeX className="w-5 h-5" />
            )}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Sortir de pantalla completa' : 'Pantalla completa'}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-ink-800/90 hover:bg-white/15 flex items-center justify-center text-white/80"
          >
            {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
