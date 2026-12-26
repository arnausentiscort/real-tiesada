import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { BarChart3, CalendarDays, Presentation, Shield, Trophy, Users } from 'lucide-react';
import Inici            from './components/inici/Inici.jsx';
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
  Dades:           () => import('./components/Dades.jsx'),
  Pissarra:        () => import('./components/Pissarra.jsx'),
};
const MatchDetail     = lazy(pages.MatchDetail);
const Squad           = lazy(pages.Squad);
const Clasificacion   = lazy(pages.Clasificacion);
const Calendari       = lazy(pages.Calendari);
const Rivals          = lazy(pages.Rivals);
const Dades           = lazy(pages.Dades);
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

// Els tres splits sempre a la vista; el que es mira, en grana
function SeasonToggle({ season, onChange }) {
  return (
    <div role="group" aria-label="Temporada" className="flex rounded-xl bg-ink-800 p-0.5">
      {SEASONS.map(s => (
        <button key={s.id} type="button" aria-pressed={season === s.id} disabled={s.disabled} onClick={() => onChange(s.id)}
          className={`min-h-[40px] px-2.5 sm:px-3 rounded-[10px] leading-tight whitespace-nowrap transition-colors ${season === s.id ? 'bg-garnet text-white' : 'text-sorra hover:text-crema hover:bg-ink-800'}`}>
          <b className="block text-[14px]">{s.label}</b><span className={`hidden md:block text-[12px] ${season === s.id ? 'text-white/85' : 'text-pols'}`}>{s.period}</span></button>))}
    </div>
  );
}

// Els sis llocs de sempre. Totes les dades són a Stats
const NAV = [
  { id: 'dashboard', label: 'Stats', Icon: BarChart3, views: ['dashboard', 'dades', 'heatmap', 'galeria', 'mvp'] },
  { id: 'squad', label: 'Plantilla', Icon: Users, views: ['squad', 'compare'] },
  { id: 'clasificacion', label: 'Classificació', Icon: Trophy, views: ['clasificacion'] },
  { id: 'calendari', label: 'Calendari', Icon: CalendarDays, views: ['calendari'] },
  { id: 'rivals', label: 'Rivals', Icon: Shield, views: ['rivals'] },
  { id: 'pissarra', label: 'Tàctica', Icon: Presentation, views: ['pissarra'] },
];
const ORDRE = ['dashboard', 'squad', 'clasificacion', 'calendari', 'rivals', 'pissarra'];

// L'arrencada animada, un cop al dia
const INTRO_KEY = 'rt:intro';
const avui = new Date().toDateString();
const introVista = (() => { try { return localStorage.getItem(INTRO_KEY) === avui; } catch { return false; } })();

export default function App() {
  const [loading, setLoading]   = useState(!introVista);
  const [route, setRoute]       = useState(parseHash);
  const [season, setSeason]     = useState(CURRENT_SEASON_ID);
  const [confetti, setConfetti] = useState(false);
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    goTo(next);
  };
  const handleSelectMatch = (match) => goTo('/partit/' + encodeURIComponent(match.id));
  // Les llistes existeixen a tots els splits: es queden on són
  const handleSeasonChange = (s) => {
    setSeason(s);
    if (getSeason(s)?.legacy || route.player || !['squad', 'clasificacion', 'calendari', 'dades', 'heatmap', 'galeria', 'mvp'].includes(route.view)) navTo('dashboard');
  };

  // Una jugada oberta o la pissarra, al mòbil, es queden tota la pantalla: s'hi surt amb la fletxa
  const ple = view === 'pissarra' && (route.drillId || route.tacticTab === 'pissarra');
  const activeNav = isMatch ? 'dashboard' : NAV.find(n => n.views.includes(view))?.id || 'dashboard';
  const legacy = getSeason(season)?.legacy;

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
    const ids = ORDRE, i = ids.indexOf(view), j = i + (dx < 0 ? 1 : -1);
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
    <Suspense fallback={<div className="fosc min-h-screen bg-ink-900" />}>
      <div className="fosc min-h-screen bg-ink-900"><Gala page={route.galaPage} /></div>
    </Suspense>
  );

  if (loading) return <LoadingScreen onDone={introDone} />;

  return (
    <div className={`min-h-screen text-crema font-sans ${ple ? 'pb-2 md:pb-28' : legacy ? 'pb-10' : 'pb-28'} lg:pb-10`}>
      <a href="#contingut" onClick={e => { e.preventDefault(); document.getElementById('contingut')?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:bg-gold focus:text-ink-950 focus:px-4 focus:py-3 focus:rounded-lg">Anar al contingut</a>
      <Confetti active={confetti} delay={500} />
      <VictoryOverlay match={victory} first={firstWin} />

      <nav aria-label="Principal" className={`${ple ? 'hidden md:block' : ''} fosc bg-ink-950 border-b border-ratlla px-3 md:px-6 sticky top-0 z-50`}
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        <div className="max-w-6xl mx-auto flex items-center h-[52px] md:h-16 gap-2">
          {/* Triple clic: admin */}
          <button onClick={handleLogoClick} className="flex items-center gap-3 shrink-0 min-h-[44px] pr-2" aria-label="Real Tiesada, inici">
            <img src={`${BASE}escut.svg`} alt="" className="w-8 h-9 object-contain" />
            <span className="font-display font-extrabold text-xl md:text-2xl leading-none nom-club inline lg:hidden xl:inline">{DATABASE.teamName}</span>
          </button>
          {!legacy && (
            <div className="hidden lg:flex items-stretch h-full xl:ml-3">
              {NAV.map(n => (
                <button key={n.id} onClick={() => navTo(n.id)} aria-current={activeNav === n.id ? 'page' : undefined}
                  className={`px-3 font-semibold border-b-2 transition-colors ${activeNav === n.id ? 'text-crema border-garnet' : 'text-sorra border-transparent hover:text-crema'}`}>{n.label}</button>
              ))}
            </div>
          )}
          <span className="flex-1"/>
          <SeasonToggle season={season} onChange={handleSeasonChange} />
        </div>
      </nav>

      {/* ── CONTINGUT ── */}
      <main id="contingut" tabIndex={-1} className={`max-w-6xl mx-auto px-4 md:px-6 md:py-10 outline-none ${ple ? 'pt-[max(0.5rem,env(safe-area-inset-top))]' : 'py-3'}`}>
        {season !== CURRENT_SEASON_ID && <p className={`${ple ? 'mob:hidden' : ''} -mt-1 mb-6 flex flex-wrap items-center gap-x-3 text-sorra`}>Mires l'{getSeason(season)?.label}, ja acabat. <button type="button" onClick={() => handleSeasonChange(CURRENT_SEASON_ID)} className="min-h-[44px] font-semibold text-gold">Tornar a l'actual</button></p>}
        <SeasonProvider seasonId={season}>
          {/* El panel admin viu dins del provider: escriu sobre la temporada activa */}
          {showAdmin && (
            <Suspense fallback={null}>
              <AdminPanel onClose={() => setShowAdmin(false)}/>
            </Suspense>
          )}
          <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center text-pols">Carregant…</div>}>
          {!getSeason(season)?.legacy && (
            // La clau canvia amb la pantalla: el fos d'entrada es torna a fer a cada navegació
            <div key={[route.view, route.matchId, route.tacticTab, route.drillId, route.rival].join('|')}
              className={`animate-page${swipeDir ? ' animate-page-' + swipeDir : ''}`}
              onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
              {view === 'dashboard'     && <Inici />}
              {view === 'dades'         && <Dades onSelectMatch={handleSelectMatch} />}
              {view === 'squad'         && <Squad openPlayer={route.player} />}
              {view === 'compare'       && <Compare a={route.a} b={route.b} />}
              {view === 'clasificacion' && <Clasificacion />}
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

      <footer className={`${ple ? 'mob:hidden' : ''} max-w-6xl mx-auto px-4 md:px-6 mt-8 pt-4 border-t border-ratlla flex flex-wrap items-center justify-between gap-3 text-pols`}>
        <span>Estadístiques internes, no oficials</span><span>Patrocina Cal Sendra</span>
      </footer>

      {!legacy && (
        <div className={`${ple ? 'hidden md:block' : ''} fosc lg:hidden fixed bottom-0 inset-x-0 z-50 bg-ink-950 border-t border-ratlla`} style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
          <nav aria-label="Seccions" className="flex items-stretch h-[60px]">
            {NAV.map(({ id, label, Icon }) => {
              const on = activeNav === id;
              return <button key={id} onClick={() => navTo(id)} aria-current={on ? 'page' : undefined}
                className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-1 transition-colors ${on ? 'text-garnet-clar' : 'text-sorra'}`}>
                <Icon className="w-[22px] h-[22px]" strokeWidth={on ? 2.25 : 1.75}/><span className="text-[12px] font-semibold leading-none tracking-[-0.01em]">{label}</span></button>;
            })}
          </nav>
        </div>
      )}
    </div>
  );
}
