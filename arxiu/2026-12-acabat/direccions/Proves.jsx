import React, { useMemo } from 'react';
import { useSeason } from '../../SeasonContext.jsx';
import { calcGlobalStats } from '../../utils.js';
import { fites, proper, quan, temporada } from '../../portada.js';
import { equipPerNom } from '../ui.jsx';
import A from './Samarreta.jsx'; import B from './Marcador.jsx'; import C from './Vestidor.jsx';
export default function Proves({ v }) {
  const { db, format } = useSeason();
  const d = useMemo(() => {
    const st = calcGlobalStats(db, format), by = n => db.roster.find(p => p.name === n), next = proper(db), F = fites(db);
    const top = st.topScorers.map(([n, x]) => [by(n), x, 'gols']), ass = st.topAssists.map(([n, x]) => [by(n), x, 'assistències']).filter(([p]) => p !== top[0][0]);
    const g = by(db.startingKeeper), gk = g && [g, st.saves.find(([n]) => n === g.name)?.[1] || 0, 'aturades'];
    return { db, next, q: quan(next.date), rival: equipPerNom(db.rivals, next.opponent), last: db.matches.at(-1), top, ass, gk, F, T: temporada(db), sn: n => by(n)?.shirtName || n };
  }, [db]);
  const X = { a: A, b: B, c: C }[v]; return <X d={d}/>;
}
