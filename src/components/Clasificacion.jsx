import React from 'react';
import { useSeason } from '../SeasonContext.jsx';
import { goTo } from '../router.js';
import { ordinal } from '../portada.js';
import { Capcalera, Escut, Forma } from './ui.jsx';

const COLS = 'grid grid-cols-[1.6rem_1.9rem_minmax(0,1fr)_2rem_2.4rem_2.4rem] md:grid-cols-[2.5rem_2.75rem_minmax(0,1fr)_3rem_3rem_3rem_3rem_4rem_4rem_7rem_4rem] items-center gap-x-1.5 md:gap-x-3';
const W = 'hidden md:block';
const C = 'text-right tabular-nums';

export default function Clasificacion() {
  const { db, season } = useSeason();
  // Amb `npm run rivals` la taula surt d'allà: és la més nova i porta escuts
  const T = db.rivals ? db.rivals.equips : (db.classification || []).map(e => ({ ...e, nom: e.equipo, nosaltres: e.esNosaltres }));
  const i = T.findIndex(e => e.nosaltres), nos = T[i], dalt = T[i - 1];
  const quants = (n) => `${n} ${n === 1 ? 'punt' : 'punts'}`;
  return (
    <div>
      <Capcalera sub={<>{db.leagueLabel || season.period}{db.rivals && `, fins a la jornada ${db.rivals.jornada}`}</>}>{nos ? `Anem en ${ordinal(nos.pos, true)} posició` : 'Classificació'}</Capcalera>
      {!T.length ? <p className="py-8 text-sorra text-[15px]">Encara no hi ha classificació. Sortirà quan comenci la lliga.</p> : <>
        {dalt && <p className="text-[15px] -mt-2 mb-3 max-w-prose">Tenim el {dalt.nom} a <b className="text-gold">{quants(dalt.pts - nos.pts)}</b>{T[i - 2] ? ` i el ${T[i - 2].nom} a ${T[i - 2].pts - nos.pts}` : ''}. Els dos últims baixen.</p>}
        <div className="targeta" role="table" aria-label="Classificació">
          <div role="row" className={`${COLS} text-sm text-pols pb-2`}>
            <span role="columnheader" className="sr-only">Posició</span><span className="col-span-3" role="columnheader">Equip</span>
            <span role="columnheader" className={C} title="Partits jugats">PJ</span>
            {['G', 'E', 'P', 'GF', 'GC'].map((h, k) => <span key={h} role="columnheader" className={`${W} ${C}`} title={['Guanyats', 'Empatats', 'Perduts', 'Gols a favor', 'Gols en contra'][k]}>{h}</span>)}
            <span role="columnheader" className={`${C} md:hidden`} title="Diferència de gols">DG</span>
            <span role="columnheader" className={`${W} text-right`}>Últims</span><span role="columnheader" className={C}>Punts</span>
          </div>
          {T.map((e, k) => {
            const Tag = e.slug && !e.nosaltres ? 'button' : 'div', dg = e.gf - e.gc, baixa = k === T.length - 2 && T.length > 4;
            return (
              <Tag key={e.nom} role="row" {...(Tag === 'button' ? { type: 'button', onClick: () => goTo('/rivals/' + e.slug) } : {})}
                className={`${COLS} w-full text-left min-h-[46px] md:min-h-[68px] border-t ${baixa ? 'border-garnet' : 'border-ratlla'} ${e.nosaltres ? 'text-gold bg-gold/8' : 'hover:bg-ink-850'} transition-colors`}>
                <span className="font-display font-bold text-xl md:text-3xl tabular-nums">{e.pos}</span><Escut equip={e} size={30} className="md:!w-9 md:!h-9"/>
                <span className="min-w-0"><span className="block font-semibold text-[15px] md:text-lg truncate">{e.nom}</span><Forma forma={e.forma} className="md:hidden"/></span>
                <span className={`${C} text-sorra`}>{e.pj}</span>
                {[e.pg, e.pe, e.pp, e.gf, e.gc].map((v, j) => <span key={j} className={`${W} ${C} text-sorra`}>{v}</span>)}
                <span className={`${C} md:hidden ${dg > 0 ? 'text-verd' : dg < 0 ? 'text-garnet-clar' : 'text-sorra'}`}>{dg > 0 ? '+' : ''}{dg}</span>
                <span className={`${W} text-right`}><Forma forma={e.forma}/></span>
                <b className={`${C} font-display font-extrabold text-[1.45rem]`}>{e.pts}</b>
              </Tag>);
          })}
        </div>
        {db.classificationUrl && <a href={db.classificationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center min-h-[44px] mt-6 text-gold font-semibold">Taula oficial a apuntamelo</a>}
      </>}
    </div>
  );
}
