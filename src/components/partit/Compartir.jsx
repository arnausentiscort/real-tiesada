// La imatge del partit per al grup: marcador, golejadors i evolució, dibuixada al moment
import React, { useEffect, useRef, useState } from 'react';
import { Download, Send, X } from 'lucide-react';
import { evolucio, golejadorsDe, jn, marcador, PARAULA } from '../../portada.js';
import { BASE, Boto } from '../ui.jsx';

const W = 1080, H = 1350, F = '"Sofia Sans Extra Condensed"', G = '"Sofia Sans"';
const COL = { V: '#E5C07B', E: '#F4EDE3', D: '#EE6C56' };
const img = (src) => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });

async function dibuixa(cv, { match, db, rival, minuts }) {
  await Promise.all([document.fonts.load(`900 300px ${F}`), document.fonts.load(`700 60px ${F}`), document.fonts.load(`400 36px ${G}`)]).catch(() => {});
  const [e1, e2] = await Promise.all([img(BASE + 'escut.svg'), rival?.escut ? img(BASE + rival.escut) : null]);
  const c = cv.getContext('2d'), { gf, ga, r } = marcador(match), t = (s, x, y, font, col, al = 'left') => { c.font = font; c.fillStyle = col; c.textAlign = al; c.fillText(s, x, y); };
  cv.width = W; cv.height = H;
  c.fillStyle = '#0D0B0B'; c.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 120) { const g = c.createLinearGradient(0, H, 0, 250); g.addColorStop(0, 'rgba(142,35,26,.62)'); g.addColorStop(1, 'rgba(142,35,26,0)'); c.fillStyle = g; c.fillRect(x, 0, 60, H); }
  c.fillStyle = 'rgba(13,11,11,.42)'; c.fillRect(0, 0, W, H);
  const posa = (i, x, y, m) => { if (!i) return; const k = Math.min(m / (i.width || m), m / (i.height || m)), w = (i.width || m) * k, h = (i.height || m) * k; c.drawImage(i, x, y + (m - h) / 2, w, h); };
  posa(e1, 72, 72, 170); posa(e2, 268, 72, 170);
  t(`Jornada ${jn(match)}`, W - 72, 128, `700 58px ${F}`, '#F4EDE3', 'right'); t(match.date, W - 72, 178, `400 34px ${G}`, '#B5AB9F', 'right');
  t(`${PARAULA[r]} contra`, 72, 352, `400 44px ${G}`, '#B5AB9F');
  let mida = 150; c.font = `900 ${mida}px ${F}`; while (c.measureText(match.opponent).width > W - 144) c.font = `900 ${mida -= 6}px ${F}`;
  t(match.opponent, 72, 352 + mida * 0.88, c.font, '#F4EDE3');
  let m2 = 470; const s = `${gf}–${ga}`; c.font = `900 ${m2}px ${F}`; while (c.measureText(s).width > W - 130) c.font = `900 ${m2 -= 10}px ${F}`;
  t(s, 58, 870, c.font, COL[r]);
  const ev = evolucio(match), x0 = 72, x1 = W - 72, y0 = 925, y1 = 1075;
  if (ev.length) {
    const fi = Math.max(minuts * 60, ev.at(-1).t + 30), d = ev.map(e => e.a - e.b), up = Math.max(1, ...d), dn = Math.min(-1, ...d), X = v => x0 + (v / fi) * (x1 - x0), Y = v => y0 + ((up - v) / (up - dn)) * (y1 - y0), z = Y(0);
    const cam = () => { c.beginPath(); c.moveTo(x0, z); ev.forEach((e, i) => { c.lineTo(X(e.t), i ? Y(d[i - 1]) : z); c.lineTo(X(e.t), Y(d[i])); }); c.lineTo(x1, Y(d.at(-1))); };
    for (const [a, b, col, ple] of [[y0 - 9, z, '#E5C07B', '229,192,123'], [z, y1 + 9, '#EE6C56', '192,57,43']]) { c.save(); c.beginPath(); c.rect(0, a, W, b - a); c.clip(); cam(); c.lineTo(x1, z); c.closePath(); c.fillStyle = `rgba(${ple},.32)`; c.fill(); cam(); c.strokeStyle = col; c.lineWidth = 5; c.stroke(); c.restore(); }
    c.fillStyle = 'rgba(244,237,227,.35)'; c.fillRect(x0, z - 1, x1 - x0, 2);
  }
  const gols = golejadorsDe(match).map(([n, k]) => (db.roster.find(p => p.name === n)?.shirtName || n.toUpperCase()) + (k > 1 ? ` ${k}` : ''));
  c.font = `700 62px ${F}`; let y = 1165, linia = '';
  for (const g of gols) { const prova = linia ? `${linia},  ${g}` : g; if (c.measureText(prova).width > W - 144 && linia) { t(linia + ',', 72, y, `700 62px ${F}`, '#F4EDE3'); y += 64; linia = g; } else linia = prova; }
  if (linia) t(linia, 72, y, `700 62px ${F}`, '#F4EDE3');
  t('Real Tiesada', 72, H - 52, `400 34px ${G}`, '#B5AB9F');
}

export default function Compartir({ match, db, rival, minuts, onClose }) {
  const dlg = useRef(null), cv = useRef(null), [estat, setEstat] = useState('');
  useEffect(() => { dlg.current?.showModal(); dibuixa(cv.current, { match, db, rival, minuts }).then(() => setEstat('llest')); }, []);
  const fitxer = () => new Promise(r => cv.current.toBlob(b => r(new File([b], `real-tiesada-j${jn(match)}.png`, { type: 'image/png' })), 'image/png'));
  const baixa = async () => { const u = URL.createObjectURL(await fitxer()), a = document.createElement('a'); a.href = u; a.download = `real-tiesada-j${jn(match)}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
  const envia = async () => { const f = await fitxer(); try { if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else await baixa(); } catch { /* cancel·lat */ } };
  return (
    <dialog ref={dlg} onClose={onClose} onClick={e => e.target === dlg.current && dlg.current.close()} aria-label="Imatge del partit" className="m-auto w-[min(92vw,440px)] max-h-[94dvh] p-4 bg-ink-850 text-crema rounded-2xl backdrop:bg-black/80">
      <div className="flex items-center justify-between mb-2"><h2 className="font-display font-bold text-2xl">Imatge per al grup</h2><button type="button" aria-label="Tancar" onClick={() => dlg.current.close()} className="w-11 h-11 -mr-2 flex items-center justify-center"><X className="w-5 h-5"/></button></div>
      <canvas ref={cv} width={W} height={H} className="block mx-auto w-auto max-w-full max-h-[62dvh] rounded-lg bg-ink-950"/>
      <div className="flex gap-3 mt-4"><Boto className="flex-1" disabled={!estat} onClick={envia}><Send className="w-[18px] h-[18px]"/>Enviar</Boto><Boto tone="quiet" className="flex-1" disabled={!estat} onClick={baixa}><Download className="w-[18px] h-[18px]"/>Baixar</Boto></div>
    </dialog>
  );
}
