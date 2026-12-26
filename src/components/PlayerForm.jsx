import React, { useMemo } from 'react';
import FormChart from './FormChart.jsx';
import { playerForm } from '../forma.js';
import { goTo } from '../router.js';

const plural = (n, un, molts) => `${n} ${n === 1 ? un : molts}`;

export const formDetail = (r, isGK) => {
  if (r.secs <= 0 && r.valor == null) return r.senseMinuts ? 'Canvis sense apuntar' : 'No va jugar';
  const min = r.senseMinuts ? 'Minuts per apuntar' : `${Math.round(r.secs / 60)} min`;
  if (isGK) return r.valor == null ? `${min}, aturades sense apuntar` : `${min}, ${plural(r.saves, 'aturada', 'aturades')} i ${plural(r.ga, 'gol encaixat', 'gols encaixats')}: ${Math.round(r.valor)} %`;
  return [min, plural(r.gols, 'gol', 'gols'), plural(r.ass, 'assistència', 'assistències'),
    ...(r.parcial ? ['xuts per apuntar'] : [plural(r.xuts, 'xut', 'xuts'), plural(r.kp, 'passe clau', 'passes clau')])].join(', ');
};

export default function PlayerForm({ player, db, format, color = '#C0261C', max, compact }) {
  const isGK = player.position === 'Porter';
  const rows = useMemo(() => playerForm(db, player.name, format, isGK)
    .map(r => ({ ...r, color, label: isGK ? `${Math.round(r.valor || 0)} %` : (r.valor || 0).toFixed(1) })), [db, player.name, format, isGK, color]);
  const vals = rows.filter(r => r.valor != null).map(r => r.valor);
  if (vals.length < 2) return <p className="text-sorra py-3">Encara no hi ha prou partits per veure'n la forma.</p>;
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  return (
    <FormChart rows={rows} max={isGK ? 100 : max} height={compact ? 90 : 130} refValue={mean}
      refLabel={isGK ? `la seva mitjana: ${Math.round(mean)} % d'aturades` : `la seva mitjana: ${mean.toFixed(1).replace('.', ',')}`}
      ariaLabel={`Forma de ${player.shirtName || player.name} per jornada`}
      detail={r => formDetail(r, isGK)} onOpen={compact ? undefined : m => goTo('/partit/' + encodeURIComponent(m.id))}/>
  );
}
