import { DATABASE_S3 } from '../seasons/s3/index.js';
import { awardById } from './premis.js';

const jornada = (m) => (m.jornada || '').replace('Jornada ', 'J');
const c = (match, time, title, players, tag) => ({ match: `s3-${match}`, time, title, players, tag });

// Partits amb molts comentaris a la crònica: només les jugades que la crònica destaca.
// Partits amb pocs comentaris: entra tot, perquè s'hi poden haver colat coses bones.
const DENSE = (m) => (m.events?.retransmissio || []).length >= 25;
const sec = (t) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
const short = (n) => n.split(' ')[0];

const BEST = {
  passada: [
    c('j12-fc-manguito', '27:31', 'Coro la obre per a Chengzhi i míssil', ['Coro', 'Chengzhi Li'], 'Gol'),
    c('j12-fc-manguito', '26:25', 'Serginho treu de banda i sombrerito de Coro', ['Serginho', 'Coro'], 'Gol'),
    c('j12-fc-manguito', '12:11', 'Sentis la juga ràpid per a Coro', ['Arnau Sentis', 'Coro'], 'Gol'),
    c('j12-fc-manguito', '51:27', 'Coro per a Miró, el 6-6', ['Coro', 'Roger Miro'], 'Gol'),
    c('j12-fc-manguito', '51:59', 'Medina per a Coro, el 7-6', ['Joan Medina', 'Coro'], 'Gol'),
    c('j12-fc-manguito', '34:03', 'Ivan troba Sentis a l’esquena de tothom', ['Ivan Mico', 'Arnau Sentis'], 'Xut a porta'),
    c('j12-fc-manguito', '07:39', 'La jugada històrica: Pau per a Coro', ['Pau Ibañez', 'Coro'], 'Al pal'),
    c('j12-fc-manguito', '08:00', 'Medina per a Chengzhi, xut al pal', ['Joan Medina', 'Chengzhi Li'], 'Al pal'),
    c('j9-gola-seca-fc', '35:59', 'Pau per a Lluc, el 3-1', ['Pau Ibañez', 'Lluc'], 'Gol'),
    c('j9-gola-seca-fc', '45:53', 'Lluc deixa Miró sol davant del porter', ['Lluc', 'Roger Miro'], 'Xut a porta'),
  ],
  parada: [
    c('j12-fc-manguito', '14:01', 'El paradón a córner', ['Joan Ribes'], 'Ribes'),
    c('j12-fc-manguito', '07:00', 'Des del seu propi camp', ['Joan Ribes'], 'Ribes'),
    c('j9-gola-seca-fc', '21:00', 'Ribes es vesteix d’heroi, en dues accions', ['Joan Ribes'], 'Ribes'),
    c('j9-gola-seca-fc', '27:07', 'De porteria a porteria, com un gat', ['Joan Ribes'], 'Ribes'),
  ],
};

function sparse(award) {
  const out = [];
  for (const m of DATABASE_S3.matches) {
    if (!m.youtubeId || DENSE(m)) continue;
    const id = m.id.replace('s3-', '');
    if (award === 'passada') {
      for (const g of m.events?.goals || []) {
        if (g.type !== 'favor' || !g.assist || /No surt al vídeo/.test(g.notes || '')) continue;
        out.push(c(id, g.time, `${short(g.assist)} per a ${short(g.scorer)}`, [g.assist, g.scorer], 'Gol'));
      }
      const shots = Object.entries(m.shots || {}).flatMap(([n, a]) => a.map((x) => ({ ...x, who: n })));
      for (const [from, list] of Object.entries(m.keyPasses || {})) {
        for (const kp of list) {
          const s = shots.find((x) => x.who !== from && x.post && Math.abs(sec(x.time) - sec(kp.time)) <= 3);
          if (s) out.push(c(id, kp.time, `${short(from)} per a ${short(s.who)}, al pal`, [from, s.who], 'Al pal'));
        }
      }
    } else {
      let last = -99;
      for (const r of m.events?.retransmissio || []) {
        if (!/^Aturada d'en|Paradón/i.test(r.text)) continue;
        if (sec(r.time) - last < 20) continue;
        last = sec(r.time);
        const who = /Medina/.test(r.text) || (r.players || []).includes('Joan Medina') ? 'Joan Medina' : 'Joan Ribes';
        out.push(c(id, r.time, /^Aturada/.test(r.text) ? `Aturada de ${who.split(' ').pop()}` : r.text, [who], who.split(' ').pop()));
      }
    }
  }
  return out;
}

const POOLS = Object.fromEntries(Object.keys(BEST).map((a) => [a, [...BEST[a], ...sparse(a)]]));

export const REVIEW_AWARDS = Object.keys(POOLS);

export function reviewPool(awardId) {
  const chosen = new Set((awardById(awardId)?.candidates || []).map((x) => `${x.match} ${x.time}`));
  return POOLS[awardId].map((x) => {
    const m = DATABASE_S3.matches.find((mm) => mm.id === x.match);
    const key = `${x.match} ${x.time}`;
    return { ...x, key, label: `${jornada(m)} · ${m.opponent} · ${x.time}`, chosen: chosen.has(key) };
  });
}
