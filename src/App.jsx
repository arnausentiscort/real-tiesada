import { useMobil } from './mobil.js';
import IniciMobil from './components/mobil/Inici.jsx';
import LligaMobil from './components/mobil/Lliga.jsx';
import DadesMobil from './components/mobil/Dades.jsx';
import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import GlobalDashboard  from './components/GlobalDashboard.jsx';
import LoadingScreen    from './components/LoadingScreen.jsx';
import Confetti         from './components/Confetti.jsx';
import VictoryOverlay   from './components/VictoryOverlay.jsx';
// Cada pantalla es baixa quan fa falta; les del menú, en segon pla un cop la portada ja es veu
const pages = {
  MatchDetail:     () => import('./components/MatchDetail.jsx'),
  Squad:           () => import('./components/Squad.jsx'),
  Clasificacion:   () => import('./components/Clasificacion.jsx'),
  Calendari:       () => import('./components/Calendari.jsx'),
  Rivals:          () => import('./components/Rivals.jsx'),
  Pissarra:        () => import('./components/Pissarra.jsx'),
};
const MatchDetail     = lazy(pages.MatchDetail);
const Squad           = lazy(pages.Squad);
const Clasificacion   = lazy(pages.Clasificacion);
const Calendari       = lazy(pages.Calendari);
const Rivals          = lazy(pages.Rivals);
const Pissarra        = lazy(pages.Pissarra);
const Compare         = lazy(() => import('./components/Compare.jsx'));
const Split1Dashboard = lazy(() => import('./components/Split1Dashboard.jsx'));
const GoalHeatmap     = lazy(() => import('./components/GoalHeatmap.jsx'));
const Galeria         = lazy(() => import('./components/Galeria.jsx'));
const MvpPage         = lazy(() => import('./components/MvpPage.jsx'));
// Només hi arriba qui fa triple clic al logo
const AdminPanel = lazy(() => import('./components/AdminPanel.jsx'));
const Gala = lazy(() => import('./components/gala/Gala.jsx'));
const Jugades = lazy(() => import('./components/jugades/Jugades.jsx'));

function JugadesRoute({ player }) {
  const { db } = useSeason();
  const all = useMemo(() => ({
    roster: db.roster,
    matches: SEASONS.flatMap((s) => (s.db?.matches || []).map((m) => ({ ...m, split: s.label.replace('Split ', 'S') }))),
  }), [db]);
  return <Jugades db={all} playerName={player} onClose={() => goTo('/plantilla')} />;
}
import { DATABASE }     from './data.js';
import { SEASONS, CURRENT_SEASON_ID, getSeason, findMatchById } from './seasons/index.js';
import { SeasonProvider, useSeason } from './SeasonContext.jsx';
import { HASH_FOR, parseHash, goTo } from './router.js';

const BASE = import.meta.env.BASE_URL;

function SeasonToggle({ season, onChange }) {
  return (
    <div className="flex items-center gap-1 bg-[#0d0d0d] border border-white/10 rounded-xl p-1">
      {SEASONS.map(s => (
        <button key={s.id}
          onClick={() => !s.disabled && onChange(s.id)}
          disabled={s.disabled}
          title={s.disabled ? 'Pròximament' : undefined}
          className={`px-2.5 sm:px-3 py-1 rounded-lg font-bold transition-all flex flex-col items-center leading-tight ${
            s.disabled
              ? 'text-gray-700 cursor-not-allowed'
              : season === s.id ? 'bg-[#C0392B] text-white shadow-lg' : 'text-gray-300 hover:text-white hover:bg-white/5'}`}>
          <span className="text-xs whitespace-nowrap">{s.label}</span>
          <span className={`text-[10px] font-semibold ${season === s.id ? 'text-white/75' : 'text-gray-500'}`}>
            {s.disabled ? 'Pròximament' : s.period}
          </span>
        </button>
      ))}
    </div>
  );
}

// L'arrencada animada, un cop al dia
const INTRO_KEY = 'rt:intro';
const avui = new Date().toDateString();
const introVista = (() => { try { return localStorage.getItem(INTRO_KEY) === avui; } catch { return false; } })();

export default function App() {
  const [loading, setLoading]   = useState(!introVista);
  const [route, setRoute]       = useState(parseHash);
  const [season, setSeason]     = useState(CURRENT_SEASON_ID);
  const [confetti, setConfetti] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);

  const introDone = () => {
    try { localStorage.setItem(INTRO_KEY, avui); } catch { /* sense espai */ }
    setLoading(false);
  };
  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => Object.values(pages).forEach(load => load().catch(() => {})), 2500);
    return () => clearTimeout(t);
  }, [loading]);

  // Botó ocult: triple clic al logo obre el panel admin
  const [logoClicks, setLogoClicks] = useState(0);
  const handleLogoClick = () => {
    setLogoClicks(c => {
      const next = c + 1;
      if (next >= 3) { setShowAdmin(true); return 0; }
      setTimeout(() => setLogoClicks(0), 1000);
      return next;
    });
    navTo('dashboard');
  };

  // El hash és l'única font de veritat de la navegació: el botó enrere
  // del navegador dispara hashchange i la vista es recalcula sola.
  useEffect(() => {
    let abans = parseHash();
    const onHash = () => {
      const ara = parseHash();
      // Obrir i tancar una fitxa no mou la plantilla de lloc
      const mateixa = ara.view === abans.view && (ara.view === 'squad' || ara.view === 'compare');
      abans = ara;
      setRoute(ara);
      setMenuOpen(false);
      if (!mateixa) window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const found = route.view === 'match' ? findMatchById(route.matchId) : null;
  const view  = found ? found.match : (route.view === 'match' ? 'dashboard' : route.view);
  const isMatch = view && typeof view === 'object';

  // Un enllaç a un partit d'una altra temporada la selecciona sola
  useEffect(() => {
    if (found && found.seasonId !== season) setSeason(found.seasonId);
  }, [found?.seasonId]);

  const won = m => { const [f, a] = m.result.split('-').map(Number); return f > a; };
  const victory = isMatch && won(view) ? view : null;
  const firstWin = victory && (() => {
    const ms = getSeason(found.seasonId)?.db.matches || [];
    return !ms.slice(0, ms.findIndex(m => m.id === victory.id)).some(won);
  })();

  useEffect(() => {
    if (!isMatch) return;
    const [f, a] = view.result.split('-').map(Number);
    if (f > a) {
      setConfetti(true);
      const t = setTimeout(() => setConfetti(false), 6500);
      return () => clearTimeout(t);
    }
  }, [view]);

  const navTo = (v) => {
    const next = HASH_FOR[v] || '/';
    if (('#' + next) === window.location.hash || (next === '/' && !window.location.hash)) {
      // Mateix hash: hashchange no dispara, tanquem el menú a mà
      setMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    goTo(next);
  };
  const handleSelectMatch = (match) => goTo('/partit/' + encodeURIComponent(match.id));
  const handleSeasonChange = (s)    => { setSeason(s); navTo('dashboard'); };

  const mobil = useMobil();
  const navCurrent = [
    { id: 'dashboard',     icon: '📊', label: 'Stats'         },
    { id: 'squad',         icon: '👥', label: 'Plantilla'     },
    { id: 'clasificacion', icon: '🏆', label: 'Classificació' },
    { id: 'calendari',     icon: '📅', label: 'Calendari'      },
    { id: 'rivals',        icon: '🛡️', label: 'Rivals'         },
    // { id: 'mvp',        icon: '⭐', label: 'MVP'           },  // amagat temporalment
    // { id: 'heatmap',    icon: '🎯', label: 'Mapa de Gols'  },  // amagat temporalment
    // { id: 'galeria',    icon: '📸', label: 'Galeria'       },  // amagat temporalment
    { id: 'pissarra',      icon: '🎬', label: 'Tàctica'       },
  ];

  if (mobil) navCurrent.splice(0, navCurrent.length,
    { id: 'dashboard', icon: '🏠', label: 'Inici' }, { id: 'squad', icon: '👥', label: 'Plantilla' }, { id: 'clasificacion', icon: '🏆', label: 'Lliga' },
    { id: 'calendari', icon: '📅', label: 'Calendari' }, { id: 'dades', icon: '📊', label: 'Dades' }, { id: 'pissarra', icon: '🎬', label: 'Tàctica' });

  const activeNavId = mobil && view === 'rivals' ? 'clasificacion' : !mobil && view === 'dades' ? 'dashboard' : isMatch ? 'dashboard' : view === 'compare' ? 'squad' : (typeof view === 'string' ? view : 'dashboard');

  // Al mòbil, lliscar el dit d'un costat a l'altre canvia de pantalla com a una app.
  // No a la pissarra ni als partits, ni si el dit comença damunt d'alguna cosa que ja llisca
  const swipe = useRef(null);
  const [swipeDir, setSwipeDir] = useState(null);
  const blocksSwipe = el => {
    if (el.closest?.('svg, input, textarea, select, [data-noswipe], .fixed')) return true;
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const ox = getComputedStyle(n).overflowX;
      if ((ox === 'auto' || ox === 'scroll') && n.scrollWidth > n.clientWidth + 2) return true;
    }
    return false;
  };
  const onTouchStart = e => {
    swipe.current = null;
    if (isMatch || view === 'pissarra' || e.touches.length > 1 || blocksSwipe(e.target)) return;
    const t = e.touches[0];
    swipe.current = { x: t.clientX, y: t.clientY, t: Date.now() };
  };
  const onTouchEnd = e => {
    const st = swipe.current; swipe.current = null;
    if (!st) return;
    const t = e.changedTouches[0], dx = t.clientX - st.x, dy = t.clientY - st.y;
    if (Math.abs(dx) < 70 || Math.abs(dx) < 1.8 * Math.abs(dy) || Date.now() - st.t > 700) return;
    const ids = navCurrent.map(n => n.id), i = ids.indexOf(view), j = i + (dx < 0 ? 1 : -1);
    if (i === -1 || j < 0 || j >= ids.length) return;
    setSwipeDir(dx < 0 ? 'left' : 'right');
    navTo(ids[j]);
  };
  useEffect(() => { if (swipeDir) { const t = setTimeout(() => setSwipeDir(null), 400); return () => clearTimeout(t); } }, [swipeDir]);

  if (route.view === 'jugades' && route.player) return (
    <SeasonProvider seasonId={season}>
      <Suspense fallback={<div className="min-h-screen bg-black" />}>
        <JugadesRoute player={route.player} />
      </Suspense>
    </SeasonProvider>
  );

  if (route.view === 'gala') return (
    <Suspense fallback={<div className="min-h-screen bg-[#121212]" />}>
      <Gala page={route.galaPage} />
    </Suspense>
  );

  if (loading) return <LoadingScreen onDone={introDone} />;

  return (
    <div className="min-h-screen text-[#E2E8F0] font-sans pb-24 md:pb-8">
      {/* Fons: llums de l'estadi i un camp molt suau, per no ser negre pla */}
      <div aria-hidden className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
        <div className="absolute -top-[30vh] left-1/2 -translate-x-1/2 w-[160vw] h-[70vh]"
          style={{ background: 'radial-gradient(ellipse at center top, rgba(192,57,43,0.13) 0%, transparent 62%)' }}/>
        <div className="absolute -bottom-[25vh] -right-[20vw] w-[90vw] h-[70vh]"
          style={{ background: 'radial-gradient(ellipse at center, rgba(229,192,123,0.07) 0%, transparent 65%)' }}/>
        <svg viewBox="0 0 200 320" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full"
          fill="none" stroke="#E5C07B" strokeOpacity="0.045" strokeWidth="0.6">
          <path d="M10 10 H190 V310 H10 Z M10 160 H190 M60 10 V52 H140 V10 M60 310 V268 H140 V310 M82 10 V24 H118 V10 M82 310 V296 H118 V310"/>
          <circle cx="100" cy="160" r="30"/>
        </svg>
      </div>
      <Confetti active={confetti} delay={500} />
      <VictoryOverlay match={victory} first={firstWin} />

      {/* ── NAVBAR desktop (top) ── */}
      <nav className="bg-[#1A1A1A] border-b border-[#E5C07B]/15 px-4 md:px-6 sticky top-0 z-50 shadow-xl shadow-black/60"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        <div className="max-w-6xl mx-auto flex items-center justify-between h-14 gap-3">

          {/* Logo — triple clic obre admin */}
          <button onClick={handleLogoClick}
            className="flex items-center gap-2 group shrink-0">
            <img src={`${BASE}escut.svg`} alt="Real Tiesada"
              className="w-8 h-8 drop-shadow-[0_0_8px_rgba(229,192,123,0.3)] group-hover:drop-shadow-[0_0_12px_rgba(229,192,123,0.6)] transition-all" />
            <div className="hidden sm:block">
              <div className="text-base font-black tracking-widest text-[#E5C07B] uppercase leading-none">
                {DATABASE.teamName}
              </div>
              <div className="text-[11px] text-gray-600 tracking-wider">
                {getSeason(season)?.legacy ? `${getSeason(season).label} · ${getSeason(season).period}` : 'Actual'}
              </div>
            </div>
          </button>

          {/* Selector temporada */}
          <SeasonToggle season={season} onChange={handleSeasonChange} />

          {/* Nav desktop */}
          {!getSeason(season)?.legacy && (
            <div className="hidden md:flex items-center gap-0.5">
              {navCurrent.map(n => (
                <button key={n.id} onClick={() => navTo(n.id)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                    activeNavId === n.id
                      ? 'bg-[#E5C07B]/15 text-[#E5C07B]'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
                  {n.icon} {n.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Breadcrumb match */}
        {isMatch && !mobil && !getSeason(season)?.legacy && (
          <div className="max-w-6xl mx-auto pb-2 flex items-center gap-2 text-xs text-gray-500 px-1">
            <button onClick={() => navTo('dashboard')} className="hover:text-[#E5C07B] transition-colors">
              Estadístiques
            </button>
            <span>/</span>
            <span className="text-[#E5C07B]">{view.jornada} vs {view.opponent}</span>
          </div>
        )}
      </nav>

      {/* ── CONTINGUT ── */}
      <main className="max-w-6xl mx-auto px-3 md:px-6 py-5 md:py-8">
        <SeasonProvider seasonId={season}>
          {/* El panel admin viu dins del provider: escriu sobre la temporada activa */}
          {showAdmin && (
            <Suspense fallback={null}>
              <AdminPanel onClose={() => setShowAdmin(false)}/>
            </Suspense>
          )}
          <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center text-sm text-gray-500">Carregant…</div>}>
          {!getSeason(season)?.legacy && (
            // La clau canvia amb la pantalla: el fos d'entrada es torna a fer a cada navegació
            <div key={[mobil, route.taula, route.view, route.matchId, route.tacticTab, route.drillId, route.rival].join('|')}
              className={`animate-page${swipeDir ? ' animate-page-' + swipeDir : ''}`}
              onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
              {view === 'dashboard'     && (mobil ? <IniciMobil/> : <GlobalDashboard onSelectMatch={handleSelectMatch} />)}
              {view === 'dades'         && (mobil ? <DadesMobil taula={route.taula}/> : <GlobalDashboard onSelectMatch={handleSelectMatch} />)}
              {view === 'squad'         && <Squad openPlayer={route.player} />}
              {view === 'compare'       && <Compare a={route.a} b={route.b} />}
              {view === 'clasificacion' && (mobil ? <LligaMobil/> : <Clasificacion />)}
              {view === 'calendari'     && <Calendari />}
              {view === 'rivals'        && <Rivals slug={route.rival} />}
              {view === 'mvp'           && <MvpPage />}
              {view === 'heatmap'       && <GoalHeatmap />}
              {view === 'galeria'       && <Galeria />}
              {view === 'pissarra'      && <Pissarra tab={route.tacticTab} drillId={route.drillId} />}
              {isMatch                  && <MatchDetail match={view} onBack={() => navTo('dashboard')} onNavigate={handleSelectMatch} />}
            </div>
          )}
          {getSeason(season)?.legacy && <Split1Dashboard />}
          </Suspense>
        </SeasonProvider>
      </main>

      {/* ── FOOTER desktop ── */}
      <footer className="hidden md:block border-t border-white/5 mt-8 py-5 text-center">
        <div className="flex items-center justify-center gap-2 mb-1">
          <img src={`${BASE}escut.svg`} alt="" className="w-5 h-5 opacity-40" />
          <span className="text-gray-600 text-xs font-bold tracking-widest uppercase">{DATABASE.teamName}</span>
        </div>
        <p className="text-gray-700 text-xs">Estadístiques internes · No oficial</p>
        <p className="text-gray-700 text-[11px] mt-1">
          Patrocinat per <span className="text-[#E5C07B]/50 font-bold">Cal Sendra</span>
        </p>
      </footer>

      {/* ── BOTTOM NAV mòbil ── */}
      {!getSeason(season)?.legacy && (!isMatch || mobil) && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#1a1a1a]/95 backdrop-blur-sm border-t border-white/10">
          <div className="flex items-stretch h-16">
            {navCurrent.map(n => (
              <button key={n.id} onClick={() => navTo(n.id)}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-all ${
                  activeNavId === n.id ? 'text-[#E5C07B]' : 'text-gray-600 hover:text-gray-300'}`}>
                <span className="text-lg leading-none">{n.icon}</span>
                <span className="text-[10px] font-semibold leading-none tracking-wide">
                  {n.label.split(' ')[0]}
                </span>
                {activeNavId === n.id && (
                  <div className="absolute bottom-0 w-8 h-0.5 rounded-full bg-[#E5C07B]"
                    style={{ bottom: 0 }}/>
                )}
              </button>
            ))}
          </div>
          {/* safe area iOS */}
          <div className="h-safe-bottom bg-[#1a1a1a]/95" style={{ height: 'env(safe-area-inset-bottom, 0px)' }}/>
        </div>
      )}

      {/* Bottom nav quan hi ha match obert — botó enrere */}
      {!getSeason(season)?.legacy && isMatch && !mobil && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#1a1a1a]/95 backdrop-blur-sm border-t border-white/10">
          <button onClick={() => navTo('dashboard')}
            className="w-full h-14 flex items-center justify-center gap-2 text-[#E5C07B] text-sm font-bold">
            ← Tornar a Estadístiques
          </button>
        </div>
      )}
    </div>
  );
}
