import React, { useState } from 'react';
import { useSeason } from '../SeasonContext.jsx';
import { Escut, equipPerNom } from './Rivals.jsx';
import { goTo } from '../router.js';
import { MOBIL } from '../mobil.js';
import { Res, Tria, nota, curt } from './mobil/peces.jsx';

const MONTH_NAMES = ['Gener','Febrer','Març','Abril','Maig','Juny','Juliol','Agost','Setembre','Octubre','Novembre','Desembre'];

// Setmanes sense partit conegudes de la 1a Lliga Velòdrom F7
const FREE_WEEKS = ['2026-10-06', '2026-12-08', '2026-12-15', '2026-12-29', '2027-01-05'];

const getRS = (f, a) => {
  if (f > a) return { label: 'V', color: 'text-emerald-400' };
  if (f < a) return { label: 'D', color: 'text-[#C0392B]' };
  return { label: 'E', color: 'text-yellow-400' };
};

function MatchRow({ match, played, rival }) {
  const [f, a] = played ? played.result.split('-').map(s => parseInt(s.trim())) : [null, null];
  const rs = played ? getRS(f, a) : null;
  return (
    <div onClick={rival ? () => goTo('/rivals/' + rival.slug) : undefined}
      className={`flex items-center gap-3 bg-[#1a1a1a] rounded-xl border border-white/5 px-3.5 py-3 ${rival ? 'cursor-pointer hover:border-[#E5C07B]/30 transition-colors' : ''}`}>
      <div className="flex flex-col items-center justify-center w-14 shrink-0">
        <span className="text-[11px] text-gray-600 font-bold uppercase tracking-wider">{match.jornada.replace('Jornada ', 'J')}</span>
        <span className="text-xs text-gray-400">{match.dateLabel.split(' · ')[0]}</span>
        <span className="text-[11px] text-gray-600">{match.dateLabel.split(' · ')[1]}</span>
      </div>
      <div className="w-px self-stretch bg-white/5"/>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          {rival ? <Escut equip={rival} size={26} /> : <span className="text-sm">{match.isHome ? '🏠' : '✈️'}</span>}
          <div className="min-w-0">
            <span className="text-white font-bold text-sm truncate block">{match.opponent}</span>
            <p className="text-[11px] text-gray-600">{match.isHome ? '🏠' : '✈️'} {match.location}{rival ? ` · ${rival.pos}r, ${rival.pts} pts` : ''}</p>
          </div>
        </div>
      </div>
      {played ? (
        <div className={`flex flex-col items-center shrink-0 px-2.5 py-1 rounded-lg bg-black/30`}>
          <span className="font-black font-mono text-sm text-white">{played.result}</span>
          <span className={`text-[10px] font-black ${rs.color}`}>{rs.label}</span>
        </div>
      ) : (
        <span className={`text-[11px] font-bold px-2 py-1 rounded-full shrink-0 border ${
          match.isHome
            ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
            : 'bg-[#C0392B]/10 border-[#C0392B]/25 text-[#C0392B]'}`}>
          {match.isHome ? 'Local' : 'Visitant'}
        </span>
      )}
    </div>
  );
}

function FreeWeekRow({ date }) {
  const dateLabel = date.toLocaleDateString('ca-ES', { day: '2-digit', month: 'short' }).replace('.', '');
  return (
    <div className="flex items-center gap-3 bg-transparent rounded-xl border border-dashed border-white/10 px-3.5 py-2.5 opacity-60">
      <div className="flex flex-col items-center justify-center w-14 shrink-0">
        <span className="text-xs text-gray-500">{dateLabel}</span>
      </div>
      <div className="w-px self-stretch bg-white/5"/>
      <span className="text-xs text-gray-500 italic">🛌 Setmana lliure — sense partit</span>
    </div>
  );
}

// El partit que toca, en gran, amb el que cal saber del rival
function ProperPartit({ match, rival, R }) {
  const nosaltres = R?.equips.find(e => e.nosaltres);
  const abans = rival && nosaltres ? R.partits.filter(p =>
    [p.a, p.b].includes(rival.slug) && [p.a, p.b].includes(nosaltres.slug)) : [];
  const dies = Math.ceil((new Date(match.date) - new Date()) / 86400000);
  return (
    <div className="bg-[#1a1a1a] border border-[#E5C07B]/30 rounded-2xl p-5">
      <p className="text-[#E5C07B] text-xs font-bold">
        Pròxim partit · {dies <= 0 ? 'avui' : dies === 1 ? 'demà' : `d'aquí ${dies} dies`}
      </p>
      <div className="flex items-center gap-4 mt-3">
        {rival && <Escut equip={rival} size={64} />}
        <div className="min-w-0 flex-1">
          <h3 className="text-white text-2xl font-black leading-tight truncate">{match.opponent}</h3>
          <p className="text-gray-400 text-sm">{match.dateLabel} · {match.isHome ? 'Local' : 'Visitant'} · {match.jornada}</p>
        </div>
      </div>
      {rival && (
        <div className="grid grid-cols-3 gap-2 mt-4 text-center">
          <div className="bg-black/20 rounded-xl py-2">
            <p className="text-white font-black">{rival.pos}r</p><p className="text-gray-600 text-[11px]">{rival.pts} punts</p>
          </div>
          <div className="bg-black/20 rounded-xl py-2">
            <p className="text-white font-black">{(rival.gf / (rival.pj || 1)).toFixed(1)} - {(rival.gc / (rival.pj || 1)).toFixed(1)}</p>
            <p className="text-gray-600 text-[11px]">gols per partit</p>
          </div>
          <div className="bg-black/20 rounded-xl py-2">
            {abans.length ? abans.map(p => {
              const n = p.a === nosaltres.slug ? p.ga : p.gb, e = p.a === nosaltres.slug ? p.gb : p.ga;
              return <p key={p.id} className={`font-black ${n > e ? 'text-emerald-400' : n < e ? 'text-red-400' : 'text-yellow-400'}`}>{n}-{e}</p>;
            }) : <p className="text-white font-black">—</p>}
            <p className="text-gray-600 text-[11px]">l'última vegada</p>
          </div>
        </div>
      )}
      {rival?.golejadors?.length > 0 && (
        <p className="text-gray-500 text-xs mt-3">
          Vigileu: {rival.golejadors.slice(0, 2).map(g => `${g.nom} (${g.gols} gols)`).join(' i ')}
        </p>
      )}
      {rival && (
        <button onClick={() => goTo('/rivals/' + rival.slug)}
          className="mt-4 w-full py-2.5 rounded-xl bg-[#E5C07B] text-black font-bold text-sm">
          Veure el rival
        </button>
      )}
    </div>
  );
}

export default function Calendari() {
  const { db: DATABASE, season } = useSeason();
  const [veureJugats, setVeureJugats] = useState(false);
  const R = DATABASE.rivals;
  const jugat = c => DATABASE.matches.find(m => m.jornada === c.jornada);
  // Un partit ja ha passat si està apuntat o si fa més de 3 hores que havia de començar
  const passat = item => item.type === 'match'
    ? !!jugat(item.data) || item.date < new Date(Date.now() - 3 * 3600000)
    : item.date < new Date(Date.now() - 86400000);

  const totes = [
    ...(DATABASE.calendar || []).map(c => ({ type: 'match', date: new Date(c.date), data: c })),
    ...FREE_WEEKS.map(d => ({ type: 'free', date: new Date(`${d}T12:00:00`), data: null })),
  ].sort((a, b) => a.date - b.date);
  const proper = totes.find(it => it.type === 'match' && !passat(it));
  const queden = totes.filter(it => !passat(it) && it !== proper);
  // Els jugats, del més recent al més antic
  const jugats = totes.filter(it => it.type === 'match' && passat(it)).reverse();

  const perMesos = items => {
    const months = [];
    items.forEach(item => {
      const key = `${item.date.getFullYear()}-${item.date.getMonth()}`;
      let group = months.find(m => m.key === key);
      if (!group) {
        group = { key, label: MONTH_NAMES[item.date.getMonth()], year: item.date.getFullYear(), items: [] };
        months.push(group);
      }
      group.items.push(item);
    });
    return months;
  };
  const [llista, setLlista] = useState(proper ? 'queden' : 'jugats');
  if (MOBIL && totes.length) {
    const fets = [...DATABASE.matches].reverse().map(m => ({ data: totes.find(it => it.type === 'match' && jugat(it.data)?.id === m.id)?.data || { opponent: m.opponent, jornada: m.jornada, dateLabel: m.date } }));
    const files = llista === 'queden' ? totes.filter(it => it.type === 'match' && !passat(it))
      : llista === 'jugats' ? fets : [...fets].sort((a, b) => nota(jugat(b.data)).nota - nota(jugat(a.data)).nota);
    return (
      <div className="space-y-3 animate-fade-in">
        <Tria val={llista} on={setLlista} ops={[...(proper ? [['queden', 'Per jugar']] : []), ['jugats', 'Jugats'], ['millors', 'Per nota']]}/>
        <div className="bg-[#1a1a1a] rounded-2xl border border-white/5 divide-y divide-white/5">
          {files.map(({ data: c }) => { const m = jugat(c), riv = equipPerNom(R, c.opponent), n = m && nota(m); return (
            <button key={c.jornada} onClick={() => (m ? goTo('/partit/' + m.id) : riv && goTo('/rivals/' + riv.slug))} className="w-full flex items-center gap-3 px-3 h-[58px] text-left">
              <Escut equip={riv} size={30}/>
              <span className="flex-1 min-w-0"><b className="block text-sm font-bold text-white truncate">{c.opponent}</b><span className="block text-[11px] text-gray-400">{curt(c.jornada)} · {m ? c.dateLabel.split(' · ')[0] : c.dateLabel}{c.isHome == null ? '' : c.isHome ? ' · Local' : ' · Visitant'}</span></span>
              {m ? <><b className="font-mono text-sm" style={{ color: n.color }}>{n.nota.toFixed(1)}</b><Res m={m}/></> : riv && <span className="text-xs text-gray-400">{riv.pos}è · {riv.pts} pts</span>}
            </button>); })}
        </div>
      </div>
    );
  }
  const Mesos = ({ items }) => perMesos(items).map(month => (
    <div key={month.key} className="bg-[#1E1E1E] rounded-2xl border border-white/5 p-4">
      <h3 className="text-xs font-black text-[#E5C07B] uppercase tracking-widest mb-3 pb-2 border-b border-white/5">
        {month.label} {month.year}
      </h3>
      <div className="space-y-2">
        {month.items.map((item, i) => item.type === 'match' ? (
          <MatchRow key={i} match={item.data} played={jugat(item.data)} rival={equipPerNom(R, item.data.opponent)}/>
        ) : (
          <FreeWeekRow key={i} date={item.date}/>
        ))}
      </div>
    </div>
  ));

  return (
    <div className="space-y-6 animate-fade-in">
      <header>
        <h2 className="text-3xl font-black text-white mb-1">📅 Calendari</h2>
        <p className="text-gray-500 text-sm">{DATABASE.leagueLabel || season.period}</p>
      </header>

      {totes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p className="text-white font-bold">Encara no hi ha calendari</p>
          <p className="text-gray-700 text-xs mt-2 max-w-xs">Es publicarà quan es confirmi el calendari d'aquesta temporada.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {proper && <ProperPartit match={proper.data} rival={equipPerNom(R, proper.data.opponent)} R={R} />}
          {queden.length > 0 && <Mesos items={queden} />}
          {jugats.length > 0 && (
            <>
              <button onClick={() => setVeureJugats(v => !v)}
                className="w-full py-2.5 text-sm text-gray-400 hover:text-white border border-white/10 rounded-xl transition-colors">
                {veureJugats ? 'Amagar els partits jugats' : `Veure els partits jugats (${jugats.length})`}
              </button>
              {veureJugats && (
                <div className="space-y-2">
                  {jugats.map((item, i) => (
                    <MatchRow key={i} match={item.data} played={jugat(item.data)} rival={equipPerNom(R, item.data.opponent)}/>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
