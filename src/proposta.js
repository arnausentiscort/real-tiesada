// Propostes per al mòbil: ?inici=1&cronica=2&plantilla=3&lliga=1 (sense paràmetres, la web de sempre)
const q = new URLSearchParams(window.location.search);
const mobil = window.matchMedia('(max-width: 767px)').matches;
const v = k => (mobil ? Number(q.get(k)) || 0 : 0);
export const P = { inici: v('inici'), cronica: v('cronica'), plantilla: v('plantilla'), lliga: v('lliga'), dades: v('dades') };
P.on = Object.values(P).some(Boolean);
