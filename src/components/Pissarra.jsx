import React from 'react';
import TacticalBoard from './TacticalBoard.jsx';
import Entrenaments  from './Entrenaments.jsx';
import { goTo }      from '../router.js';
import { Pestanyes } from './ui.jsx';

const HASH = { jugades: '/tactica', pissarra: '/tactica/pissarra' };

export default function Pissarra({ tab = 'jugades', drillId = null }) {
  return (
    <div>
      {!drillId && <>
        <h1 className={`${tab === 'pissarra' ? 'mob:sr-only' : ''} font-display font-extrabold text-[2rem] md:text-6xl leading-[0.9]`}>Tàctica</h1>
        <Pestanyes label="Tàctica" value={tab} onChange={t => goTo(HASH[t])} items={[['jugades', 'Jugades'], ['pissarra', 'Pissarra']]} className={`mt-3 mb-5 ${tab === 'pissarra' ? 'mob:hidden' : ''}`}/>
      </>}
      {tab === 'jugades' ? <Entrenaments drillId={drillId}/> : <TacticalBoard/>}
    </div>
  );
}
