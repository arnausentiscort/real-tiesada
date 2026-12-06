import { supabase } from '../supabase.js';
import { mock } from './mock.js';

export const isProva = () => sessionStorage.getItem('rt:gala:prova') === '1';
const useMock = () => isProva() || (import.meta.env.DEV && localStorage.getItem('rt:gala:mock') === '1');

const rpc = async (fn, args) => {
  if (useMock()) return mock[fn](args || {});
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data;
};

const codeKey = () => isProva() ? 'rt:gala:code:prova' : 'rt:gala:code';
export const savedCode = () => localStorage.getItem(codeKey());
export const saveCode = (c) => c ? localStorage.setItem(codeKey(), c) : localStorage.removeItem(codeKey());

export const login      = (code) => rpc('gala_login', { p_code: code });
export const myVotes    = async (code) => Object.fromEntries((await rpc('gala_my_votes', { p_code: code }) || []).map(r => [r.award, r.picks]));
export const vote       = (code, award, picks) => rpc('gala_vote', { p_code: code, p_award: award, p_picks: picks });
export const status     = () => rpc('gala_status');
export const openGala   = (admin) => rpc('gala_open', { p_admin: admin });
export const finalists  = async (award, n) => (await rpc('gala_finalists', { p_award: award, p_n: n }) || []).map(r => r.pick);
export const winner     = async (award) => (await rpc('gala_winner', { p_award: award }) || []).map(r => r.pick);

export const sendFeedback = async (who, screen, text) => {
  const { error } = await supabase.from('gala_feedback').insert({ who, screen, text });
  if (error) throw new Error(error.message);
};
