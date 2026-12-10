import { supabase } from '../supabase.js';

const STORAGE_KEY = 'rt:jugades:marques';
const TABLE = 'jugades_marques';
const VALID_MARKS = new Set(['mola', 'cagada', 'malgravada', 'no']);
const EXPORT_MARKS = new Set(['mola', 'cagada', 'malgravada']);

const clampCrop = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0.5;
  return Math.round(Math.max(0, Math.min(1, num)) * 10000) / 10000;
};

const sec = (v) => (Number.isFinite(Number(v)) && v !== null ? Math.max(0, Math.round(Number(v) * 10) / 10) : null);

const toMs = (v) => {
  const t = typeof v === 'number' ? v : Date.parse(v || '');
  return Number.isNaN(t) ? 0 : t;
};

const toRow = (id, e) => ({
  id,
  mark: VALID_MARKS.has(e.mark) ? e.mark : null,
  crop: clampCrop(e.crop),
  start_s: sec(e.start),
  end_s: sec(e.end),
  title: e.title || null,
  kind: e.kind || null,
  stars: e.stars || 0,
  updated_at: e.at || new Date().toISOString(),
});

const fromRow = (row) => ({
  mark: VALID_MARKS.has(row.mark) ? row.mark : null,
  crop: clampCrop(row.crop),
  start: sec(row.start_s),
  end: sec(row.end_s),
  title: row.title || null,
  kind: row.kind || null,
  stars: row.stars || 0,
  at: row.updated_at || new Date(0).toISOString(),
});

function saveLocal(marks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(marks));
  } catch { /* sense espai: es queda en memòria */ }
}

function pushRemote(rows) {
  if (!supabase || !rows.length) return;
  Promise.resolve(supabase.from(TABLE).upsert(rows, { onConflict: 'id' })).catch(() => {});
}

export function loadMarks() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export let synced = false;

export async function syncMarks() {
  const local = loadMarks();
  synced = false;
  if (!supabase) return local;
  try {
    const { data, error } = await supabase.from(TABLE).select('id, mark, crop, start_s, end_s, title, kind, stars, updated_at');
    if (error || !Array.isArray(data)) return local;
    synced = true;
    const merged = { ...local };
    const seen = new Set();
    const toPush = [];
    for (const row of data) {
      if (!row?.id) continue;
      seen.add(row.id);
      const remote = fromRow(row);
      const mine = local[row.id];
      if (!mine || toMs(remote.at) >= toMs(mine.at)) merged[row.id] = remote;
      else toPush.push(toRow(row.id, mine));
    }
    for (const [id, entry] of Object.entries(local)) {
      if (!seen.has(id) && entry) toPush.push(toRow(id, entry));
    }
    saveLocal(merged);
    pushRemote(toPush);
    return merged;
  } catch {
    return local;
  }
}

function update(id, patch) {
  const marks = loadMarks();
  const entry = { ...(marks[id] || {}), ...patch, at: new Date().toISOString() };
  marks[id] = entry;
  saveLocal(marks);
  pushRemote([toRow(id, entry)]);
  return marks;
}

export const setMark = (id, mark) => update(id, { mark: VALID_MARKS.has(mark) ? mark : null });
export const setCrop = (id, crop) => update(id, { crop: clampCrop(crop) });
export const setTrim = (id, start, end) => update(id, { start: sec(start), end: sec(end) });
export const setInfo = (id, info) => update(id, info);

export function withTrim(play, entry) {
  const start = entry?.start ?? play.start;
  const end = entry?.end ?? play.end;
  return {
    ...play, start, end: Math.max(end, start + 1), trimmed: entry?.start != null || entry?.end != null,
    title: entry?.title || play.title, kind: entry?.kind || play.kind, stars: entry?.stars || 0, autoTitle: play.title,
  };
}

export function exportList(feed = [], marks = {}, player = {}) {
  const clips = [];
  for (const item of feed) {
    const entry = marks?.[item.id];
    if (!entry || !EXPORT_MARKS.has(entry.mark)) continue;
    const { start, end, title, kind, stars } = withTrim(item, entry);
    clips.push({
      id: item.id, youtubeId: item.youtubeId, start, end, t: item.t, crop: clampCrop(entry.crop), mark: entry.mark,
      kind, title, stars, subtitle: item.subtitle, players: item.players,
    });
  }
  clips.sort((a, b) => b.stars - a.stars);
  return { player, generated: new Date().toISOString(), clips };
}
