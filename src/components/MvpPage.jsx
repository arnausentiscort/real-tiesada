import React, { useState, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { Capcalera, Cara, H2, Resultat, Tornar } from './ui.jsx';
import { supabase } from '../supabase.js';
import { useSeason } from '../SeasonContext.jsx';



function dorsal(roster, name) {
  const pl = roster.find(r => r.name === name);
  return pl?.shirtName || name.split(' ')[0].toUpperCase();
}

function calcRanking(rows) {
  const pts = {};
  rows.forEach(row => {
    if (row.gold)   pts[row.gold]   = (pts[row.gold]   || 0) + 3;
    if (row.silver) pts[row.silver] = (pts[row.silver] || 0) + 2;
    if (row.bronze) pts[row.bronze] = (pts[row.bronze] || 0) + 1;
  });
  return Object.entries(pts).sort((a, b) => b[1] - a[1]);
}

// ── Component principal ───────────────────────────────────────────
export default function MvpPage() {
  const { db: DATABASE } = useSeason();
  const [allRows, setAllRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchAll() {
      const { data, error } = await supabase
        .from('mvp_votes')
        .select('match_id, voter_name, gold, silver, bronze');
      if (!error) setAllRows(data || []);
      setLoading(false);
    }
    fetchAll();
    const interval = setInterval(fetchAll, 15000);
    return () => clearInterval(interval);
  }, []);

  const playedMatches = DATABASE.matches.filter(m => {
    const [f, a] = m.result.split('-').map(Number);
    return !isNaN(f) && !isNaN(a);
  });

  // mvp_votes no distingeix temporada, només match_id — sense filtrar,
  // el rànquing "de temporada" barrejaria vots de qualsevol Split que
  // hagi fet servir aquesta mateixa taula. Ho acotem als partits de la
  // temporada activa (buit net al Split 3, que encara no en té cap).
  const seasonMatchIds = new Set(DATABASE.matches.map(m => m.id));
  const seasonRows     = allRows.filter(r => seasonMatchIds.has(r.match_id));

  const globalRanking = calcRanking(seasonRows);
  const matchesDesc   = [...playedMatches].reverse();
  const roster        = DATABASE.roster;

  const nom = (n) => dorsal(roster, n), votats = matchesDesc.map(m => ({ m, rows: seasonRows.filter(r => r.match_id === m.id) })).filter(x => x.rows.length);
  return (
    <div>
      <Tornar to="/dades">Estadístiques</Tornar>
      <Capcalera sub={loading ? 'Carregant els vots.' : globalRanking.length ? `${seasonRows.length} ${seasonRows.length === 1 ? 'vot' : 'vots'}. El millor suma 3 punts, el segon 2 i el tercer 1.` : null}>MVP</Capcalera>
      {!loading && !globalRanking.length && <p className="text-[15px] text-sorra max-w-prose">Aquesta temporada encara no ha votat ningú. Es vota al final de la pàgina de cada partit.</p>}
      {globalRanking.length > 0 && <ol className="targeta max-w-2xl">{globalRanking.map(([n, pts], i) => { const p = roster.find(r => r.name === n); return (
        <li key={n} className="relative border-t border-ratlla first:border-t-0 flex items-center gap-4 min-h-[46px] py-2">
          <span className={`w-9 font-display font-extrabold tabular-nums ${i ? 'text-xl text-pols' : 'text-[2rem] text-gold'}`}>{i + 1}</span><Cara p={p || { name: n }} size={i ? 40 : 72}/>
          <b className={`flex-1 font-display truncate ${i ? 'text-xl' : 'text-[1.7rem]'}`}>{nom(n)}</b><span className="font-display font-bold text-xl tabular-nums">{pts}</span>
        </li>); })}</ol>}
      {votats.length > 0 && <section className="targeta mt-2.5 max-w-2xl"><H2>Partit a partit</H2>{votats.map(({ m, rows }) => { const top = calcRanking(rows).slice(0, 3); return (
        <details key={m.id} className="group border-t border-ratlla"><summary className="min-h-[46px] py-2 flex items-center gap-4 cursor-pointer list-none"><Resultat m={m} className="text-[1.45rem] w-16"/><span className="flex-1 min-w-0"><b className="block truncate">{m.opponent}</b><span className="text-sorra">{top.map(([n, p]) => `${nom(n)} ${p}`).join(', ')}</span></span><ChevronDown className="w-5 h-5 text-pols transition-transform group-open:rotate-180"/></summary>
          <ul className="pb-4 text-sorra">{rows.map((r, i) => <li key={i} className="py-1"><b className="text-crema">{nom(r.voter_name)}</b> vota {[r.gold, r.silver, r.bronze].filter(Boolean).map(nom).join(', ')}</li>)}</ul></details>); })}</section>}
    </div>
  );
}
