import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { Capcalera, Pestanyes, Tornar } from './ui.jsx';
import { useSeason } from '../SeasonContext.jsx';

const BASE = import.meta.env.BASE_URL;

function parseTime(t) {
  if (!t) return 0;
  const [m, s] = t.split(':').map(Number);
  return m * 60 + (s || 0);
}

// ── Construeix galeria NOMÉS amb fotos manuals ────────────────────
function buildGallery(matches) {
  const items = [];

  matches.forEach(match => {
    (match.events?.retransmissio || []).forEach(r => {
      if (!r.photo) return;
      items.push({
        type: 'manual',
        matchId: match.id,
        jornada: match.jornada,
        opponent: match.opponent,
        time: r.time,
        caption: r.text,
        url: r.photo,
        photoHover: r.photoHover || null,
        videoUrl: r.videoUrl || null,
        players: r.players || [],
      });
    });

    if (match.youtubeId) {
      (match.events?.retransmissio || []).forEach(r => {
        if (r.photo) return;
        if (!r.photoTimestamp) return;
        const secs = r.photoTimestamp;
        const ytUrl = `https://www.youtube.com/watch?v=${match.youtubeId}&t=${secs}s`;
        items.push({
          type: 'ytframe',
          matchId: match.id,
          jornada: match.jornada,
          opponent: match.opponent,
          time: r.time,
          caption: r.text,
          youtubeId: match.youtubeId,
          timestamp: secs,
          videoUrl: r.videoUrl || ytUrl,
          players: r.players || [],
        });
      });
    }
  });

  items.sort((a, b) => {
    const mi = matches.findIndex(m => m.id === a.matchId) - matches.findIndex(m => m.id === b.matchId);
    return mi !== 0 ? mi : parseTime(a.time) - parseTime(b.time);
  });

  return items;
}

const mini = (it, q) => it.type === 'manual' ? `${BASE}${it.url}` : `https://img.youtube.com/vi/${it.youtubeId}/${q}.jpg`;

function Foto({ item, onClick }) {
  const [hover, setHover] = useState(false);
  return (
    <button type="button" onClick={onClick} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} className="group block w-full text-left">
      <span className="relative block aspect-[4/3] overflow-hidden rounded-lg bg-black"><img src={hover && item.photoHover ? `${BASE}${item.photoHover}` : mini(item, 'hqdefault')} alt="" loading="lazy" className="w-full h-full object-cover"/>
        {item.type !== 'manual' && <Play className="absolute right-3 bottom-3 w-6 h-6" fill="currentColor"/>}</span>
      <span className="block mt-2 leading-snug line-clamp-2 group-hover:text-gold">{item.caption}</span><span className="block text-sm text-pols">{item.jornada}, minut {item.time}</span>
    </button>
  );
}

// ── Lightbox ──────────────────────────────────────────────────────
function Lightbox({ items, idx, onClose, onPrev, onNext, onJump, roster }) {
  const item = items[idx];
  const touchStartX = useRef(null);
  const thumbRef = useRef(null);

  // Desplaça les miniatures cap al seleccionat
  useEffect(() => {
    if (!thumbRef.current) return;
    const btn = thumbRef.current.children[idx];
    if (btn) btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [idx]);

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape')     onClose();
      if (e.key === 'ArrowLeft')  onPrev();
      if (e.key === 'ArrowRight') onNext();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose, onPrev, onNext]);

  const handleTouchStart = e => { touchStartX.current = e.touches[0].clientX; };
  const handleTouchEnd = e => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 48) dx < 0 ? onNext() : onPrev();
    touchStartX.current = null;
  };

  const isManual = item.type === 'manual';
  const imgSrc   = isManual
    ? `${BASE}${item.url}`
    : `https://img.youtube.com/vi/${item.youtubeId}/maxresdefault.jpg`;

  return (
    <div
      className="fixed inset-0 z-[400] flex flex-col"
      style={{background:'#000'}}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}>

      {/* ── Barra superior ── */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-4 py-3 z-20 pointer-events-none"
        style={{background:'linear-gradient(to bottom, rgba(0,0,0,0.75) 0%, transparent 100%)'}}>
        <span className="text-crema tabular-nums pointer-events-none">
          {idx + 1} / {items.length}
        </span>
        <button
          aria-label="Tancar" className="w-11 h-11 rounded-full flex items-center justify-center transition-all hover:bg-white/20 pointer-events-auto"
          style={{background:'rgba(255,255,255,0.1)'}}
          onClick={onClose}>
          <X className="w-4 h-4 text-white"/>
        </button>
      </div>

      {/* ── Imatge — ocupa tot l'espai disponible ── */}
      <div
        className="flex-1 flex items-center justify-center relative overflow-hidden"
        onClick={onClose}>
        <img
          key={idx}
          src={imgSrc}
          alt={item.caption}
          className="max-w-full max-h-full object-contain select-none"
          style={{userSelect:'none', WebkitUserDrag:'none'}}
          onClick={e => e.stopPropagation()}
          onError={!isManual ? e => { e.target.src = `https://img.youtube.com/vi/${item.youtubeId}/hqdefault.jpg`; } : undefined}
          draggable={false}
        />

        {/* Botons prev/next sobre la imatge */}
        {idx > 0 && (
          <button
            aria-label="Foto anterior" className="absolute left-3 w-11 h-11 rounded-full flex items-center justify-center transition-all hover:bg-white/25"
            style={{background:'rgba(255,255,255,0.12)', backdropFilter:'blur(8px)'}}
            onClick={e => { e.stopPropagation(); onPrev(); }}>
            <ChevronLeft className="w-6 h-6 text-white"/>
          </button>
        )}
        {idx < items.length - 1 && (
          <button
            aria-label="Foto següent" className="absolute right-3 w-11 h-11 rounded-full flex items-center justify-center transition-all hover:bg-white/25"
            style={{background:'rgba(255,255,255,0.12)', backdropFilter:'blur(8px)'}}
            onClick={e => { e.stopPropagation(); onNext(); }}>
            <ChevronRight className="w-6 h-6 text-white"/>
          </button>
        )}
      </div>

      {/* ── Barra inferior: caption + miniatures ── */}
      <div className="shrink-0 z-20"
        style={{background:'linear-gradient(to top, #000 60%, transparent 100%)'}}>

        {/* Caption */}
        <div className="px-4 pt-4 pb-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-[15px] leading-snug">{item.caption}</p>
              <p className="text-sorra mt-1">
                {item.jornada}, contra {item.opponent}. Minut {item.time}
              </p>
              {item.players?.length > 0 && <p className="text-pols mt-1">{item.players.map(p => roster.find(r => r.name === p)?.shirtName || p).join(', ')}</p>}
            </div>
            {item.videoUrl && (
              <a href={item.videoUrl} target="_blank" rel="noopener noreferrer"
                className="shrink-0 min-h-[44px] inline-flex items-center gap-2 text-gold font-semibold">
                <Play className="w-4 h-4" fill="currentColor"/>Vídeo
              </a>
            )}
          </div>
        </div>

        {/* Strip de miniatures */}
        <div
          ref={thumbRef}
          className="flex gap-1.5 overflow-x-auto px-4 pb-5 pt-1"
          style={{scrollbarWidth:'none', msOverflowStyle:'none'}}>
          {items.map((it, i) => (
            <button
              key={i} aria-label={`Foto ${i + 1}`}
              className="shrink-0 rounded-lg overflow-hidden transition-all"
              style={{
                width: 60, height: 45,
                border: `2px solid ${i === idx ? 'rgba(255,255,255,0.8)' : 'transparent'}`,
                opacity: i === idx ? 1 : 0.35,
              }}
              onClick={e => { e.stopPropagation(); onJump(i); }}>
              {it.type === 'manual'
                ? <img src={`${BASE}${it.url}`} className="w-full h-full object-cover" loading="lazy"/>
                : <img src={`https://img.youtube.com/vi/${it.youtubeId}/default.jpg`} className="w-full h-full object-cover" loading="lazy"/>
              }
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Component principal ───────────────────────────────────────────
export default function Galeria() {
  const { db: DATABASE } = useSeason();
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const [filter, setFilter] = useState('all');

  const allItems = useMemo(() => buildGallery(DATABASE.matches), [DATABASE]);

  const filtered = useMemo(() => {
    if (filter === 'all') return allItems;
    return allItems.filter(i => i.matchId === filter);
  }, [allItems, filter]);

  const openLightbox  = useCallback(i => setLightboxIdx(i), []);
  const closeLightbox = useCallback(() => setLightboxIdx(null), []);
  const prevItem      = useCallback(() => setLightboxIdx(i => Math.max(0, i - 1)), []);
  const nextItem      = useCallback(() => setLightboxIdx(i => Math.min(filtered.length - 1, i + 1)), [filtered.length]);
  const jumpItem      = useCallback(i => setLightboxIdx(i), []);

  const matchesWithContent = DATABASE.matches.filter(m => allItems.some(i => i.matchId === m.id));

  const cap = <><Tornar to="/dades">Estadístiques</Tornar><Capcalera sub={allItems.length ? `${allItems.length} moments de la temporada.` : null}>Galeria</Capcalera></>;
  if (!allItems.length) return <div>{cap}<p className="text-[15px] text-sorra max-w-prose">Aquesta temporada encara no hi ha fotos. Les del Split 2 hi són: canvia de temporada a dalt.</p></div>;
  return (
    <div>
      {cap}
      {matchesWithContent.length > 1 && <Pestanyes label="Quin partit" value={filter} onChange={setFilter} items={[['all', 'Tots'], ...matchesWithContent.map(m => [m.id, m.opponent])]} className="mb-3"/>}
      <div className="grid items-start grid-cols-2 md:grid-cols-3 gap-x-3 gap-y-6 md:gap-x-6 md:gap-y-9">{filtered.map((item, i) => <Foto key={i} item={item} onClick={() => openLightbox(i)}/>)}</div>
      {lightboxIdx !== null && <Lightbox items={filtered} idx={lightboxIdx} onClose={closeLightbox} onPrev={prevItem} onNext={nextItem} onJump={jumpItem} roster={DATABASE.roster}/>}
    </div>
  );
}
