"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** Video sin sonido que corre solo cuando está en pantalla. Se puede pausar y respeta "reducir movimiento". */
export function DestinationVideo({ src, poster, label, className = "" }: { src: string; poster: string; label: string; className?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const stopped = useRef(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    stopped.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !stopped.current) el.play().catch(() => {});
      else el.pause();
    }, { threshold: 0.35 });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  const toggle = () => {
    const el = video.current!;
    stopped.current = !el.paused;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };
  return (
    <div className={`relative overflow-hidden rounded-[2rem] bg-brand-900 shadow-2xl ${className}`}>
      <video ref={video} src={src} poster={poster} aria-label={label} muted loop playsInline preload="none"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} className="aspect-[2/3] w-full object-cover" />
      <button type="button" onClick={toggle} aria-label={playing ? "Pausar video" : "Reproducir video"}
        className="absolute right-4 bottom-4 grid size-12 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/75">
        {playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
      </button>
    </div>
  );
}
