import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

/* The watch's video, as a cinematic film section with its own quiet controls.
   It plays muted while on screen and pauses when scrolled away. */

const EASE = [0.22, 1, 0.36, 1];

const fmt = (s) => {
  if (!Number.isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

const Icon = {
  play: <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" />,
  pause: (
    <>
      <rect x="6.5" y="5" width="4" height="14" rx="1" fill="currentColor" />
      <rect x="13.5" y="5" width="4" height="14" rx="1" fill="currentColor" />
    </>
  ),
  muted: (
    <>
      <path d="M4 9.5h3l4.5-4v13L7 14.5H4z" fill="currentColor" />
      <path d="m16 9.5 5 5m0-5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  sound: (
    <>
      <path d="M4 9.5h3l4.5-4v13L7 14.5H4z" fill="currentColor" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </>
  ),
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />,
  shrink: <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />,
};

const Svg = ({ name, className = "h-4 w-4 md:h-5 md:w-5" }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    {Icon[name]}
  </svg>
);

function CtrlButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 md:h-10 md:w-10 text-white backdrop-blur-md transition-colors hover:bg-white/25"
    >
      {children}
    </button>
  );
}

export default function WatchFilm({ src, title, joined = false }) {
  const frameRef = useRef(null);
  const videoRef = useRef(null);
  const barRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [time, setTime] = useState({ now: 0, total: 0 });
  const [fullscreen, setFullscreen] = useState(false);
  const [userPaused, setUserPaused] = useState(false); // the visitor paused it: don't restart on scroll

  // Play while on screen, pause when scrolled away
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !userPaused && !reduceMotion) video.play().catch(() => {});
        else if (!entry.isIntersecting) video.pause();
      },
      { threshold: 0.35 }
    );
    io.observe(video);
    return () => io.disconnect();
  }, [userPaused, src]);

  // Smooth progress line while playing (drawn straight on the element, no re-render)
  useEffect(() => {
    if (!playing) return undefined;
    let raf;
    const tick = () => {
      const v = videoRef.current;
      if (v && barRef.current && v.duration) barRef.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === frameRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  if (!src) return null;

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      setUserPaused(false);
      v.play().catch(() => {});
    } else {
      setUserPaused(true);
      v.pause();
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const toggleFullscreen = () => {
    const frame = frameRef.current;
    const v = videoRef.current;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else if (frame?.requestFullscreen) frame.requestFullscreen().catch(() => {});
    else v?.webkitEnterFullscreen?.(); // iPhone
  };

  const seek = (e) => {
    e.stopPropagation();
    const v = videoRef.current;
    if (!v?.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    v.currentTime = ((e.clientX - rect.left) / rect.width) * v.duration;
    if (barRef.current) barRef.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
  };

  return (
    <section className={`bg-[#0b0b0b] pb-20 text-white md:pb-28 ${joined ? "pt-2" : "pt-20 md:pt-28"}`}>
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="mb-8 flex items-end justify-between gap-6 md:mb-12"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-white/50">In motion</p>
            <h2 className="mt-3 text-3xl font-light tracking-tight md:text-5xl">The film</h2>
          </div>
          {title && <p className="hidden max-w-xs truncate text-sm text-white/40 md:block">{title}</p>}
        </motion.div>

        <motion.div
          ref={frameRef}
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, ease: EASE }}
          onClick={togglePlay}
          className={`group relative w-full cursor-pointer overflow-hidden bg-black ${
            fullscreen ? "h-full" : "aspect-video rounded-2xl ring-1 ring-white/10 md:rounded-3xl"
          }`}
        >
          <video
            ref={videoRef}
            src={src}
            muted
            loop
            playsInline
            preload="metadata"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onLoadedMetadata={(e) => setTime({ now: 0, total: e.currentTarget.duration })}
            onTimeUpdate={(e) => setTime({ now: e.currentTarget.currentTime, total: e.currentTarget.duration })}
            className={`h-full w-full ${fullscreen ? "object-contain" : "object-cover"}`}
          />

          {/* Dim the picture under the controls */}
          <div
            className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20 transition-opacity duration-500 ${
              playing ? "opacity-60 md:opacity-0 md:group-hover:opacity-100" : "opacity-100"
            }`}
          />

          {/* Big play button while paused */}
          <div
            className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-all duration-500 ${
              playing ? "scale-90 opacity-0" : "scale-100 opacity-100"
            }`}
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-md md:h-24 md:w-24">
              <Svg name="play" className="ml-1 h-6 w-6 md:h-9 md:w-9" />
            </span>
          </div>

          {/* Controls */}
          <div
            className={`absolute inset-x-0 bottom-0 flex items-center gap-1.5 px-3 pb-4 md:gap-2 transition-opacity duration-500 md:px-6 md:pb-6 ${
              playing ? "opacity-100 md:opacity-0 md:group-hover:opacity-100" : "opacity-100"
            }`}
          >
            <CtrlButton label={playing ? "Pause" : "Play"} onClick={togglePlay}>
              <Svg name={playing ? "pause" : "play"} />
            </CtrlButton>
            <CtrlButton label={muted ? "Sound on" : "Sound off"} onClick={toggleMute}>
              <Svg name={muted ? "muted" : "sound"} />
            </CtrlButton>
            <span className="ml-2 text-xs tabular-nums text-white/70">
              {fmt(time.now)} <span className="text-white/35">/ {fmt(time.total)}</span>
            </span>
            <span className="ml-auto" />
            <CtrlButton label={fullscreen ? "Exit full screen" : "Full screen"} onClick={toggleFullscreen}>
              <Svg name={fullscreen ? "shrink" : "expand"} />
            </CtrlButton>
          </div>

          {/* Progress line, click to jump */}
          <div onClick={seek} className="absolute inset-x-0 bottom-0 h-3 cursor-pointer">
            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/15">
              <div ref={barRef} className="h-full origin-left scale-x-0 bg-[#C40D2E]" />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
