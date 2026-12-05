import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  SkipForward,
  LogOut,
  AlertCircle,
} from 'lucide-react';
import { AWARDS, VOTERS, playerPool } from '../../gala/premis.js';
import { savedCode, saveCode, login, myVotes, vote, status } from '../../gala/api.js';
import { clipFor, matchById } from '../../gala/clips.js';
import { player } from '../../gala/stats.js';
import { goTo } from '../../router.js';
import ClipPlayer from './ClipPlayer.jsx';

const MEDAL_BADGES = [
  { label: '1', bg: 'bg-[#E5C07B]', text: 'text-[#121212]', ring: 'ring-[#E5C07B]' },
  { label: '2', bg: 'bg-[#D1D5DB]', text: 'text-[#121212]', ring: 'ring-[#D1D5DB]' },
  { label: '3', bg: 'bg-[#CD7F32]', text: 'text-[#121212]', ring: 'ring-[#CD7F32]' },
];

function PlayerFace({ name, rank }) {
  const [broken, setBroken] = useState(false);
  const p = player(name);
  const initials = name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const badge = rank >= 0 ? MEDAL_BADGES[rank] : null;

  return (
    <div className="relative mx-auto w-20 h-20 sm:w-24 sm:h-24">
      {p.photo && !broken ? (
        <img
          src={`${import.meta.env.BASE_URL}${p.photo}`}
          alt={p.name}
          onError={() => setBroken(true)}
          className={`w-full h-full rounded-full object-cover transition-all motion-reduce:transition-none ${
            badge ? `ring-4 ${badge.ring}` : 'ring-1 ring-white/15'
          }`}
        />
      ) : (
        <div
          className={`w-full h-full rounded-full bg-[#1E1E1E] flex items-center justify-center text-lg font-semibold text-white/85 transition-all motion-reduce:transition-none ${
            badge ? `ring-4 ${badge.ring}` : 'ring-1 ring-white/15'
          }`}
        >
          {initials}
        </div>
      )}
      {badge && (
        <span
          className={`absolute -top-1 -right-1 w-7 h-7 rounded-full ${badge.bg} ${badge.text} text-sm font-bold flex items-center justify-center shadow-md`}
        >
          {badge.label}
        </span>
      )}
    </div>
  );
}

function PlayCandidateCard({ candidate, rank, onToggle, disabled }) {
  const cardRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const clip = clipFor(candidate.match, candidate.time, candidate.pre, candidate.len);
  const match = matchById(candidate.match);
  const badge = rank >= 0 ? MEDAL_BADGES[rank] : null;

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.45 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const metaParts = [match?.jornada, match?.opponent, candidate.time].filter(Boolean);

  return (
    <div
      ref={cardRef}
      className={`rounded-2xl bg-[#1A1A1A] p-3.5 transition-all motion-reduce:transition-none ${
        badge ? `ring-2 ${badge.ring}` : 'ring-1 ring-white/10'
      }`}
    >
      {visible && clip ? (
        <ClipPlayer clip={clip} autoplay muted />
      ) : clip?.youtubeId ? (
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
          <img
            src={`https://i.ytimg.com/vi/${clip.youtubeId}/hqdefault.jpg`}
            alt={candidate.title}
            className="w-full h-full object-cover opacity-80"
          />
        </div>
      ) : (
        <div className="aspect-video w-full rounded-2xl bg-black flex items-center justify-center text-sm text-white/40">
          Vídeo no disponible
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-base font-medium text-white leading-snug">{candidate.title}</p>
          <p className="mt-0.5 text-sm text-white/55">{metaParts.join(' · ')}</p>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onToggle(candidate.id)}
          className={`shrink-0 min-h-[44px] min-w-[92px] px-4 rounded-xl font-medium text-sm flex items-center justify-center gap-1.5 transition-colors ${
            badge
              ? `${badge.bg} ${badge.text}`
              : 'bg-[#1E1E1E] hover:bg-white/10 text-white ring-1 ring-white/15'
          }`}
        >
          {badge ? (
            <>
              <Check className="w-4 h-4" />
              <span>{badge.label}r lloc</span>
            </>
          ) : (
            <span>Triar</span>
          )}
        </button>
      </div>
    </div>
  );
}

export default function GalaVota() {
  const [checking, setChecking] = useState(true);
  const [galaOpen, setGalaOpen] = useState(false);
  const [doneCount, setDoneCount] = useState(0);

  const [code, setCode] = useState('');
  const [inputCode, setInputCode] = useState('');
  const [voterName, setVoterName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [votes, setVotes] = useState({});
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const advanceTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 4000);
  };

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const st = await status();
        if (!active) return;
        setGalaOpen(Boolean(st?.open));
        setDoneCount(Array.isArray(st?.done) ? st.done.length : 0);

        const stored = savedCode();
        if (stored && !st?.open) {
          const name = await login(stored);
          if (!active) return;
          if (name) {
            setCode(stored);
            setVoterName(name);
            const v = await myVotes(stored);
            if (!active) return;
            setVotes(v || {});
            const firstMissing = AWARDS.findIndex((a) => !(v?.[a.id]?.length));
            setStep(firstMissing === -1 ? AWARDS.length : firstMissing);
          } else {
            saveCode(null);
          }
        }
      } catch (e) {
        if (active) showToast(e.message || 'Error de connexió');
      } finally {
        if (active) setChecking(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const currentAward = step < AWARDS.length ? AWARDS[step] : null;

  useEffect(() => {
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (currentAward) {
      const existing = votes[currentAward.id];
      setDraft(Array.isArray(existing) ? existing : []);
    } else {
      setDraft([]);
    }
  }, [step, currentAward?.id]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const cleaned = inputCode.trim().toUpperCase();
    if (!cleaned) return;
    setAuthLoading(true);
    setAuthError('');
    try {
      const name = await login(cleaned);
      if (!name) {
        setAuthError('Aquest codi no existeix');
        return;
      }
      saveCode(cleaned);
      setCode(cleaned);
      setVoterName(name);
      const v = await myVotes(cleaned);
      setVotes(v || {});
      const firstMissing = AWARDS.findIndex((a) => !(v?.[a.id]?.length));
      setStep(firstMissing === -1 ? AWARDS.length : firstMissing);
    } catch (err) {
      setAuthError(err.message || 'No s\'ha pogut comprovar el codi');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSwitchUser = () => {
    saveCode(null);
    setCode('');
    setVoterName('');
    setVotes({});
    setDraft([]);
    setInputCode('');
    setStep(0);
  };

  const persistVote = async (awardId, picks, autoAdvance) => {
    setSaving(true);
    try {
      await vote(code, awardId, picks);
      setVotes((prev) => ({ ...prev, [awardId]: picks }));
      try {
        const st = await status();
        setDoneCount(Array.isArray(st?.done) ? st.done.length : doneCount);
        if (st?.open) setGalaOpen(true);
      } catch {
        // El vot ja s'ha desat
      }
      if (autoAdvance) {
        advanceTimerRef.current = window.setTimeout(() => {
          setStep((s) => Math.min(AWARDS.length, s + 1));
        }, 500);
      }
    } catch (err) {
      showToast(err.message || 'No s\'ha pogut desar el vot');
    } finally {
      setSaving(false);
    }
  };

  const handlePlayerTap = (name) => {
    if (!currentAward || saving) return;
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }

    if (currentAward.format === 'single') {
      const next = [name];
      setDraft(next);
      persistVote(currentAward.id, next, true);
      return;
    }

    if (draft.includes(name)) {
      setDraft(draft.filter((n) => n !== name));
      return;
    }

    if (draft.length >= 3) return;
    const next = [...draft, name];
    setDraft(next);
    if (next.length === 3) {
      persistVote(currentAward.id, next, true);
    }
  };

  const handlePlayToggle = (playId) => {
    if (!currentAward || saving) return;
    if (currentAward.format === 'single') {
      setDraft(draft[0] === playId ? [] : [playId]);
      return;
    }
    if (draft.includes(playId)) {
      setDraft(draft.filter((id) => id !== playId));
      return;
    }
    if (draft.length >= 3) return;
    setDraft([...draft, playId]);
  };

  const handleSavePlay = () => {
    if (!currentAward || saving) return;
    const needed = currentAward.format === 'top3' ? 3 : 1;
    if (draft.length !== needed) return;
    persistVote(currentAward.id, draft, true);
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[#121212] text-white flex items-center justify-center px-6">
        <p className="text-white/60">Carregant…</p>
      </div>
    );
  }

  if (galaOpen) {
    return (
      <div className="min-h-screen bg-[#121212] text-white flex flex-col items-center justify-center px-6 text-center">
        <h1 className="text-2xl font-semibold text-[#E5C07B]">La votació s'ha tancat</h1>
        <p className="mt-3 text-white/70 max-w-sm">
          La gala ja és oberta i no s'admeten més vots.
        </p>
        <button
          type="button"
          onClick={() => goTo('/gala')}
          className="mt-8 min-h-[44px] px-6 rounded-xl bg-[#1E1E1E] text-white hover:bg-white/10 transition-colors"
        >
          Tornar a l'inici
        </button>
      </div>
    );
  }

  if (!voterName) {
    return (
      <div className="min-h-screen bg-[#121212] text-white flex flex-col items-center justify-center px-6">
        <form onSubmit={handleLogin} className="w-full max-w-xs text-center">
          <h1 className="text-3xl font-semibold text-white">El teu codi</h1>
          <p className="mt-2 text-sm text-white/55">Introdueix el codi de 4 lletres</p>

          <input
            type="text"
            value={inputCode}
            onChange={(e) => {
              setAuthError('');
              setInputCode(e.target.value.toUpperCase().slice(0, 4));
            }}
            maxLength={4}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="ABCD"
            className="mt-8 w-full min-h-[64px] rounded-2xl bg-[#1E1E1E] text-center text-3xl font-semibold tracking-[0.25em] text-[#E5C07B] placeholder:text-white/20 outline-none ring-1 ring-white/15 focus:ring-2 focus:ring-[#E5C07B]"
          />

          {authError && (
            <p className="mt-3 text-sm text-[#C0392B]">{authError}</p>
          )}

          <button
            type="submit"
            disabled={authLoading || inputCode.trim().length === 0}
            className="mt-6 w-full min-h-[50px] rounded-2xl bg-[#E5C07B] hover:bg-[#ebd09a] disabled:opacity-40 text-[#121212] font-semibold text-base transition-colors"
          >
            {authLoading ? 'Comprovant…' : 'Entrar'}
          </button>

          <button
            type="button"
            onClick={() => goTo('/gala')}
            className="mt-6 min-h-[44px] px-4 text-sm text-white/50 hover:text-white/85"
          >
            Tornar a l'inici
          </button>
        </form>
      </div>
    );
  }

  const votedCount = AWARDS.filter((a) => (votes[a.id] || []).length > 0).length;
  const missingAwards = AWARDS.map((a, idx) => ({ award: a, idx })).filter(
    ({ award }) => !(votes[award.id]?.length)
  );

  return (
    <div className="min-h-screen bg-[#121212] text-white flex flex-col">
      <header className="px-4 pt-4 pb-2 max-w-xl w-full mx-auto">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm text-white/75">
            Hola, <span className="text-white font-medium">{voterName}</span>
          </div>
          <button
            type="button"
            onClick={handleSwitchUser}
            className="min-h-[44px] px-2 inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white/90"
          >
            <LogOut className="w-4 h-4" />
            <span>No sóc jo</span>
          </button>
        </div>

        <div className="mt-2 grid grid-cols-10 gap-1.5">
          {AWARDS.map((a, idx) => {
            const isVoted = (votes[a.id] || []).length > 0;
            const isCurrent = idx === step;
            return (
              <button
                key={a.id}
                type="button"
                aria-label={`Anar al premi ${idx + 1}: ${a.name}`}
                onClick={() => setStep(idx)}
                className="py-2 flex items-center"
              >
                <span
                  className={`block w-full h-1.5 rounded-full transition-colors ${
                    isVoted
                      ? 'bg-[#E5C07B]'
                      : isCurrent
                      ? 'bg-white/50'
                      : 'bg-[#1E1E1E]'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 px-4 pt-4 pb-28 max-w-xl w-full mx-auto">
        {currentAward ? (
          <>
            <div className="flex items-center justify-between text-sm text-white/50">
              <span>{step + 1} / {AWARDS.length}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={step === 0}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  aria-label="Premi anterior"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-white/70 hover:text-white disabled:opacity-25"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(AWARDS.length, s + 1))}
                  className="min-h-[44px] px-2.5 inline-flex items-center gap-1 text-sm text-white/60 hover:text-white"
                >
                  <span>Saltar</span>
                  <SkipForward className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(AWARDS.length, s + 1))}
                  aria-label="Premi següent"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-white/70 hover:text-white"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="mt-3">
              <h1 className="text-2xl sm:text-3xl font-semibold text-white">
                {currentAward.name}
              </h1>
              <p className="mt-1.5 text-base text-white/65">{currentAward.desc}</p>
              <p className="mt-3 text-sm text-[#E5C07B]">
                {currentAward.format === 'top3'
                  ? 'Tria\'n 3: or, plata i bronze'
                  : 'Un sol vot'}
              </p>
            </div>

            {currentAward.kind === 'player' ? (
              <div className="mt-7 grid grid-cols-3 gap-x-3 gap-y-6">
                {playerPool(currentAward)
                  .filter((name) => name !== voterName)
                  .map((name) => {
                    const rank = draft.indexOf(name);
                    return (
                      <button
                        key={name}
                        type="button"
                        disabled={saving}
                        onClick={() => handlePlayerTap(name)}
                        className="min-h-[44px] flex flex-col items-center text-center group active:scale-95 transition-transform motion-reduce:transition-none"
                      >
                        <PlayerFace name={name} rank={rank} />
                        <span
                          className={`mt-2 text-sm leading-tight ${
                            rank >= 0 ? 'text-[#E5C07B] font-medium' : 'text-white/85'
                          }`}
                        >
                          {name}
                        </span>
                      </button>
                    );
                  })}
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                {currentAward.candidates.map((candidate) => (
                  <PlayCandidateCard
                    key={candidate.id}
                    candidate={candidate}
                    rank={draft.indexOf(candidate.id)}
                    onToggle={handlePlayToggle}
                    disabled={saving}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="py-8 text-center">
            <div className="mx-auto w-14 h-14 rounded-full bg-[#E5C07B]/15 text-[#E5C07B] flex items-center justify-center">
              <Check className="w-7 h-7" />
            </div>
            <h1 className="mt-5 text-3xl font-semibold text-white">Fet!</h1>
            <p className="mt-2 text-lg text-white/80">
              Has votat <span className="text-[#E5C07B] font-semibold">{votedCount}</span> de {AWARDS.length} premis.
            </p>
            <p className="mt-2 text-sm text-white/55">
              {doneCount} de {VOTERS.length} jugadors ja han votat.
            </p>

            {missingAwards.length > 0 && (
              <div className="mt-8 text-left">
                <p className="text-sm text-white/60 mb-3">Et falten aquests premis:</p>
                <div className="space-y-2">
                  {missingAwards.map(({ award, idx }) => (
                    <button
                      key={award.id}
                      type="button"
                      onClick={() => setStep(idx)}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-[#1E1E1E] hover:bg-white/10 flex items-center justify-between text-left transition-colors"
                    >
                      <span className="text-base text-white">{award.name}</span>
                      <ChevronRight className="w-5 h-5 text-white/45" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-10 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setStep(0)}
                className="w-full min-h-[48px] rounded-2xl bg-[#1E1E1E] hover:bg-white/10 text-white font-medium transition-colors"
              >
                Revisar els meus vots
              </button>
              <button
                type="button"
                onClick={() => goTo('/gala')}
                className="w-full min-h-[48px] rounded-2xl bg-[#E5C07B] hover:bg-[#ebd09a] text-[#121212] font-semibold transition-colors"
              >
                Tornar a l'inici
              </button>
            </div>
          </div>
        )}
      </main>

      {currentAward?.kind === 'play' &&
        draft.length === (currentAward.format === 'top3' ? 3 : 1) && (
          <div className="fixed bottom-0 inset-x-0 z-20 p-4 bg-gradient-to-t from-[#121212] via-[#121212]/95 to-transparent">
            <div className="max-w-xl mx-auto">
              <button
                type="button"
                disabled={saving}
                onClick={handleSavePlay}
                className="w-full min-h-[52px] rounded-2xl bg-[#E5C07B] hover:bg-[#ebd09a] disabled:opacity-50 text-[#121212] font-semibold text-base shadow-lg transition-colors"
              >
                {saving ? 'Desant…' : 'Desar i següent'}
              </button>
            </div>
          </div>
        )}

      {toast && (
        <div className="fixed bottom-20 inset-x-4 z-30 flex justify-center pointer-events-none">
          <div className="max-w-md px-4 py-2.5 rounded-xl bg-[#1E1E1E] ring-1 ring-[#C0392B] text-sm text-white flex items-center gap-2 shadow-xl">
            <AlertCircle className="w-4 h-4 text-[#C0392B] shrink-0" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}
