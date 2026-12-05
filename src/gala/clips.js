import { parseTime } from '../utils.js';
import { CLIP_PRE, CLIP_LEN } from './premis.js';
import { DATABASE_S3 } from '../seasons/s3/index.js';

export const matchById = (id) => DATABASE_S3.matches.find(m => m.id === id);

// Clip de YouTube en bucle: inici i final dins del vídeo del partit
export function clipFor(matchId, time, pre = CLIP_PRE, len = CLIP_LEN) {
  const m = matchById(matchId);
  if (!m?.youtubeId) return null;
  const start = Math.max(0, parseTime(time) + (m.videoOffset || 0) - pre);
  return { youtubeId: m.youtubeId, start, end: start + len, match: m };
}

export const embedUrl = ({ youtubeId, start, end }, { autoplay = true, mute = true } = {}) =>
  `https://www.youtube-nocookie.com/embed/${youtubeId}?start=${start}&end=${end}&autoplay=${autoplay ? 1 : 0}&mute=${mute ? 1 : 0}&controls=0&rel=0&modestbranding=1&playsinline=1&loop=1&playlist=${youtubeId}`;

// Clips d'un jugador: els seus gols i assistències amb vídeo (els més recents primer)
export function playerClips(name, max = 3) {
  const out = [];
  for (const m of [...DATABASE_S3.matches].reverse()) {
    for (const g of m.events?.goals || []) {
      if (g.type !== 'favor' || (g.scorer !== name && g.assist !== name) || !m.youtubeId) continue;
      out.push({ ...clipFor(m.id, g.time), label: `${g.scorer === name ? 'Gol' : 'Assistència'} · ${m.jornada} · ${m.opponent}`, isGoal: g.scorer === name });
    }
  }
  out.sort((a, b) => b.isGoal - a.isGoal);
  // Sense prou gols ni assistències: les seves bones accions de la crònica
  for (const m of [...DATABASE_S3.matches].reverse()) {
    if (out.length >= max || !m.youtubeId) break;
    for (const r of m.events?.retransmissio || []) {
      if (out.length >= max) break;
      if (r.type !== 'bona' || !(r.players || []).includes(name)) continue;
      out.push({ ...clipFor(m.id, r.time), label: `${r.text.length > 60 ? r.text.slice(0, 57) + '…' : r.text} · ${m.jornada}`, isGoal: false });
    }
  }
  return out.slice(0, max);
}
