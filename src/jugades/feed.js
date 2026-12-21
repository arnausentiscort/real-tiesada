import { parseTime } from '../utils.js';
import { defenseType } from '../defensa.js';

export const PRE = 6;
export const LEN = 20;

export const TEAM = 'Equip';
const FEED_DEFENSE = new Set(['recAccio', 'recPos', 'salvada', 'salvadaGol']);

export const KINDS = {
  gol: 'Gol',
  assistencia: 'Assistència',
  pal: 'Xut al pal',
  porta: 'Xut a porta',
  fora: 'Xut fora',
  passada: 'Passada clau',
  regat: 'Regat',
  sortida: 'Sortida jugant',
  defensa: 'Defensa',
  moment: 'Moment',
};

const WEIGHTS = {
  gol: 100,
  assistencia: 80,
  pal: 70,
  porta: 55,
  regat: 45,
  passada: 40,
  sortida: 50,
  defensa: 42,
  moment: 35,
  fora: 20,
};

const MONTHS = {
  gen: 0, ene: 0, jan: 0,
  feb: 1,
  mar: 2,
  abr: 3, apr: 3,
  mai: 4, may: 4,
  jun: 5,
  jul: 6,
  ago: 7, aug: 7,
  set: 8, sep: 8,
  oct: 9,
  nov: 10,
  des: 11, dic: 11, dec: 11,
};

const MERGE_WINDOW = 12;

function samePlayer(a, b) {
  return typeof a === 'string' && typeof b === 'string' && a.trim() === b.trim();
}

function getPlayerEntries(map, playerName) {
  if (!map || typeof map !== 'object') return [];
  if (Array.isArray(map[playerName])) return map[playerName];
  for (const [key, list] of Object.entries(map)) {
    if (samePlayer(key, playerName) && Array.isArray(list)) return list;
  }
  return [];
}

function formatSubtitle(match) {
  const parts = [];
  if (match.split) parts.push(match.split);
  if (match.jornada) {
    const m = String(match.jornada).trim().match(/^jornada\s+(\d+)$/i);
    parts.push(m ? `J${m[1]}` : String(match.jornada).trim());
  }
  if (match.opponent) {
    parts.push(String(match.opponent).trim());
  }
  if (match.result) {
    parts.push(String(match.result).trim().replace(/\s*-\s*/g, '-'));
  }
  return parts.join(' · ');
}

function matchRecency(match, index) {
  if (match.date) {
    const str = String(match.date).trim();
    const iso = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) {
      return Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    }
    const text = str.match(/^(\d{1,2})\s+([A-Za-zÀ-ÿ]{3,})\.?\s+(\d{4})$/);
    if (text) {
      const monthKey = text[2].slice(0, 3).toLowerCase();
      if (monthKey in MONTHS) {
        return Date.UTC(Number(text[3]), MONTHS[monthKey], Number(text[1]));
      }
    }
    const slash = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (slash) {
      return Date.UTC(Number(slash[3]), Number(slash[2]) - 1, Number(slash[1]));
    }
    const parsed = Date.parse(str);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const idMatch = String(match.id || '').match(/s(\d+)-j(\d+)/i);
  if (idMatch) {
    return Number(idMatch[1]) * 10000 + Number(idMatch[2]);
  }
  return index;
}

function collectMatchEvents(match, playerName) {
  const events = [];

  const pushEvent = (time, kind, title, players, description = '') => {
    if (!time) return;
    const t = parseTime(time);
    if (!Number.isFinite(t) || t < 0) return;
    events.push({
      t,
      time,
      kind,
      weight: WEIGHTS[kind],
      title,
      players: players.filter(Boolean),
      description: description ? String(description).trim() : '',
    });
  };

  // «Equip»: els moments de la crònica que no nomenen ningú (jugades col·lectives, del rival...)
  if (playerName === TEAM) {
    for (const r of match.events?.retransmissio || []) {
      if (!r || (r.players || []).length) continue;
      if (/^(mitja part|comença la segona|final del partit|s'acaba el partit)/i.test(String(r.text || '').trim())) continue;
      pushEvent(r.time, 'moment', r.type === 'dolenta' ? 'Moment a millorar' : "Jugada d'equip", [], r.text);
    }
    return events;
  }

  const goals = match.events?.goals;
  if (Array.isArray(goals)) {
    for (const g of goals) {
      if (g?.type !== 'favor') continue;
      if (samePlayer(g.scorer, playerName)) {
        pushEvent(g.time, 'gol', 'Gol', [g.scorer, g.assist], g.notes);
      }
      if (samePlayer(g.assist, playerName)) {
        const title = g.scorer ? `Assistència a ${g.scorer}` : 'Assistència';
        pushEvent(g.time, 'assistencia', title, [g.assist, g.scorer], g.notes);
      }
    }
  }

  for (const s of getPlayerEntries(match.shots, playerName)) {
    if (!s) continue;
    const kind = s.post ? 'pal' : s.onTarget ? 'porta' : 'fora';
    pushEvent(s.time, kind, KINDS[kind], [playerName]);
  }

  for (const p of getPlayerEntries(match.keyPasses, playerName)) {
    if (!p) continue;
    pushEvent(p.time, 'passada', KINDS.passada, [playerName]);
  }

  for (const d of getPlayerEntries(match.dribbles, playerName)) {
    if (!d) continue;
    pushEvent(d.time, 'regat', KINDS.regat, [playerName]);
  }

  for (const d of getPlayerEntries(match.defense, playerName)) {
    // només les que val la pena veure: robatoris, recuperacions i salvades (fora talls, pressions i pèrdues)
    if (!d || !FEED_DEFENSE.has(d.type)) continue;
    pushEvent(d.time, 'defensa', defenseType(d.type)?.label || KINDS.defensa, [playerName]);
  }

  const urlTime = (url) => {
    const t = Number(String(url || '').match(/[?&]t=(\d+)/)?.[1]);
    return Number.isFinite(t) && t > 0 ? `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : null;
  };
  const words = playerName.split(' ');
  const isOld = (n) => typeof n === 'string' && (n === words[0] || n === words[words.length - 1]);
  if (Array.isArray(match.highlights)) {
    for (const g of match.goals || []) {
      if (g?.type !== 'favor') continue;
      if (isOld(g.scorer)) pushEvent(urlTime(g.videoUrl), 'gol', 'Gol', [playerName, g.assist], g.details);
      if (isOld(g.assist)) pushEvent(urlTime(g.videoUrl), 'assistencia', g.scorer ? `Assistència a ${g.scorer}` : 'Assistència', [playerName, g.scorer], g.details);
    }
    for (const h of match.highlights) {
      if (isOld(h?.player)) pushEvent(urlTime(h.videoUrl), 'moment', 'Moment destacat', [playerName], h.details);
    }
  }

  const cronica = match.events?.retransmissio;
  if (Array.isArray(cronica)) {
    for (const r of cronica) {
      if (!r || !Array.isArray(r.players)) continue;
      if (r.players.some((p) => samePlayer(p, playerName))) {
        const k = KINDS[r.kind] ? r.kind : 'moment';
        pushEvent(r.time, k, k === 'moment' ? 'Moment destacat' : KINDS[k], r.players, r.text);
      }
    }
  }

  return events;
}

function mergeMatchEvents(events) {
  const ordered = [...events].sort((a, b) => b.weight - a.weight || a.t - b.t);
  const used = new Array(ordered.length).fill(false);
  const clusters = [];

  for (let i = 0; i < ordered.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const primary = ordered[i];
    const group = [primary];

    for (let j = i + 1; j < ordered.length; j++) {
      if (used[j]) continue;
      if (Math.abs(ordered[j].t - primary.t) < MERGE_WINDOW) {
        used[j] = true;
        group.push(ordered[j]);
      }
    }

    clusters.push({ primary, group });
  }

  return clusters;
}

export function buildFeed(db, playerName) {
  if (!db?.matches || !Array.isArray(db.matches) || !playerName) return [];

  const target = playerName.trim();
  if (!target) return [];

  const items = [];

  db.matches.forEach((match, matchIndex) => {
    if (!match?.youtubeId) return;

    const rawEvents = collectMatchEvents(match, target);
    if (rawEvents.length === 0) return;

    const offset = Number(match.videoOffset) || 0;
    const subtitle = formatSubtitle(match);
    const recency = matchRecency(match, matchIndex);
    const clusters = mergeMatchEvents(rawEvents);

    for (const { primary, group } of clusters) {
      const start = Math.max(0, Math.floor(primary.t + offset - PRE));
      const end = start + LEN;
      const tags = [];
      const players = [];
      let description = '';

      for (const ev of group) {
        if (!tags.includes(ev.kind)) tags.push(ev.kind);
        for (const p of ev.players) {
          if (!players.includes(p)) players.push(p);
        }
        if (!description && ev.description) {
          description = ev.description;
        }
      }

      const play = {
        // la defensa no canvia l'id d'una jugada que ja existia (les marques hi van lligades)
        id: `${match.id}@${Math.round((group.filter((e) => e.kind !== 'defensa').sort((a, b) => b.weight - a.weight)[0] || primary).t)}`,
        matchId: match.id,
        split: match.split || null,
        youtubeId: match.youtubeId,
        time: primary.time,
        t: primary.t + offset,
        start,
        end,
        kind: primary.kind,
        tags,
        title: primary.title,
        subtitle,
        players,
        weight: primary.weight,
        ...(description ? { description } : {}),
      };

      items.push({ play, recency, t: primary.t });
    }
  });

  items.sort((a, b) => (
    b.play.weight - a.play.weight ||
    b.recency - a.recency ||
    a.t - b.t
  ));

  return items.map((entry) => entry.play);
}
