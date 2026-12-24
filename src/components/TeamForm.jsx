import React, { useMemo } from 'react';
import FormChart from './FormChart.jsx';
import { teamForm } from '../forma.js';

const RES = { V: ['#4CC38A', 'Victòria'], E: ['#E5C07B', 'Empat'], D: ['#C0392B', 'Derrota'] };

export default function TeamForm({ db, onSelectMatch }) {
  const rows = useMemo(() => teamForm(db).map(r => ({ ...r, valor: r.nota, tag: r.res, color: RES[r.res][0], label: `${r.nota.toFixed(1)}, ${RES[r.res][1]}` })), [db]);
  if (rows.length < 2) return null;
  return (
    <div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-3 text-sorra">
        {Object.entries(RES).map(([k, [c, l]]) => <span key={k} className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: c }}/>{l}</span>)}
        <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 bg-[#F4EDE3]"/>Mitjana de 3 partits</span>
      </div>
      <FormChart rows={rows} max={10} line={rows.map(r => r.mitjana)} height={150} onOpen={onSelectMatch}
        ariaLabel="Nota de l'equip per jornada"
        detail={r => <>{RES[r.res][1]} amb una nota de <b className="text-crema">{r.nota.toFixed(1).replace('.', ',')}</b> sobre 10{r.mitjana != null && <>. Mitjana dels tres últims: {r.mitjana.toFixed(1).replace('.', ',')}</>}</>}/>
    </div>
  );
}
