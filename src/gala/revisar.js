import { DATABASE_S3 } from '../seasons/s3/index.js';
import { awardById } from './premis.js';

const short = (n) => (n || '').split(' ')[0];
const jornada = (m) => (m.jornada || '').replace('Jornada ', 'J');
const sec = (t) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };

const withVideo = () => DATABASE_S3.matches.filter((m) => m.youtubeId);

function passades() {
  const out = [];
  for (const m of withVideo()) {
    const goals = (m.events?.goals || []).filter((g) => g.type === 'favor');
    for (const g of goals) {
      if (!g.assist) continue;
      out.push({ match: m.id, time: g.time, players: [g.assist, g.scorer], title: `${short(g.assist)} → ${short(g.scorer)}`, tag: 'Gol' });
    }
    const shots = Object.entries(m.shots || {}).flatMap(([n, a]) => a.map((s) => ({ ...s, who: n })));
    for (const [from, list] of Object.entries(m.keyPasses || {})) {
      for (const kp of list) {
        const s = shots.find((x) => x.who !== from && Math.abs(sec(x.time) - sec(kp.time)) <= 3);
        if (!s || !(s.onTarget || s.post)) continue;
        if (goals.some((g) => Math.abs(sec(g.time) - sec(kp.time)) <= 3)) continue;
        out.push({ match: m.id, time: kp.time, players: [from, s.who], title: `${short(from)} → ${short(s.who)}`, tag: s.post ? 'Al pal' : 'Xut a porta' });
      }
    }
  }
  return out;
}

function parades() {
  const out = [];
  for (const m of withVideo()) {
    for (const r of m.events?.retransmissio || []) {
      if (!/atur|parad|atrapa|una mà/i.test(r.text) || /atura el joc|per aturar/i.test(r.text)) continue;
      const who = (r.players || []).find((p) => /Ribes|Medina/.test(p)) || (/Medina/.test(r.text) ? 'Joan Medina' : 'Joan Ribes');
      const generic = /^Aturada d'en/i.test(r.text);
      out.push({ match: m.id, time: r.time, players: [who], title: generic ? `Aturada de ${who.split(' ').pop()}` : r.text.replace(/\s*[\u{1F300}-\u{1FAFF}☀-➿]+/gu, '').trim(), tag: who.split(' ').pop() });
    }
  }
  return out;
}

const BUILD = { passada: passades, parada: parades };

export const REVIEW_AWARDS = ['passada', 'parada'];

export function reviewPool(awardId) {
  const award = awardById(awardId);
  const chosen = new Set((award?.candidates || []).map((c) => `${c.match} ${c.time}`));
  const seen = new Set();
  return BUILD[awardId]()
    .filter((x) => { const k = `${x.match} ${x.time}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .map((x) => {
      const m = DATABASE_S3.matches.find((mm) => mm.id === x.match);
      return { ...x, key: `${x.match} ${x.time}`, label: `${jornada(m)} · ${m.opponent} · ${x.time}`, chosen: chosen.has(`${x.match} ${x.time}`) };
    });
}
