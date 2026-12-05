import React, { useCallback, useEffect, useState } from 'react';
import { Mail, Eye, LogOut, AlertCircle } from 'lucide-react';
import { AWARDS } from '../../gala/premis.js';
import { savedCode, saveCode, login, status, finalists, winner } from '../../gala/api.js';
import { assignPresenters } from '../../gala/presenters.js';
import { player } from '../../gala/stats.js';
import { goTo } from '../../router.js';

function WinnerAvatar({ name }) {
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
        className="w-24 h-24 rounded-full object-cover ring-2 ring-[#E5C07B]"
      />
    );
  }

  return (
    <div className="w-24 h-24 rounded-full bg-[#121212] ring-2 ring-[#E5C07B] flex items-center justify-center text-2xl font-semibold text-white">
      {initials}
    </div>
  );
}

export default function GalaSobre() {
  const [checking, setChecking] = useState(true);
  const [inputCode, setInputCode] = useState('');
  const [voterName, setVoterName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [galaOpen, setGalaOpen] = useState(false);
  const [myAwards, setMyAwards] = useState([]);
  const [revealed, setRevealed] = useState({});
  const [loadingAward, setLoadingAward] = useState('');
  const [error, setError] = useState('');

  const loadPresenterAwards = useCallback(async (name) => {
    const results = await Promise.all(
      AWARDS.map((a) => finalists(a.id, a.finalists).catch(() => []))
    );
    const map = Object.fromEntries(AWARDS.map((a, idx) => [a.id, results[idx] || []]));
    const presenters = assignPresenters(map);
    setMyAwards(AWARDS.filter((a) => presenters[a.id] === name));
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const stored = savedCode();
        let name = '';
        if (stored) {
          const res = await login(stored);
          if (!active) return;
          if (res) {
            name = res;
            setVoterName(res);
          } else {
            saveCode(null);
          }
        }
        const st = await status();
        if (!active) return;
        const open = Boolean(st?.open);
        setGalaOpen(open);
        if (open && name) {
          await loadPresenterAwards(name);
        }
      } catch (e) {
        if (active) setError(e.message || 'Error carregant les dades');
      } finally {
        if (active) setChecking(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [loadPresenterAwards]);

  useEffect(() => {
    if (!voterName || galaOpen) return undefined;
    const timer = window.setInterval(async () => {
      try {
        const st = await status();
        if (st?.open) {
          setGalaOpen(true);
          await loadPresenterAwards(voterName);
        }
      } catch {
        // Reintentarem al següent cicle
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [voterName, galaOpen, loadPresenterAwards]);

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
      setVoterName(name);
      const st = await status();
      const open = Boolean(st?.open);
      setGalaOpen(open);
      if (open) {
        await loadPresenterAwards(name);
      }
    } catch (err) {
      setAuthError(err.message || 'No s\'ha pogut comprovar el codi');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleReveal = async (awardId) => {
    setLoadingAward(awardId);
    setError('');
    try {
      const res = await winner(awardId);
      setRevealed((prev) => ({
        ...prev,
        [awardId]: Array.isArray(res) ? res : [],
      }));
    } catch (e) {
      setError(e.message || 'No s\'ha pogut obrir el sobre');
    } finally {
      setLoadingAward('');
    }
  };

  const handleSwitchUser = () => {
    saveCode(null);
    setVoterName('');
    setInputCode('');
    setMyAwards([]);
    setRevealed({});
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[#121212] text-white flex items-center justify-center">
        <p className="text-white/60">Carregant…</p>
      </div>
    );
  }

  if (!voterName) {
    return (
      <div className="min-h-screen bg-[#121212] text-white flex flex-col items-center justify-center px-6">
        <form onSubmit={handleLogin} className="w-full max-w-xs text-center">
          <Mail className="w-10 h-10 text-[#E5C07B] mx-auto mb-5" />
          <h1 className="text-3xl font-semibold text-white">El teu codi</h1>
          <p className="mt-2 text-sm text-white/55">Per veure els sobres que presentes</p>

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

          {authError && <p className="mt-3 text-sm text-[#C0392B]">{authError}</p>}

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

  return (
    <div className="min-h-screen bg-[#121212] text-white px-5 py-6">
      <div className="max-w-md mx-auto">
        <header className="flex items-center justify-between gap-2 pb-6">
          <p className="text-sm text-white/75">
            Hola, <span className="text-white font-medium">{voterName}</span>
          </p>
          <button
            type="button"
            onClick={handleSwitchUser}
            className="min-h-[44px] px-2 inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white"
          >
            <LogOut className="w-4 h-4" />
            <span>No sóc jo</span>
          </button>
        </header>

        {error && (
          <div className="mb-5 px-4 py-3 rounded-xl bg-[#1E1E1E] ring-1 ring-[#C0392B] text-sm text-white flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#C0392B] shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!galaOpen ? (
          <div className="py-16 text-center">
            <Mail className="w-12 h-12 text-[#E5C07B] mx-auto mb-5" />
            <h1 className="text-2xl font-semibold text-white">Encara falta una mica</h1>
            <p className="mt-3 text-base text-white/65">
              Quan comenci la gala, aquí veuràs els sobres que presentes.
            </p>
          </div>
        ) : myAwards.length === 0 ? (
          <div className="py-16 text-center">
            <h1 className="text-2xl font-semibold text-white">Avui descanses</h1>
            <p className="mt-3 text-base text-white/65">
              Avui no presentes cap premi. Gaudeix-ne!
            </p>
          </div>
        ) : (
          <div>
            <h1 className="text-2xl font-semibold text-white">Els teus sobres</h1>
            <p className="mt-2 text-sm text-[#E5C07B]">
              No ho diguis fins que a la pantalla s'obri el sobre.
            </p>

            <div className="mt-6 space-y-4">
              {myAwards.map((award) => {
                const ws = revealed[award.id];
                const isRevealed = Array.isArray(ws);

                return (
                  <div key={award.id} className="rounded-2xl bg-[#1E1E1E] p-5">
                    <h2 className="text-xl font-semibold text-white">{award.name}</h2>
                    <p className="mt-1 text-sm text-white/55">{award.desc}</p>

                    {!isRevealed ? (
                      <button
                        type="button"
                        disabled={loadingAward === award.id}
                        onClick={() => handleReveal(award.id)}
                        className="mt-5 w-full min-h-[48px] rounded-xl bg-[#E5C07B] hover:bg-[#ebd09a] disabled:opacity-50 text-[#121212] font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <Eye className="w-5 h-5" />
                        <span>{loadingAward === award.id ? 'Obrint…' : 'Mirar el sobre'}</span>
                      </button>
                    ) : (
                      <div className="mt-6 pt-5 border-t border-white/10 text-center">
                        {ws.length === 0 ? (
                          <p className="text-xl text-white/60">Premi desert</p>
                        ) : award.kind === 'play' ? (
                          <div className="space-y-4">
                            {ws.length > 1 && (
                              <p className="text-sm text-[#E5C07B]">Ex aequo</p>
                            )}
                            {ws.map((id) => {
                              const c = award.candidates.find((x) => x.id === id);
                              if (!c) return null;
                              return (
                                <div key={id}>
                                  <p className="text-2xl font-semibold text-[#E5C07B]">
                                    {c.title}
                                  </p>
                                  {c.players?.length > 0 && (
                                    <p className="mt-1 text-base text-white/75">
                                      {c.players.join(', ')}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="flex flex-wrap justify-center gap-6">
                            {ws.map((name) => (
                              <div key={name} className="flex flex-col items-center">
                                <WinnerAvatar name={name} />
                                <p className="mt-3 text-2xl font-semibold text-[#E5C07B]">
                                  {name}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => goTo('/gala')}
            className="min-h-[44px] px-4 text-sm text-white/50 hover:text-white/85"
          >
            Tornar a l'inici
          </button>
        </div>
      </div>
    </div>
  );
}
