// Camp i porteria per clicar d'on surt i on entra un gol
import React, { useRef, useState } from 'react';
import Pitch from '../pitch/Pitch.jsx';
import GoalFrame from '../pitch/GoalFrame.jsx';
import { Chips } from './kit.jsx';

const point = (svg, e) => {
  const ctm = svg?.getScreenCTM();
  if (!ctm) return null;
  const p = svg.createSVGPoint();
  p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(ctm.inverse());
};
const COL = { assist: '#8FB8DE', conduct: '#F4EDE3', shot: '#E5C07B' };

export function PitchClickable({ format, points, onChange }) {
  const ref = useRef(null);
  const [mode, setMode] = useState('shot');
  const { w, h } = format.pitch, pw = w - 36, ph = h - 36;
  const click = (e) => {
    const p = point(ref.current, e);
    if (!p) return;
    const x = Math.round(p.x), y = Math.round(p.y);
    const col = Math.min(6, Math.max(1, Math.ceil((x - 18) / (pw / 6))));
    const row = Math.min(4, Math.max(1, Math.ceil((y - 18) / (ph / 4))));
    onChange({ ...points, [mode]: { x, y, zone: ['A', 'B', 'C', 'D'][row - 1] + col } });
  };
  const from = points.conduct || points.assist;
  return (
    <div className="space-y-2">
      <Chips value={mode} onChange={setMode} options={[{ id: 'assist', label: 'Assistència' }, { id: 'conduct', label: 'Conducció' }, { id: 'shot', label: 'Xut' }]}/>
      <Pitch format={format} svgRef={ref} onClick={click} className="w-full rounded-lg cursor-crosshair">
        {[1, 2, 3, 4, 5].map(c => <line key={c} x1={18 + c * pw / 6} y1="18" x2={18 + c * pw / 6} y2={h - 18} stroke="rgba(255,255,255,0.12)"/>)}
        {[1, 2, 3].map(r => <line key={r} x1="18" y1={18 + r * ph / 4} x2={w - 18} y2={18 + r * ph / 4} stroke="rgba(255,255,255,0.12)"/>)}
        {points.assist && points.conduct && <line x1={points.assist.x} y1={points.assist.y} x2={points.conduct.x} y2={points.conduct.y} stroke={COL.assist} strokeWidth="3" strokeDasharray="8,5"/>}
        {from && points.shot && <line x1={from.x} y1={from.y} x2={points.shot.x} y2={points.shot.y} stroke={COL.shot} strokeWidth="3" strokeDasharray="8,5"/>}
        {Object.entries(COL).map(([k, c]) => points[k] && <circle key={k} cx={points[k].x} cy={points[k].y} r="10" fill={c} stroke="#0D0B0B" strokeWidth="3"/>)}
      </Pitch>
      <div className="flex items-center justify-between text-sm text-pols">
        <span>Ataquem cap a la dreta{points.shot ? ` · xut des de ${points.shot.zone}` : ''}</span>
        {points[mode] && <button type="button" className="min-h-[44px] px-2 text-sorra hover:text-crema" onClick={() => onChange({ ...points, [mode]: null })}>Treure el punt</button>}
      </div>
    </div>
  );
}

export function GoalClickable({ format, value, onChange }) {
  const ref = useRef(null);
  const { w, h } = format.goal;
  const click = (e) => {
    const p = point(ref.current, e);
    if (p) onChange({ x: Math.max(0, Math.min(w, Math.round(p.x))), y: Math.max(0, Math.min(h, Math.round(p.y))) });
  };
  return (
    <div>
      <GoalFrame format={format} svgRef={ref} onClick={click} className="w-full rounded-lg cursor-crosshair">
        <rect x="0" y="0" width={w} height={h} fill="#131010"/>
        {[1, 2, 3, 4, 5].map(c => <line key={c} x1={c * w / 6} y1="0" x2={c * w / 6} y2={h} stroke="rgba(255,255,255,0.12)"/>)}
        {[1, 2, 3].map(r => <line key={r} x1="0" y1={r * 50} x2={w} y2={r * 50} stroke="rgba(255,255,255,0.12)"/>)}
        {value && <circle cx={value.x} cy={value.y} r="11" fill="#E5C07B" stroke="#0D0B0B" strokeWidth="3"/>}
      </GoalFrame>
      {value && <button type="button" className="min-h-[44px] text-sm text-sorra hover:text-crema" onClick={() => onChange(null)}>Treure el punt</button>}
    </div>
  );
}
