import { VOTERS, AWARDS } from './premis.js';

// Només en desenvolupament (localStorage 'rt:gala:mock' = '1'): fa el mateix que les funcions de Supabase
const K = 'rt:gala:mockdb';
const codeOf = (n) => n.replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase().padEnd(4, 'X');
const load = () => JSON.parse(localStorage.getItem(K) || '{"open":false,"votes":{}}');
const save = (db) => localStorage.setItem(K, JSON.stringify(db));
const nameOf = (code) => VOTERS.find(n => codeOf(n) === (code || '').trim().toUpperCase()) || null;

function ranking(db, award) {
  const r = {};
  for (const v of Object.values(db.votes)) {
    const picks = v[award]; if (!picks) continue;
    picks.forEach((p, i) => {
      r[p] ??= { pick: p, points: 0, firsts: 0 };
      r[p].points += picks.length === 1 ? 1 : 3 - i;
      if (i === 0) r[p].firsts++;
    });
  }
  return Object.values(r);
}

export const mock = {
  gala_login: ({ p_code }) => nameOf(p_code),
  gala_my_votes: ({ p_code }) => Object.entries(load().votes[nameOf(p_code)] || {}).map(([award, picks]) => ({ award, picks })),
  gala_vote: ({ p_code, p_award, p_picks }) => {
    const db = load(), n = nameOf(p_code);
    if (!n) throw new Error('Codi incorrecte');
    if (db.open) throw new Error('La votació ja és tancada');
    if (p_picks.includes(n)) throw new Error('No et pots votar a tu mateix');
    (db.votes[n] ??= {})[p_award] = p_picks; save(db); return null;
  },
  gala_status: () => { const db = load(); const done = Object.keys(db.votes).sort(); return { open: db.open, voters: done.length, total: VOTERS.length, done }; },
  gala_open: ({ p_admin }) => { if (p_admin !== 'ADMIN') return false; const db = load(); db.open = true; save(db); return true; },
  gala_finalists: ({ p_award, p_n }) => {
    const db = load(); if (!db.open) return [];
    const r = ranking(db, p_award).sort((a, b) => b.points - a.points);
    const cut = r[Math.min(p_n, r.length) - 1]?.points ?? 0;
    return r.filter(x => x.points >= cut).map(x => ({ pick: x.pick })).sort((a, b) => a.pick.localeCompare(b.pick));
  },
  gala_winner: ({ p_award }) => {
    const db = load(); if (!db.open) return [];
    const r = ranking(db, p_award).sort((a, b) => b.points - a.points || b.firsts - a.firsts);
    if (!r.length) return [];
    return r.filter(x => x.points === r[0].points && x.firsts === r[0].firsts).map(x => ({ pick: x.pick, points: x.points }));
  },
};

export const mockCodes = () => Object.fromEntries(VOTERS.map(n => [n, codeOf(n)]));

// Versió de prova: vots inventats de tothom, perquè l'escenari tingui què ensenyar
export function seedProva() {
  const sh = (a) => [...a].sort(() => Math.random() - 0.5);
  const votes = {};
  for (const v of VOTERS) {
    votes[v] = {};
    for (const a of AWARDS) {
      const pool = a.kind === 'play' ? a.candidates.map(c => c.id) : (a.pool || VOTERS).filter(n => n !== v);
      votes[v][a.id] = sh(pool).slice(0, a.format === 'top3' ? 3 : 1);
    }
  }
  save({ open: false, votes });
}
export const resetProva = seedProva;
export const provaCode = codeOf;
export function clearVotesOf(name) {
  const db = load();
  delete db.votes[name];
  save(db);
}
