// ── Routing per hash ──────────────────────────────────────────────
// Sense llibreria: #/tactica/<jugada> és enllaçable (es pot enviar pel
// grup) i el botó enrere del mòbil torna enrere dins l'app en lloc de
// sortir-ne. Viu en un mòdul propi perquè els components puguin navegar
// sense importar App.jsx i muntar un cicle d'imports.

export const HASH_FOR = {
  dashboard:     '/',
  squad:         '/plantilla',
  clasificacion: '/classificacio',
  calendari:     '/calendari',
  rivals:        '/rivals',
  mvp:           '/mvp',
  heatmap:       '/mapa',
  galeria:       '/galeria',
  pissarra:      '/tactica/pissarra',
  dades:         '/dades',
};

const VIEW_FOR = {
  plantilla:     'squad',
  classificacio: 'clasificacion',
  calendari:     'calendari',
  rivals:        'rivals',
  mvp:           'mvp',
  mapa:          'heatmap',
  galeria:       'galeria',
};

export function parseHash() {
  const parts = (window.location.hash || '').replace(/^#/, '').split('/').filter(Boolean);
  if (!parts.length) return { view: 'dashboard' };
  const [head, ...rest] = parts;
  if (head === 'tactica') {
    return rest[0] === 'pissarra'
      ? { view: 'pissarra', tacticTab: 'pissarra' }
      : { view: 'pissarra', tacticTab: 'jugades', drillId: rest[0] ? decodeURIComponent(rest[0]) : null };
  }
  if (head === 'plantilla') return { view: 'squad', player: rest[0] ? decodeURIComponent(rest[0]) : null };
  if (head === 'cara-a-cara') return { view: 'compare', a: rest[0] ? decodeURIComponent(rest[0]) : null, b: rest[1] ? decodeURIComponent(rest[1]) : null };
  if (head === 'jugades') return { view: 'jugades', player: rest[0] ? decodeURIComponent(rest[0]) : null };
  if (head === 'gala') return { view: 'gala', galaPage: rest[0] || 'home' };
  if (head === 'dades') return { view: 'dades', taula: rest[0] === 'taula' };
  if (head === 'rivals') return { view: 'rivals', rival: rest[0] ? decodeURIComponent(rest[0]) : null };
  if (head === 'partit') return { view: 'match', matchId: rest[0] ? decodeURIComponent(rest[0]) : null };
  return { view: VIEW_FOR[head] || 'dashboard' };
}

let moved = false;
export const goTo = (path) => { moved = true; window.location.hash = path; };

// Tornar d'on venies; si s'hi ha entrat directament amb un enllaç, a `path`
export const goBack = (path) => {
  if (moved && window.history.length > 1) window.history.back();
  else window.location.replace('#' + path);
};
