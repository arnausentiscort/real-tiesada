// ── Dades d'un partit a l'admin ───────────────────────────────────
// Del fitxer del partit al formulari, del formulari al fitxer, i tot el que es
// pot saber sense preguntar. Sense React: es pot provar sol.
import { normTime, toSec, sameSet, lineupAt } from './matchTime.js';

// On viu cada temporada al repo. Els partits sempre són un fitxer per
// partit; l'índex és qui els importa i els posa a `matches`.
export const SEASON_PATHS = {
  s1: { indexPath: 'src/data_s1.js',        matchesDir: 'src/matches'            },
  s2: { indexPath: 'src/data.js',           matchesDir: 'src/matches'            },
  s3: { indexPath: 'src/seasons/s3/index.js', matchesDir: 'src/seasons/s3/matches' },
};

// El fitxer d'un partit és el seu id sense el prefix de temporada:
// "s3-j1-polanco" → "j1-polanco.js"
export const matchFileName = (id) => `${id.replace(/^s\d+-/, '')}.js`;

// Tot el que abans es revisava a mà després de cada partit
export function reviewMatch(match, fieldN) {
  const out = [];
  const add = (level, text) => out.push({ level, text });
  const subs  = match.subs  || [];
  const goals = match.goals || [];
  const ACTIONS = [['shots', 'xut'], ['keyPasses', 'pas clau'], ['dribbles', 'regat'], ['defense', 'acció defensiva']];

  const times = [
    ...subs.map(s => ['canvi', s.time]),
    ...goals.map(g => ['gol', g.time]),
    ...(match.cards   || []).map(c => ['targeta', c.time]),
    ...(match.moments || []).map(m => ['moment', m.time]),
    ...ACTIONS.flatMap(([k, l]) => Object.values(match[k] || {}).flat().map(e => [l, e.time])),
  ];
  times.filter(([, t]) => !normTime(t))
    .forEach(([k, t]) => add('error', `Temps il·legible en un ${k}: "${t || '(buit)'}"`));
  const fixable = times.filter(([, t]) => normTime(t) && normTime(t) !== t);
  if (fixable.length) add('info', `${fixable.length} temps amb un format irregular (${
    fixable.slice(0, 3).map(([, t]) => `"${t}"`).join(', ')}${fixable.length > 3 ? '…' : ''}): es desaran com a MM:SS`);

  if (!subs.length) add('warn', 'Sense canvis: no hi haurà minuts per jugador ni alineació als gols');
  else {
    if (toSec(subs[0].time) !== 0) add('warn', `El primer canvi és al ${subs[0].time}, no al 00:00`);
    for (let i = 1; i < subs.length; i++)
      if (toSec(subs[i].time) < toSec(subs[i - 1].time))
        add('error', `Canvis desordenats: el ${subs[i].time} va darrere del ${subs[i - 1].time}`);
    subs.filter(s => !s._isBreak).forEach(s => {
      const field = (s.onPitch || []).filter(p => p !== s.goalkeeper);
      if (!s.goalkeeper) add('warn', `Canvi del ${s.time}: sense porter`);
      if ((s.onPitch || []).includes(s.goalkeeper)) add('error', `Canvi del ${s.time}: el porter també surt de camp`);
      if (field.length > fieldN) add('error', `Canvi del ${s.time}: ${field.length} de camp, el màxim és ${fieldN}`);
      else if (field.length < fieldN) add('warn', `Canvi del ${s.time}: ${field.length} de camp, en falta${fieldN - field.length > 1 ? 'n' : ''} ${fieldN - field.length}`);
    });
    const last = subs[subs.length - 1];
    if (last._isBreak) add('ok', `El partit acaba al ${normTime(last.time) || last.time}`);
    else add('warn', `Falta el final del partit: l'última alineació (${last.time}) no suma cap minut`);
  }

  const [rf, ra] = (match.result || '').split('-').map(x => parseInt(x, 10));
  const gf = goals.filter(g => g.type === 'favor').length;
  const ga = goals.filter(g => g.type === 'contra').length;
  if (Number.isFinite(rf) && Number.isFinite(ra)) {
    if (rf === gf && ra === ga) add('ok', `Els gols quadren amb el resultat (${gf}-${ga})`);
    else add('error', `El resultat diu ${rf}-${ra}, però hi ha ${gf} gol${gf === 1 ? '' : 's'} a favor i ${ga} en contra`);
  }

  let goalsOk = 0, goalsChecked = 0;
  goals.forEach(g => {
    const a = lineupAt(subs, g.time);
    if (!a) return;
    goalsChecked++;
    if (a.goalkeeper === g.goalkeeper && sameSet(a.onPitch, g.onPitch || [])) goalsOk++;
    else {
      // El cas típic: el gol anotat amb els que entren uns segons després
      const next = subs.find(s => !s._isBreak && toSec(s.time) > toSec(g.time));
      const withNext = next && sameSet(next.onPitch.filter(p => p !== next.goalkeeper), g.onPitch || []);
      add('warn', withNext
        ? `Gol del ${g.time}: té l'alineació que entra al ${next.time}, ${toSec(next.time) - toSec(g.time)} s després`
        : `Gol del ${g.time}: l'alineació no és la del canvi de les ${a.time}`);
    }
    if (g.type === 'favor') {
      if (g.scorer && !a.onPitch.includes(g.scorer)) add('warn', `Gol del ${g.time}: ${g.scorer} no era al camp`);
      if (g.assist && !a.onPitch.includes(g.assist)) add('warn', `Gol del ${g.time}: ${g.assist} (assistència) no era al camp`);
    }
  });
  if (goalsChecked && goalsOk === goalsChecked) add('ok', goalsChecked === 1 ? 'El gol té l\'alineació del moment' : `Els ${goalsChecked} gols tenen l'alineació del moment`);

  let acts = 0, actsOk = 0;
  for (const [k, label] of ACTIONS)
    for (const [p, evs] of Object.entries(match[k] || {}))
      for (const e of evs) {
        const a = lineupAt(subs, e.time);
        if (!a) continue;
        acts++;
        if (a.onPitch.includes(p) || a.goalkeeper === p) actsOk++;
        else add('warn', `${label[0].toUpperCase() + label.slice(1)} del ${e.time}: ${p} no era al camp`);
      }
  if (acts && actsOk === acts) add('ok', acts === 1 ? 'L\'acció és de qui era al camp' : `Les ${acts} accions són de gent que era al camp`);
  return out;
}

// ── Generadors de codi ────────────────────────────────────────────
// El que el formulari no sap editar (fotos, vídeo de Vimeo, minuts a mà…) es guarda a `_extra`
// i es torna a escriure tal com era: editar un partit no n'ha d'esborrar res
const MATCH_KEYS = new Set(['id', 'jornada', 'opponent', 'result', 'date', 'youtubeId', 'altVideos', 'vimeoId', 'cut', 'pauses',
  'videoOffset', 'idealMinutesPerPlayer', 'savesManual', 'shots', 'keyPasses', 'dribbles', 'defense', 'events', 'guestPlayers']);
const EVENT_KEYS = new Set(['substitutions', 'cards', 'goals', 'retransmissio']);
const GOAL_KEYS = new Set(['time', 'type', 'scorer', 'assist', 'goalkeeper', 'onPitch', 'shotPos', 'assistPos', 'conductPos', 'goalPos', 'zone', 'notes', 'pts']);
const MOMENT_KEYS = new Set(['time', 'type', 'text', 'players', 'videoUrl']);
const CARD_KEYS = new Set(['time', 'color', 'player']);
const extraOf = (obj, known) => Object.fromEntries(Object.entries(obj || {}).filter(([k, v]) => !known.has(k) && !k.startsWith('_') && v != null));
const extraInline = (extra) => Object.entries(extra || {}).map(([k, v]) => `, ${k}: ${JSON.stringify(v)}`).join('');
const extraLines = (extra, pad) => Object.entries(extra || {}).map(([k, v]) => `${pad}${k}: ${JSON.stringify(v)},\n`).join('');
const quoted = (t) => JSON.stringify(String(t || '').replace(/\s*[\r\n]+\s*/g, ' ').trim());

const T = (t) => normTime(t) || t;

function goalToCode(g) {
  const sp  = g.shotPos    ? `{ x: ${g.shotPos.x}, y: ${g.shotPos.y} }` : 'null';
  const ap  = g.assistPos  ? `{ x: ${g.assistPos.x}, y: ${g.assistPos.y} }` : 'null';
  const cp  = g.conductPos ? `{ x: ${g.conductPos.x}, y: ${g.conductPos.y} }` : 'null';
  const gp  = g.goalPos    ? `{ x: ${g.goalPos.x}, y: ${g.goalPos.y} }` : 'null';
  const onP = g.onPitch?.length ? `["${g.onPitch.join('","')}"]` : '[]';
  const notes = (g.notes ? `, notes: ${quoted(g.notes)}` : '') + extraInline(g._extra);
  const gk = g.goalkeeper ? `"${g.goalkeeper}"` : 'null';
  if (g.type === 'favor') {
    const ass = g.assist ? `"${g.assist}"` : 'null';
    return `      { time: "${T(g.time)}", type: "favor", scorer: "${g.scorer||''}", assist: ${ass}, goalkeeper: ${gk},
        zone: "${g.zone||''}", shotPos: ${sp}, assistPos: ${ap}, conductPos: ${cp}, goalPos: ${gp},
        onPitch: ${onP}${notes} },`;
  }
  return `      { time: "${T(g.time)}", type: "contra", goalkeeper: ${gk}, onPitch: ${onP}${notes} },`;
}

function subsToCode(subs) {
  if (!subs || subs.length === 0) return '';
  return subs.map(s => {
    // Sense _isBreak l'app llegeix el final com una alineació buida
    if (s._isBreak || !(s.onPitch || []).length)
      return `      { time: "${T(s.time)}", goalkeeper: ${s.goalkeeper ? `"${s.goalkeeper}"` : 'null'}, onPitch: [], _isBreak: true },`;
    const op = `["${s.onPitch.join('","')}"]`;
    const gk = s.goalkeeper ? `"${s.goalkeeper}"` : 'null';
    return `      { time: "${T(s.time)}", goalkeeper: ${gk}, onPitch: ${op} },`;
  }).join('\n');
}

function cardsToCode(cards) {
  if (!cards || cards.length === 0) return '';
  return cards.map(c => `      { time: "${T(c.time)}", color: "${c.color}", player: "${c.player}"${extraInline(c._extra)} },`).join('\n');
}

function eventMapToCode(map) {
  const entries = Object.entries(map || {}).filter(([, v]) => v && v.length > 0);
  if (entries.length === 0) return '{}';
  const inner = entries.map(([name, evs]) => {
    const evStrs = evs.map(ev => {
      if (ev.type) return `{ time: "${T(ev.time)}", type: "${ev.type}" }`;
      if (ev.onTarget === undefined) return `{ time: "${T(ev.time)}" }`;
      const pal = ev.post ? ', post: true' : '';
      return `{ time: "${T(ev.time)}", onTarget: ${ev.onTarget}${pal} }`;
    }).join(', ');
    return `"${name}": [${evStrs}]`;
  }).join(', ');
  return `{ ${inner} }`;
}

export function buildMatchCode(match, originalId) {
  const ytId = match.youtubeUrl ? match.youtubeUrl.match(/(?:v=|youtu\.be\/)([^&?/]+)/)?.[1] : null;
  const goalsCode   = match.goals.map(goalToCode).join('\n');
  const subsCode    = subsToCode(match.subs || []);
  const cardsCode   = cardsToCode(match.cards || []);
  // Les aturades apuntades al mode partit també van a la crònica, amb el seu minut:
  // així es veuen les ocasions clares del rival
  const nomCurt = n => n.split(' ').slice(-1)[0];
  const jaHiEs = sv => match.moments.some(m => T(m.time) === T(sv.time) && /^Aturada d'en/.test(m.text || ''));
  const saveMoments = (match._saveLog || []).filter(sv => !jaHiEs(sv)).map(sv => ({
    time: sv.time, type: 'bona', text: `Aturada d'en ${nomCurt(sv.gk)}`, players: [sv.gk],
  }));
  const momentsCode = [...match.moments, ...saveMoments]
    .sort((x, y) => (toSec(x.time) ?? 0) - (toSec(y.time) ?? 0)).map(m => {
    const secs = Math.max(0, (toSec(m.time) ?? 0) + (match.videoOffset || 0) - 1);
    const ytUrl = ytId ? `"https://www.youtube.com/watch?v=${ytId}&t=${secs}s"` : m._videoUrl ? JSON.stringify(m._videoUrl) : 'null';
    const pls = (m.players || []).map(n => `"${n}"`).join(', ');
    return `      { time:"${T(m.time)}", type:"${m.type || 'bona'}", text:${quoted(m.text)}, players:[${pls}], videoUrl:${ytUrl}${extraInline(m._extra)} },`;
  }).join('\n');
  const savesCode = Object.keys(match.savesManual||{}).length > 0 || match._savesNoted
    ? `  savesManual: { ${Object.entries(match.savesManual).map(([n,v])=>`"${n}": ${v}`).join(', ')} },\n` : '';
  const shotsCode    = `  shots: ${eventMapToCode(match.shots || {})},\n`;
  const keyPassCode  = `  keyPasses: ${eventMapToCode(match.keyPasses || {})},\n`;
  const dribblesCode2 = `  dribbles: ${eventMapToCode(match.dribbles || {})},\n`;
  const defenseCode = Object.keys(match.defense || {}).length ? `  defense: ${eventMapToCode(match.defense)},\n` : '';
  const ytStr = ytId ? `"${ytId}"` : 'null';
  const ideal = match.idealMinutesPerPlayer ? match.idealMinutesPerPlayer : null;

  return `// ${match.jornada || 'Jornada ?'} · ${match.date || ''} · Real Tiesada ${match.result || ''} ${match.opponent || ''}
export default {
  id: "${originalId}",
  jornada: "${match.jornada || ''}",
  opponent: "${match.opponent || ''}",
  result: "${match.result || ''}",
  date: "${match.date || ''}",
  youtubeId: ${ytStr},
${(match.altVideos || []).length ? `  altVideos: ${JSON.stringify(match.altVideos.map(v => ({ youtubeId: v.youtubeId, label: v.label })))},
` : ''}
  vimeoId: ${match.vimeoId ? JSON.stringify(match.vimeoId) : 'null'},
${(match.guestPlayers || []).length ? `  guestPlayers: ${JSON.stringify(match.guestPlayers)},
` : ''}${extraLines(match._extra, '  ')}${match.cut ? `  cut: ${JSON.stringify(match.cut)},
` : ''}${(match.pauses || []).length ? `  pauses: ${JSON.stringify(match.pauses)},
` : ''}${match.videoOffset ? `  videoOffset: ${match.videoOffset},
` : ''}  idealMinutesPerPlayer: ${ideal},
${savesCode}${shotsCode}${keyPassCode}${dribblesCode2}${defenseCode}  events: {
    substitutions: [
${subsCode}
    ],
    cards: [
${cardsCode}
    ],
    goals: [
${goalsCode}
    ],
    retransmissio: [
${momentsCode}
    ],
${extraLines(match._eventsExtra, '    ')}  },
};
`;
}

// Identificador JS vàlid per a l'import: "j2-star-warros" → "j2StarWarros"
function importIdent(id) {
  const base = id.replace(/^s\d+-/, '')
    .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '')
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase());
  const ident = /^[0-9]/.test(base) ? `m${base}` : base;
  // Un import mal format trenca el build de tota la web: millor parar aquí
  if (!/^[A-Za-z_$][\w$]*$/.test(ident)) throw new Error(`Id de partit no vàlid: "${id}"`);
  return ident;
}

// Troba el `[` ... `]` de `matches:` comptant claudàtors, no fins al primer `]`
function findMatchesArray(src) {
  const m = src.match(/matches:\s*\[/);
  if (!m) return null;
  const open = m.index + m[0].length - 1;
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '[') depth++;
    else if (src[i] === ']' && --depth === 0) return { start: m.index, open, close: i };
  }
  return null;
}

// Afegeix l'import del partit nou i el posa a `matches` de l'índex de temporada.
export function registerMatchInIndex(indexJs, id, matchesDirName) {
  const ident = importIdent(id);
  const file  = matchFileName(id);
  let out = indexJs;

  if (!new RegExp(`from ['"]\\./${matchesDirName}/${file.replace('.', '\\.')}['"]`).test(out)) {
    const importLine = `import ${ident} from './${matchesDirName}/${file}';`;
    const imports = [...out.matchAll(/^import .+;$/gm)];
    if (!imports.length) throw new Error('No he trobat cap import a l\'índex de temporada');
    const last = imports[imports.length - 1];
    const at = last.index + last[0].length;
    out = out.slice(0, at) + '\n' + importLine + out.slice(at);
  }

  const arr = findMatchesArray(out);
  if (!arr) throw new Error('No he trobat `matches: [...]` a l\'índex de temporada');
  const inner = out.slice(arr.open + 1, arr.close);
  // Temporades antigues (Split 1) tenen els partits escrits dins de l'índex:
  // afegir-hi un import trencaria el fitxer
  if (inner.includes('{')) throw new Error('Aquesta temporada té els partits dins de l\'índex: no s\'hi poden afegir des de l\'admin');
  if (new RegExp(`\\b${ident}\\b`).test(inner)) return out;
  const listed = inner.trim();
  const next = listed ? `${listed.replace(/,\s*$/, '')}, ${ident}` : ident;
  return out.slice(0, arr.start) + `matches: [${next}]` + out.slice(arr.close + 1);
}

export function matchToForm(m) {
  const ytUrl = m.youtubeId ? `https://www.youtube.com/watch?v=${m.youtubeId}` : '';
  const goals = (m.events?.goals || []).map(g => ({
    type: g.type, time: g.time,
    scorer: g.scorer || '', assist: g.assist || null,
    goalkeeper: g.goalkeeper || '',
    onPitch: g.onPitch || [],
    shotPos: g.shotPos || null, assistPos: g.assistPos || null,
    conductPos: g.conductPos || null, goalPos: g.goalPos || null,
    zone: g.zone || '', notes: g.notes || '', _extra: extraOf(g, GOAL_KEYS),
    pts: { shot: g.shotPos?{...g.shotPos,zone:g.zone||''}:null, assist:g.assistPos?{...g.assistPos,zone:''}:null, conduct:g.conductPos?{...g.conductPos,zone:''}:null }
  }));
  const subs = (m.events?.substitutions || []).map(s => ({
    time: s.time, goalkeeper: s.goalkeeper || '', onPitch: s.onPitch || [],
    _isBreak: (s.onPitch || []).length === 0,
  }));
  const cards = (m.events?.cards || []).map(c => ({
    time: c.time, color: c.color || 'yellow', player: c.player || '', _extra: extraOf(c, CARD_KEYS),
  }));
  const moments = (m.events?.retransmissio || []).map(r => ({
    time: r.time, text: r.text, type: r.type || 'bona', players: r.players || [],
    _videoUrl: r.videoUrl || null, _extra: extraOf(r, MOMENT_KEYS),
  }));
  const savesManual = m.savesManual ? {...m.savesManual} : {};
  const shots    = m.shots     ? {...m.shots}     : {};
  const keyPasses = m.keyPasses ? {...m.keyPasses} : {};
  const dribbles  = m.dribbles  ? {...m.dribbles}  : {};
  const defense   = m.defense   ? {...m.defense}   : {};
  return {
    _id: m.id,
    _isEdit: true,
    jornada: m.jornada,
    opponent: m.opponent,
    date: m.date,
    result: m.result,
    youtubeUrl: ytUrl,
    altVideos: m.altVideos || [],
    cut: m.cut || null,
    pauses: m.pauses || [],
    videoOffset: m.videoOffset || 0,
    idealMinutesPerPlayer: m.idealMinutesPerPlayer ?? null,
    // Un gol desat amb una alineació diferent de la del canvi és una decisió
    // presa a mà: no s'ha de "corregir" sol en obrir el partit
    goals: goals.map(g => {
      const a = lineupAt(subs, g.time);
      const same = a && a.goalkeeper === g.goalkeeper && sameSet(a.onPitch, g.onPitch);
      return { ...g, _manual: g.onPitch.length > 0 && !same };
    }),
    subs, cards, moments, savesManual, shots, keyPasses, dribbles, defense,
    guestPlayers: m.guestPlayers || [],
    vimeoId: m.vimeoId || null,
    // `{}` vol dir «cap aturada»; si no hi és, les aturades es compten de la crònica
    _savesNoted: !!m.savesManual,
    _extra: extraOf(m, MATCH_KEYS),
    _eventsExtra: extraOf(m.events, EVENT_KEYS),
  };
}

export const T0 = (t) => normTime(t) || t;
export const bySec = (a, b) => (toSec(a.time) ?? 0) - (toSec(b.time) ?? 0);
export const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// Com escriu ell: "1211" també és 12:11
export const readTime = (t) => {
  const s = String(t ?? '').trim();
  return normTime(/^\d{4}$/.test(s) ? `${s.slice(0, 2)}:${s.slice(2)}` : s);
};

// L'alineació d'un gol surt del canvi vigent, tret dels que s'han posat a mà
export function syncGoals(m) {
  let touched = false;
  const goals = (m.goals || []).map(g => {
    if (g._manual) return g;
    const a = lineupAt(m.subs, g.time);
    if (!a || (a.goalkeeper === g.goalkeeper && sameSet(a.onPitch, g.onPitch || []))) return g;
    touched = true;
    return { ...g, goalkeeper: a.goalkeeper, onPitch: a.onPitch };
  });
  return touched ? { ...m, goals } : m;
}

// Últim repàs abans de generar el fitxer: el resultat, si no s'ha escrit, surt dels gols
export function finalize(match) {
  const m = syncGoals(match);
  if ((m.result || '').trim() || !(m.goals || []).length) return m;
  const gf = m.goals.filter(g => g.type === 'favor').length;
  return { ...m, result: `${gf} - ${m.goals.length - gf}` };
}
export const codeOf = (m, id = m._id || 'nou') => buildMatchCode(finalize(m), id);

export const scoreOf = (m) => {
  const goals = m.goals || [];
  const gf = goals.filter(g => g.type === 'favor').length;
  const [a, b] = (m.result || '').split('-').map(x => parseInt(x, 10));
  return { gf, ga: goals.length - gf, rf: a, ra: b, has: Number.isFinite(a) && Number.isFinite(b) };
};

// Un gol d'apuntamelo només porta el minut ("21:00"): falta situar-lo al vídeo
export const isPending = (g) => !g._located && /:00$/.test(normTime(g.time) || '');
export const pendingGoals = (m) => {
  const l = (m.goals || []).filter(isPending);
  return l.length > 1 || l.some(g => !(g.onPitch || []).length) || (m.goals || []).some(g => g._located) ? l : [];
};

const nEvents = (map) => Object.values(map || {}).reduce((a, l) => a + (l?.length || 0), 0);
export const counts = (m) => ({
  canvis: (m.subs || []).filter(s => !s._isBreak).length,
  gols: (m.goals || []).length,
  xuts: nEvents(m.shots), passes: nEvents(m.keyPasses), regats: nEvents(m.dribbles), defensa: nEvents(m.defense),
  aturades: Object.values(m.savesManual || {}).reduce((a, n) => a + n, 0),
  targetes: (m.cards || []).length, cronica: (m.moments || []).length,
});

// Què hi ha i què falta d'un partit, d'un cop d'ull. `ok`: true, false o 'mig'
export function completeness(m, seasonId) {
  const c = counts(m), subs = m.subs || [], pend = pendingGoals(m).length;
  const { gf, ga, rf, ra, has } = scoreOf(m);
  const quadra = has && gf === rf && ga === ra;
  const parts = [
    { id: 'video',    label: 'Vídeo',    ok: !!(m.youtubeUrl || m.vimeoId), falta: 'el vídeo' },
    { id: 'canvis',   label: 'Canvis',   ok: !c.canvis ? !!m._extra?.fieldMinutes : subs.some(s => s._isBreak) ? true : 'mig', n: c.canvis,
      falta: c.canvis ? 'el final' : 'els canvis' },
    { id: 'gols',     label: 'Gols',     ok: !quadra ? (c.gols ? 'mig' : false) : pend ? 'mig' : true, n: c.gols,
      falta: !quadra ? 'gols' : `situar ${pend} ${pend === 1 ? 'gol' : 'gols'}` },
    { id: 'xuts',     label: 'Xuts',     ok: c.xuts > 0, n: c.xuts, falta: 'els xuts' },
    { id: 'passes',   label: 'Passis',   ok: c.passes > 0, n: c.passes, falta: 'els passis clau' },
    ...(seasonId === 's3' ? [{ id: 'defensa', label: 'Defensa', ok: c.defensa > 0, n: c.defensa, falta: 'la defensa' }] : []),
    { id: 'aturades', label: 'Aturades', ok: !!m._savesNoted || c.aturades > 0, n: c.aturades, falta: 'les aturades' },
    { id: 'cronica',  label: 'Crònica',  ok: c.cronica > 0, n: c.cronica, falta: 'la crònica' },
  ];
  return { parts, falten: parts.filter(p => p.ok !== true) };
}

export const faltaText = (l) => {
  const t = l.map(f => f.falta);
  return { verb: t.length === 1 && /^(el|la|situar) /.test(t[0]) ? 'Falta' : 'Falten', llista: t.length > 1 ? `${t.slice(0, -1).join(', ')} i ${t.at(-1)}` : t[0] || '' };
};

// El que canvia respecte del que hi ha publicat; `perd` avisa si se n'ha tret res
const LABELS = { canvis: ['canvi', 'canvis'], gols: ['gol', 'gols'], xuts: ['xut', 'xuts'], passes: ['passi clau', 'passis clau'], regats: ['regat', 'regats'],
  defensa: ['acció de defensa', 'accions de defensa'], aturades: ['aturada', 'aturades'], targetes: ['targeta', 'targetes'], cronica: ['moment', 'moments'] };
export function diffForms(base, now) {
  const a = counts(base), b = counts(now), out = [];
  for (const [k, [un, molts]] of Object.entries(LABELS)) {
    const d = b[k] - a[k];
    if (d) out.push({ text: `${d > 0 ? '+' : '−'}${Math.abs(d)} ${Math.abs(d) === 1 ? un : molts}`, perd: d < 0 });
  }
  const sit = pendingGoals(base).length - pendingGoals(now).length;
  if (sit > 0) out.push({ text: `${sit} ${sit === 1 ? 'gol situat' : 'gols situats'} al vídeo`, perd: false });
  for (const [k, l] of [['result', 'resultat'], ['date', 'data'], ['opponent', 'rival'], ['jornada', 'jornada'], ['youtubeUrl', 'vídeo'], ['videoOffset', 'inici del partit al vídeo'], ['idealMinutesPerPlayer', 'minuts ideals']])
    if ((base[k] || '') !== (now[k] || '')) out.push({ text: `${l} canviat`, perd: !now[k] });
  if (JSON.stringify(base.guestPlayers || []) !== JSON.stringify(now.guestPlayers || [])) out.push({ text: 'convidats canviats', perd: (now.guestPlayers || []).length < (base.guestPlayers || []).length });
  if (JSON.stringify(base.pauses || []) !== JSON.stringify(now.pauses || [])) out.push({ text: 'pauses canviades', perd: false });
  return out;
}

// ── Qui surt en un text ───────────────────────────────────────────
// "Coro la juga per a Sergi i Lopa…" → jugadors, en l'ordre en què surten
const net = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’`´]/g, "'");
const ALIES = { 'Pau Ibañez': ['lopa'], 'Ivan Mico': ['quatre'], 'Serginho': ['sergi'] };
const GENERIC = new Set(['li', 'joan', 'marc', 'cases', 'pi']);
export function playersInText(text, roster) {
  const t = ` ${net(text).replace(/[^a-z0-9']+/g, ' ').replace(/ [dl]'/g, ' ')} `;
  const words = new Map();
  roster.forEach(p => {
    const w = new Set([net(p.name), net(p.shirtName), ...net(p.name).split(' '), ...(ALIES[p.name] || [])].filter(x => x && x.length > 2 && !GENERIC.has(x)));
    w.forEach(x => words.set(x, [...(words.get(x) || []), p.name]));
  });
  const hits = [];
  words.forEach((names, w) => {
    const at = t.indexOf(` ${w} `);
    if (at !== -1 && names.length === 1) hits.push([at, names[0]]);
  });
  // "Joan" sol és ambigu (Medina i Ribes): només val si no n'hi ha cap altre
  return [...new Set(hits.sort((a, b) => a[0] - b[0]).map(h => h[1]))];
}

// Una crònica enganxada: una línia per moment, amb el minut al davant. Les línies
// sense minut continuen l'anterior. `shift`: segons a sumar (hores d'un altre rellotge)
export function parseChronicle(text, roster, shift = 0) {
  const out = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^[\s\-•*[(]*(\d{1,3})\s*[:.'’h]\s*(\d{2})\s*[\])]?\s*[-–—:.·]*\s*(.*)$/);
    if (m && Number(m[2]) < 60) out.push({ time: fmt(Math.max(0, Number(m[1]) * 60 + Number(m[2]) + shift)), type: 'bona', text: m[3] });
    else if (out.length) out[out.length - 1].text += ` ${line}`;
  }
  return out.filter(x => x.text.trim()).map(x => ({ ...x, text: x.text.trim(), players: playersInText(x.text, roster) }));
}

export const emptyGoal = (type, time) => ({
  type, time, scorer: '', assist: null, goalkeeper: '', onPitch: [], shotPos: null, assistPos: null, conductPos: null, goalPos: null,
  zone: '', notes: '', pts: { assist: null, conduct: null, shot: null }, _manual: false, _located: true,
});
export const addEvent = (m, key, player, ev) => ({ ...m, [key]: { ...(m[key] || {}), [player]: [...(m[key]?.[player] || []), ev].sort(bySec) } });
export const dropEvent = (m, key, player, ev) => {
  const map = { ...m[key] };
  map[player] = (map[player] || []).filter(x => x !== ev);
  if (!map[player].length) delete map[player];
  return { ...m, [key]: map };
};
export const makeId = (seasonId, match, n) => {
  const jn = (match.jornada || '').match(/\d+/)?.[0] || n;
  const slug = net(match.opponent || 'rival').replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').slice(0, 20)
    .replace(/-+/g, '-').replace(/^-|-$/g, '') || 'rival';
  return `${seasonId}-j${jn}-${slug}`;
};

// Comprovacions que abans no es feien
export function extraChecks(m, format) {
  const out = [], add = (level, text) => out.push({ level, text });
  const subs = m.subs || [], real = subs.filter(s => !s._isBreak);
  const pend = pendingGoals(m).length;
  if (pend) add('warn', `${pend} ${pend === 1 ? 'gol només té' : 'gols només tenen'} el minut aproximat d'apuntamelo`);
  real.forEach(s => {
    const dup = s.onPitch.filter((p, i) => s.onPitch.indexOf(p) !== i);
    if (dup.length) add('error', `Canvi del ${s.time}: ${dup[0]} hi surt dues vegades`);
  });
  const end = [...subs].reverse().find(s => s._isBreak), last = end ? toSec(end.time) : null;
  if (last != null && real.length) {
    const start = Math.min(...real.map(s => toSec(s.time) ?? 0)), min = Math.round((last - start) / 60);
    const pausa = (m.pauses || []).reduce((a, p) => a + Math.max(0, (toSec(p.to) ?? 0) - (toSec(p.from) ?? 0)), 0) / 60;
    if (Math.abs(min - pausa - format.totalMinutes) > 12) add('warn', `El partit fa ${min} min de principi a final, i n'haurien de ser uns ${format.totalMinutes}`);
    const tard = [...(m.goals || []), ...(m.cards || []), ...['shots', 'keyPasses', 'dribbles', 'defense'].flatMap(k => Object.values(m[k] || {}).flat())].filter(e => toSec(e.time) > last);
    if (tard.length) add('warn', `Hi ha ${tard.length} ${tard.length === 1 ? 'cosa apuntada' : 'coses apuntades'} després del final (la primera, al ${tard[0].time})`);
  }
  (m.goals || []).forEach(g => {
    if (g.type === 'favor' && !g.scorer) add('warn', `Gol del ${g.time}: falta qui l'ha marcat`);
    if (g.scorer && g.scorer === g.assist) add('error', `Gol del ${g.time}: el golejador i l'assistent són el mateix`);
  });
  (m.cards || []).filter(c => c.color === 'red').forEach(c => {
    const s = real.find(x => toSec(x.time) > toSec(c.time) && x.onPitch.includes(c.player));
    if (s) add('error', `Canvi del ${s.time}: ${c.player} hi és, però té la vermella del ${c.time}`);
  });
  if (real.length) Object.entries(m.savesManual || {}).forEach(([p, n]) => {
    if (n > 0 && !real.some(s => s.goalkeeper === p)) add('warn', `${p} té ${n} aturades, però cap canvi el posa de porter`);
  });
  return out;
}
