import React, { useState, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { supabase } from '../supabase.js';
import { useSeason } from '../SeasonContext.jsx';


function getMatchPlayers(roster, match) {
  const names = new Set();
  (match.events?.substitutions || []).forEach(sub => (sub.onPitch || []).forEach(n => names.add(n)));
  (match.events?.goals || []).forEach(g => {
    if (g.scorer) names.add(g.scorer);
    if (g.assist) names.add(g.assist);
    (g.onPitch || []).forEach(n => names.add(n));
  });
  (match.events?.retransmissio || []).forEach(r => (r.players || []).forEach(n => names.add(n)));
  if (match.savesManual) Object.keys(match.savesManual).forEach(n => names.add(n));
  if (names.size === 0) roster.forEach(p => names.add(p.name));
  return [...names].filter(n => roster.find(r => r.name === n));
}

function dorsal(roster, name) {
  const pl = roster.find(r => r.name === name);
  return pl?.shirtName || name.split(' ')[0].toUpperCase();
}


export default function MvpVoting({ match }) {
  const { db: DATABASE } = useSeason();
  const roster = DATABASE.roster;
  const voterKey = `mvp_voter_${match.id}`;

  const [voterName, setVoterName] = useState(() => localStorage.getItem(voterKey));
  // step: 0=qui ets, 1=or, 2=plata, 3=coure, 4=votat
  const [step, setStep] = useState(0);
  const [gold, setGold] = useState(null);
  const [silver, setSilver] = useState(null);
  const [bronze, setBronze] = useState(null);
  const [rows, setRows] = useState([]);
  const [alreadyVoted, setAlreadyVoted] = useState(null);
  const [message, setMessage] = useState(null);

  const players = roster.map(p => p.name);

  async function fetchRows() {
    const { data, error } = await supabase
      .from('mvp_votes')
      .select('voter_name, gold, silver, bronze')
      .eq('match_id', match.id);
    if (!error) setRows(data || []);
  }

  async function checkVoted(name) {
    if (!name) return;
    const { data, error } = await supabase
      .from('mvp_votes')
      .select('voter_name, gold, silver, bronze')
      .eq('match_id', match.id)
      .eq('voter_name', name)
      .limit(1);
    if (!error && data && data.length > 0) {
      setAlreadyVoted(data[0]);
      setStep(4);
    } else {
      setAlreadyVoted(null);
      setStep(1);
    }
  }

  useEffect(() => {
    fetchRows();
    if (voterName) checkVoted(voterName);
    const interval = setInterval(fetchRows, 15000);
    return () => clearInterval(interval);
  }, [match.id]);

  function flashMessage(text) {
    setMessage(text);
    setTimeout(() => setMessage(null), 2200);
  }

  async function handleSelectVoter(name) {
    setVoterName(name);
    localStorage.setItem(voterKey, name);
    setGold(null); setSilver(null); setBronze(null);
    await checkVoted(name);
  }

  async function handleVote(bronzeVal) {
    const b = bronzeVal ?? bronze;
    if (!gold || !silver || !b) { flashMessage('Selecciona els 3 jugadors'); return; }

    const { data: existing, error: checkErr } = await supabase
      .from('mvp_votes')
      .select('voter_name')
      .eq('match_id', match.id)
      .eq('voter_name', voterName)
      .limit(1);
    if (checkErr) { console.error(checkErr); return; }
    if (existing && existing.length > 0) {
      flashMessage('Ja has votat');
      await checkVoted(voterName);
      return;
    }

    const { error } = await supabase
      .from('mvp_votes')
      .insert({ match_id: match.id, voter_name: voterName, gold, silver, bronze: b });
    if (error) { console.error('insert error', error); flashMessage(`Error: ${error.message}`); return; }
    setBronze(b);
    setAlreadyVoted({ voter_name: voterName, gold, silver, bronze: b });
    setStep(4);
    await fetchRows();
  }

  const PAS = { 0: ['Qui ets?', players, handleSelectVoter], 1: ['El millor', players, n => { setGold(n); setStep(2); }], 2: ['El segon', players.filter(n => n !== gold), n => { setSilver(n); setStep(3); }], 3: ['El tercer', players.filter(n => n !== gold && n !== silver), handleVote] }[step];
  const triats = step === 4 && alreadyVoted ? [alreadyVoted.gold, alreadyVoted.silver, alreadyVoted.bronze] : [gold, silver].slice(0, Math.max(0, step - 1));

  return (
    <details className="group border-y border-ratlla">
      <summary className="min-h-[64px] flex items-center gap-3 cursor-pointer list-none"><b className="flex-1 font-display text-2xl">Votar l'MVP</b><span className="text-pols">{step === 4 ? 'Ja has votat' : rows.length ? `${rows.length} ${rows.length === 1 ? 'vot' : 'vots'}` : ''}</span><ChevronDown className="w-5 h-5 text-pols transition-transform group-open:rotate-180"/></summary>
      <div className="pb-6">
        {triats.length > 0 && <ol className="flex flex-wrap gap-x-7 gap-y-2 mb-4">{triats.map((n, i) => <li key={i} className="font-display text-2xl font-bold"><span className="text-pols mr-1.5">{i + 1}</span><span className={i ? '' : 'text-gold'}>{dorsal(roster, n)}</span></li>)}</ol>}
        {PAS && <>
          <div className="flex items-center justify-between min-h-[44px]"><p className="text-lg font-semibold">{PAS[0]}</p>
            {step > 0 && <button type="button" onClick={() => { if (step === 1) { setVoterName(null); localStorage.removeItem(voterKey); setStep(0); } else setStep(step - 1); }} className="min-h-[44px] text-gold font-semibold">{step === 1 ? `No soc ${dorsal(roster, voterName)}` : 'Enrere'}</button>}</div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">{PAS[1].map(n => <button key={n} type="button" onClick={() => PAS[2](n)} className="min-h-[48px] px-2 rounded-lg bg-ink-800 hover:bg-ink-700 font-display font-bold text-lg truncate">{dorsal(roster, n)}</button>)}</div></>}
        <p role="status" className="text-gold font-semibold">{message}</p>
      </div>
    </details>
  );
}
