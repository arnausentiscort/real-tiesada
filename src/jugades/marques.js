import { supabase } from '../supabase.js';

const STORAGE_KEY = 'rt:jugades:marques';
const TABLE = 'jugades_marques';
const VALID_MARKS = new Set(['mola', 'cagada', 'malgravada', 'no']);
const EXPORT_MARKS = new Set(['mola', 'cagada', 'malgravada']);

function clampCrop(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0.5;
  const clamped = Math.max(0, Math.min(1, num));
  return Math.round(clamped * 10000) / 10000;
}

function toTimestampMs(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function saveLocal(marks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(marks));
  } catch {
  }
}

function pushRemote(rows) {
  if (!supabase || !rows.length) return;
  try {
    Promise.resolve(
      supabase.from(TABLE).upsert(rows, { onConflict: 'id' })
    ).catch(() => {});
  } catch {
  }
}

export function loadMarks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export async function syncMarks() {
  const local = loadMarks();
  if (!supabase) return local;

  try {
    const { data, error } = await supabase
      .from(TABLE)
      .select('id, mark, crop, updated_at');

    if (error || !Array.isArray(data)) return local;

    const merged = { ...local };
    const remoteIds = new Set();
    const toPush = [];

    for (const row of data) {
      if (!row?.id) continue;
      remoteIds.add(row.id);
      const remoteEntry = {
        mark: VALID_MARKS.has(row.mark) ? row.mark : null,
        crop: clampCrop(row.crop),
        at: row.updated_at || new Date(0).toISOString(),
      };
      const localEntry = local[row.id];

      if (!localEntry || toTimestampMs(remoteEntry.at) >= toTimestampMs(localEntry.at)) {
        merged[row.id] = remoteEntry;
      } else {
        toPush.push({
          id: row.id,
          mark: localEntry.mark ?? null,
          crop: clampCrop(localEntry.crop),
          updated_at: localEntry.at || new Date().toISOString(),
        });
      }
    }

    for (const [id, entry] of Object.entries(local)) {
      if (!remoteIds.has(id) && entry) {
        toPush.push({
          id,
          mark: entry.mark ?? null,
          crop: clampCrop(entry.crop),
          updated_at: entry.at || new Date().toISOString(),
        });
      }
    }

    saveLocal(merged);
    if (toPush.length > 0) pushRemote(toPush);
    return merged;
  } catch {
    return local;
  }
}

export function setMark(id, mark) {
  const marks = loadMarks();
  const prev = marks[id] || {};
  const nextMark = mark && VALID_MARKS.has(mark) ? mark : null;
  const at = new Date().toISOString();
  const entry = {
    mark: nextMark,
    crop: clampCrop(prev.crop),
    at,
  };
  marks[id] = entry;
  saveLocal(marks);
  pushRemote([{ id, mark: entry.mark, crop: entry.crop, updated_at: entry.at }]);
  return marks;
}

export function setCrop(id, crop) {
  const marks = loadMarks();
  const prev = marks[id] || {};
  const at = new Date().toISOString();
  const entry = {
    mark: prev.mark && VALID_MARKS.has(prev.mark) ? prev.mark : null,
    crop: clampCrop(crop),
    at,
  };
  marks[id] = entry;
  saveLocal(marks);
  pushRemote([{ id, mark: entry.mark, crop: entry.crop, updated_at: entry.at }]);
  return marks;
}

export function exportList(feed = [], marks = {}, playerName = '') {
  const map = marks || {};
  const clips = [];

  for (const item of feed) {
    const entry = map[item.id];
    if (!entry || !EXPORT_MARKS.has(entry.mark)) continue;
    clips.push({
      id: item.id,
      youtubeId: item.youtubeId,
      start: item.start,
      end: item.end,
      crop: clampCrop(entry.crop),
      mark: entry.mark,
      title: item.title,
    });
  }

  return {
    player: playerName || feed[0]?.players?.[0] || '',
    generated: new Date().toISOString(),
    clips,
  };
}
