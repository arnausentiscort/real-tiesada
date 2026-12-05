import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

let ytApiPromise = null;

function loadYTApi() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') prev();
      resolve(window.YT);
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

export default function ClipPlayer({ clip, autoplay = true, muted = true, className = '' }) {
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const readyRef = useRef(false);
  const clipRef = useRef(clip);
  const [isMuted, setIsMuted] = useState(muted);
  const [ready, setReady] = useState(false);

  clipRef.current = clip;

  useEffect(() => {
    setIsMuted(muted);
    if (readyRef.current && playerRef.current) {
      if (muted) playerRef.current.mute?.();
      else playerRef.current.unMute?.();
    }
  }, [muted]);

  useEffect(() => {
    if (!clip?.youtubeId || !hostRef.current) return undefined;

    let cancelled = false;
    let loopTimer = null;
    const mountNode = document.createElement('div');
    mountNode.className = 'w-full h-full';
    hostRef.current.innerHTML = '';
    hostRef.current.appendChild(mountNode);
    readyRef.current = false;
    setReady(false);

    const startSec = Math.floor(clip.start);
    const endSec = Math.ceil(clip.end);

    loadYTApi().then((YT) => {
      if (cancelled || !YT?.Player || !hostRef.current) return;

      const player = new YT.Player(mountNode, {
        videoId: clip.youtubeId,
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        playerVars: {
          start: startSec,
          end: endSec,
          autoplay: autoplay ? 1 : 0,
          mute: isMuted ? 1 : 0,
          controls: 0,
          rel: 0,
          playsinline: 1,
          modestbranding: 1,
          disablekb: 1,
        },
        events: {
          onReady: (e) => {
            if (cancelled) return;
            readyRef.current = true;
            setReady(true);
            if (isMuted) e.target.mute();
            else e.target.unMute();
            if (autoplay) e.target.playVideo();
          },
          onStateChange: (e) => {
            if (cancelled || !clipRef.current) return;
            if (e.data === YT.PlayerState.ENDED && autoplay) {
              e.target.seekTo(clipRef.current.start, true);
              e.target.playVideo();
            }
          },
        },
      });

      playerRef.current = player;

      loopTimer = window.setInterval(() => {
        if (!readyRef.current || !playerRef.current || !clipRef.current) return;
        const p = playerRef.current;
        if (typeof p.getCurrentTime !== 'function' || typeof p.getPlayerState !== 'function') return;
        const state = p.getPlayerState();
        const current = p.getCurrentTime();
        const { start, end } = clipRef.current;
        if (state === YT.PlayerState.ENDED || (current >= end - 0.2 && state === YT.PlayerState.PLAYING)) {
          p.seekTo(start, true);
          p.playVideo();
        }
      }, 250);
    });

    return () => {
      cancelled = true;
      if (loopTimer) window.clearInterval(loopTimer);
      readyRef.current = false;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignorem errors si el node ja s'ha tret del DOM
        }
        playerRef.current = null;
      }
      if (hostRef.current) hostRef.current.innerHTML = '';
    };
  }, [clip?.youtubeId]);

  useEffect(() => {
    const p = playerRef.current;
    if (!readyRef.current || !p || !clip?.youtubeId) return;
    setReady(false);
    const params = {
      videoId: clip.youtubeId,
      startSeconds: clip.start,
      endSeconds: clip.end,
    };
    if (autoplay) p.loadVideoById(params);
    else p.cueVideoById(params);
    const id = window.setTimeout(() => setReady(true), 250);
    return () => window.clearTimeout(id);
  }, [clip?.youtubeId, clip?.start, clip?.end, autoplay]);

  const toggleMute = (e) => {
    e.stopPropagation();
    const next = !isMuted;
    setIsMuted(next);
    if (readyRef.current && playerRef.current) {
      if (next) playerRef.current.mute?.();
      else playerRef.current.unMute?.();
    }
  };

  if (!clip?.youtubeId) {
    return (
      <div className={`aspect-video w-full rounded-2xl bg-black flex items-center justify-center text-white/40 text-sm ${className}`}>
        Clip no disponible
      </div>
    );
  }

  return (
    <div className={`relative aspect-video w-full overflow-hidden rounded-2xl bg-black ${className}`}>
      <div
        ref={hostRef}
        className={`w-full h-full pointer-events-none transition-opacity duration-500 motion-reduce:transition-none ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {!ready && (
        <div className="absolute inset-0 bg-[#1A1A1A] animate-pulse motion-reduce:animate-none pointer-events-none" />
      )}
      <button
        type="button"
        onClick={toggleMute}
        aria-label={isMuted ? 'Activar so' : 'Silenciar'}
        className="absolute bottom-2.5 right-2.5 z-10 min-w-[44px] min-h-[44px] rounded-full bg-black/65 hover:bg-black/85 text-white/90 flex items-center justify-center transition-colors backdrop-blur-sm"
      >
        {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5 text-[#E5C07B]" />}
      </button>
    </div>
  );
}
