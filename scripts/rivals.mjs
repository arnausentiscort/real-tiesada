// Baixa d'apuntamelo.com tot el que cal per espiar els rivals:
//   npm run rivals
// Escriu src/seasons/s3/rivals.json (classificació, tots els partits de la lliga
// i els golejadors de cada equip) i desa els escuts a public/escuts/<equip>.png.
// No toca res més: es pot tornar a executar cada setmana.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const EQUIP_APUNTAMELO = 32161;
const ARREL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INDEX = path.join(ARREL, 'src/seasons/s3/index.js');
const SORTIDA = path.join(ARREL, 'src/seasons/s3/rivals.json');
const ESCUTS = path.join(ARREL, 'public/escuts');

const espera = ms => new Promise(r => setTimeout(r, ms));
const api = async u => {
  for (let intent = 1; ; intent++) {
    const r = await fetch('https://apuntamelo.com/' + u, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (r.ok) return r.json();
    if (intent >= 3) throw new Error(`apuntamelo ha respost ${r.status} a ${u}. Torna-ho a provar d'aquí a una estona.`);
    await espera(1500 * intent);
  }
};
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/football club/g, 'fc').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
const slug = s => norm(s).replace(/ /g, '-');
const titol = s => s.trim().toLowerCase().replace(/(^|[\s.-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());

// Els noms tal com els escrivim a la web (la classificació de l'índex)
const index = fs.readFileSync(INDEX, 'utf8');
const nomsWeb = [...index.matchAll(/equipo: '([^']+)'/g)].map(m => m[1]);
const nomEquip = n => nomsWeb.find(a => norm(a) === norm(n))
  || nomsWeb.find(a => norm(n).includes(norm(a)) || norm(a).includes(norm(n)))
  || titol(n);

// ── Classificació i equips ──
const taula = JSON.parse((await api(`obtenerClasEquipo?equipo=${EQUIP_APUNTAMELO}`))[0].Json_clasificacion);
const FORMA = { 3: 'V', 2: 'E', 1: 'D' };
fs.mkdirSync(ESCUTS, { recursive: true });
const equips = [];
for (const [i, t] of taula.entries()) {
  const nom = nomEquip(t.Nombre);
  const s = slug(nom);
  let escut = null;
  const url = t.Escudo_transparente || (t.Escudo ? (/^http/.test(t.Escudo) ? '' : 'https://apuntamelo.com/') + t.Escudo : null);
  if (t.Id === EQUIP_APUNTAMELO) escut = 'escut.svg'; // el nostre, el de la web
  else if (url) {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (r.ok) {
      // Apuntamelo els dona de fins a 4 MB: els deixem a 160 px (amb transparència) perquè la web vagi lleugera
      const brut = path.join(ESCUTS, `_${s}`);
      fs.writeFileSync(brut, Buffer.from(await r.arrayBuffer()));
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', brut, '-vf', 'scale=160:160:force_original_aspect_ratio=decrease',
        path.join(ESCUTS, `${s}.png`)]);
      fs.rmSync(brut);
      escut = `escuts/${s}.png`;
    }
  }
  equips.push({
    id: t.Id, nom, slug: s, escut, color: t.Equipacion1_color || null, nosaltres: t.Id === EQUIP_APUNTAMELO,
    pos: i + 1, pj: t.PJ, pg: t.Victorias, pe: t.Empates, pp: t.Derrotas, gf: t.GF, gc: t.GC, pts: t.Puntos,
    forma: String(t.Lasts || '').split('/').map(x => FORMA[x]).filter(Boolean),
  });
}
const perId = Object.fromEntries(equips.map(e => [e.id, e]));

// ── Tots els partits jugats de la lliga ──
const vistos = new Map();
for (const e of equips) {
  for (const p of await api(`obtenerPartidosEquipo?equipo=${e.id}`)) {
    if (!p.Validado || p.Goles_A == null || vistos.has(p.Id)) continue;
    if (!perId[p.FK_EquipoLiga_A] || !perId[p.FK_EquipoLiga_B]) continue;
    vistos.set(p.Id, p);
  }
}
// Mantenim els golejadors ja baixats (els partits validats no canvien) per no tornar-los a demanar
const anterior = fs.existsSync(SORTIDA) ? JSON.parse(fs.readFileSync(SORTIDA, 'utf8')) : { partits: [] };
const golsAnteriors = Object.fromEntries((anterior.partits || []).filter(p => p.gols).map(p => [p.id, p.gols]));

const partits = [];
for (const p of [...vistos.values()].sort((a, b) => a.Jornada - b.Jornada || a.Fecha.localeCompare(b.Fecha))) {
  let gols = golsAnteriors[p.Id];
  if (!gols) {
    const info = (await api(`obtenerInfoPartido?id=${p.Id}`))[0];
    gols = JSON.parse(info?.Json_goles || '[]').map(g => ({
      min: g.Minuto, equip: perId[g.FK_EquipoLiga]?.slug || null, nom: (g.Nombre_Jugador || '').trim() || null,
    }));
    await espera(150);
  }
  partits.push({
    id: p.Id, jornada: p.Jornada, data: p.Fecha,
    a: perId[p.FK_EquipoLiga_A].slug, b: perId[p.FK_EquipoLiga_B].slug,
    ga: p.Goles_A, gb: p.Goles_B, gols,
  });
}

// ── Golejadors de cada equip ──
for (const e of equips) {
  const compte = {};
  for (const p of partits) for (const g of p.gols) {
    // "Prov" i semblants són fitxes provisionals d'apuntamelo, no un jugador
    if (g.equip !== e.slug || !g.nom || /^(prov|provisional|jugador|desconegut|desconocido)\b/i.test(g.nom)) continue;
    compte[g.nom] ??= { nom: g.nom, gols: 0, partits: new Set() };
    compte[g.nom].gols++;
    compte[g.nom].partits.add(p.id);
  }
  e.golejadors = Object.values(compte).sort((a, b) => b.gols - a.gols)
    .slice(0, 5).map(g => ({ nom: g.nom, gols: g.gols, partits: g.partits.size }));
}

const jornada = Math.max(0, ...partits.map(p => p.jornada));
fs.writeFileSync(SORTIDA, JSON.stringify({ actualitzat: new Date().toISOString().slice(0, 10), jornada, equips, partits }, null, 1) + '\n');
console.log(`✓ ${equips.length} equips, ${partits.length} partits (fins a la jornada ${jornada}).`);
console.log('  Escrit src/seasons/s3/rivals.json i els escuts a public/escuts/.');
