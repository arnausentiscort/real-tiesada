// ── On es desen els partits ───────────────────────────────────────
// Normalment, a GitHub. Amb `npm run prova` (VITE_PROVA=1) tot es queda a la
// memòria del navegador: es pot fer el recorregut sencer sense publicar res.
import { SEASON_PATHS, matchFileName, registerMatchInIndex, matchToForm, codeOf } from './model.js';

export const PROVA = import.meta.env.VITE_PROVA === '1';
const REPO = 'arnausentiscort/real-tiesada';
const TOKEN_KEY = 'gh_token';

export const token = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; } },
  set: (t) => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* sense espai */ } },
};

const provaFiles = new Map();
const api = (path) => `https://api.github.com/repos/${REPO}/contents/${path}`;
const headers = () => ({ Authorization: `Bearer ${token.get()}`, Accept: 'application/vnd.github+json' });

async function getFile(path) {
  if (PROVA) {
    if (provaFiles.has(path)) return { sha: 'prova', content: provaFiles.get(path) };
    if (path === SEASON_PATHS.s3.indexPath) return { sha: 'prova', content: (await import('../../seasons/s3/index.js?raw')).default };
    return { sha: null, content: null };
  }
  const r = await fetch(api(path), { headers: headers(), cache: 'no-store' });
  if (r.status === 404) return { sha: null, content: null };
  if (!r.ok) throw new Error(`GitHub error ${r.status} llegint ${path}`);
  const d = await r.json();
  const bytes = Uint8Array.from(atob(d.content.replace(/\n/g, '')), c => c.charCodeAt(0));
  return { sha: d.sha, content: new TextDecoder('utf-8').decode(bytes) };
}

async function pushFile(path, sha, content, message) {
  if (PROVA) { await new Promise(r => setTimeout(r, 500)); provaFiles.set(path, content); return; }
  const bytes = new TextEncoder().encode(content);
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  const r = await fetch(api(path), {
    method: 'PUT', headers: { ...headers(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, content: btoa(bin), ...(sha ? { sha } : {}) }),
  });
  if (r.ok) return;
  const e = await r.json().catch(() => ({}));
  throw new Error(e.message || `Error ${r.status} escrivint ${path}`);
}

// El fitxer de GitHub, llegit com ho fa la web. Serveix per saber si algú (un
// importar, l'altre ordinador) l'ha canviat des que es va obrir aquesta pàgina
async function readMatch(source) {
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  try { return (await import(/* @vite-ignore */ url)).default; }
  finally { URL.revokeObjectURL(url); }
}

export class CanviatFora extends Error {
  constructor(form) { super('Aquest partit ha canviat a GitHub des que el vas obrir'); this.form = form; }
}

// Puja un partit. `base` és el que hi havia en obrir-lo; si a GitHub ja no hi ha
// el mateix, para i ho diu en lloc de trepitjar-ho (`force` ho passa per alt)
export async function publish({ seasonId, id, match, code, base, isNew, force }) {
  const paths = SEASON_PATHS[seasonId];
  if (!paths) throw new Error(`No sé on desar els partits de la temporada ${seasonId}`);
  if (!PROVA && !token.get()) throw new Error('Cal el token de GitHub');
  const path = `${paths.matchesDir}/${matchFileName(id)}`;
  const existing = await getFile(path);
  if (existing.content && !force) {
    let remote = null;
    try { remote = matchToForm(await readMatch(existing.content)); } catch { /* no es pot comparar: es puja com sempre */ }
    if (remote && (isNew || codeOf(remote, id) !== codeOf(base, id))) throw new CanviatFora(remote);
  }
  await pushFile(path, existing.sha, code,
    `${isNew ? 'Afegeix' : 'Edita'} ${match.jornada} vs ${match.opponent}${isNew ? ` (${match.result})` : ''}`);
  if (!isNew) return;
  const idx = await getFile(paths.indexPath);
  if (!idx.content) throw new Error(`No he trobat ${paths.indexPath}`);
  const updated = registerMatchInIndex(idx.content, id, paths.matchesDir.split('/').pop());
  if (updated !== idx.content) await pushFile(paths.indexPath, idx.sha, updated, `Registra ${match.jornada} vs ${match.opponent} a la temporada`);
}
