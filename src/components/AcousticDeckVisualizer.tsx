import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PlaybackSource } from '../utils/audioSynth';
import { ChameleonTheme, DEFAULT_CHAMELEON_THEME } from '../utils/colorExtractor';

interface AcousticDeckVisualizerProps {
  trackId: string;
  title: string;
  artists: string;
  bpm: number;
  energy: number;
  hookStart: string;
  hookEnd: string;
  isPlaying: boolean;
  activeSource: PlaybackSource;
  artworkUrl: string | null;
  transitionTrigger?: number;
  chameleonTheme?: ChameleonTheme;
}

export const AcousticDeckVisualizer: React.FC<AcousticDeckVisualizerProps> = ({
  trackId,
  title,
  bpm,
  energy,
  hookStart,
  hookEnd,
  isPlaying,
  activeSource,
  artworkUrl,
  transitionTrigger = 0,
  chameleonTheme = DEFAULT_CHAMELEON_THEME,
}) => {
  const [tick, setTick] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);

  // Trigger a sonic shockwave ring whenever play state toggles or track changes
  useEffect(() => {
    setPulseKey((k) => k + 1);
  }, [isPlaying, trackId, transitionTrigger]);

  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.max(95, Math.round((60 / bpm) * 240));
    const timer = window.setInterval(() => {
      setTick((t) => (t + 1) % 32);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, bpm]);

  const bars = Array.from({ length: 24 }, (_, idx) => {
    if (!isPlaying) return 0.14 + (((idx * 7) % 16) / 100);
    const wave = Math.sin((idx + tick) * 0.65) * 0.5 + 0.5;
    const pulse = (idx + tick) % 4 === 0 ? 1 : 0.68;
    const scaleY = 0.18 + wave * pulse * (energy * 0.075);
    return Math.min(0.95, Math.max(0.14, scaleY));
  });

  return (
    <div
      className="w-full lg:w-[390px] rounded-xl bg-[#070709] border p-2.5 sm:p-4 flex flex-col justify-between shrink-0 select-none relative overflow-hidden transition-all duration-700"
      style={{
        borderColor: isPlaying
          ? `rgba(${chameleonTheme.primaryRgb}, 0.34)`
          : 'rgba(255, 255, 255, 0.08)',
        boxShadow: isPlaying
          ? `0 0 38px -8px rgba(${chameleonTheme.primaryRgb}, 0.24), inset 0 0 28px rgba(${chameleonTheme.primaryRgb}, 0.06)`
          : 'none',
      }}
    >
      {/* Persistent Chameleon Ambient Backlight inside the Deck Well */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-1000"
        style={{
          opacity: isPlaying ? 0.25 : 0.1,
          background: `radial-gradient(circle at 24% 52%, rgba(${chameleonTheme.primaryRgb}, 0.45) 0%, rgba(${chameleonTheme.secondaryRgb}, 0.16) 45%, rgba(7, 7, 9, 0) 78%)`,
        }}
      />

      {/* Dynamic Chromatic Shockwave Flash on Track Change / Play */}
      <AnimatePresence mode="popLayout">
        <motion.div
          key={`flash-${pulseKey}`}
          initial={{ opacity: isPlaying ? 0.42 : 0.18, scale: 0.84 }}
          animate={{ opacity: 0, scale: 1.52 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-0 rounded-xl"
          style={{
            background: `radial-gradient(circle at 26% 52%, rgba(${chameleonTheme.primaryRgb}, 0.48) 0%, rgba(${chameleonTheme.secondaryRgb}, 0) 72%)`,
          }}
        />
      </AnimatePresence>

      {/* Top Telemetry Row with Animated Track Cue Status */}
      <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-mono-tabular text-zinc-400 relative z-10 gap-2">
        <span className="truncate">
          {activeSource === 'stream' ? 'APPLE MUSIC · 256K AAC' : 'OFFLINE SYNTH ENGINE'}
        </span>
        <AnimatePresence mode="wait">
          <motion.span
            key={`${trackId}-${isPlaying ? 'play' : 'pause'}`}
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="font-semibold transition-colors duration-700 shrink-0"
            style={{ color: chameleonTheme.primaryHex }}
          >
            {bpm} BPM · {hookStart}–{hookEnd}
          </motion.span>
        </AnimatePresence>
      </div>

      {/* Center Rotary Platter + Motorized Tonearm + 24-Band Acoustic Equalizer */}
      <div className="my-2 sm:my-4 flex items-center gap-3 sm:gap-5 relative z-10">
        {/* Turntable Platter Well */}
        <div className="relative w-16 h-16 sm:w-24 sm:h-24 flex items-center justify-center shrink-0">
          {/* Breathing Chameleon Halo Under the Vinyl Platter */}
          <motion.div
            animate={{
              scale: isPlaying ? [0.95, 1.12, 0.95] : 0.92,
              opacity: isPlaying ? [0.35, 0.65, 0.35] : 0.15,
            }}
            transition={{
              duration: Math.max(1.4, (60 / bpm) * 2),
              repeat: isPlaying ? Infinity : 0,
              ease: 'easeInOut',
            }}
            className="pointer-events-none absolute inset-1 rounded-full blur-md transition-colors duration-700"
            style={{
              background: `radial-gradient(circle, rgba(${chameleonTheme.primaryRgb}, 0.65) 0%, rgba(${chameleonTheme.secondaryRgb}, 0) 75%)`,
            }}
          />

          {/* Expanding Sonic Ring on Play / Track Drop */}
          <AnimatePresence>
            {isPlaying && (
              <motion.div
                key={`ring-${pulseKey}`}
                initial={{ opacity: 0.85, scale: 0.76 }}
                animate={{ opacity: 0, scale: 1.58 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-0 rounded-full border"
                style={{ borderColor: chameleonTheme.primaryHex }}
              />
            )}
          </AnimatePresence>

          {/* Outer Strobe Bezel */}
          <motion.div
            animate={{
              scale: isPlaying ? 1 : 0.965,
              opacity: isPlaying ? 1 : 0.8,
            }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="w-14 h-14 sm:w-20 sm:h-20 rounded-full bg-[#101219] border flex items-center justify-center relative overflow-hidden shadow-inner transition-colors duration-500"
            style={{
              borderColor: isPlaying
                ? `rgba(${chameleonTheme.primaryRgb}, 0.7)`
                : 'rgba(255, 255, 255, 0.15)',
            }}
          >
            {/* Disc Swap Animation on Track Change */}
            <AnimatePresence mode="wait">
              <motion.div
                key={trackId}
                initial={{ opacity: 0, scale: 0.72, rotate: -60 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 1.18, rotate: 60 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className="w-full h-full rounded-full"
              >
                <div
                  className="w-full h-full rounded-full flex items-center justify-center vinyl-platter-spin"
                  style={{
                    animationPlayState: isPlaying ? 'running' : 'paused',
                  }}
                >
                  {artworkUrl ? (
                    <img
                      src={artworkUrl}
                      alt={title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-90"
                    />
                  ) : (
                    <div
                      className="w-full h-full rounded-full transition-colors duration-700"
                      style={{
                        background: `conic-gradient(from 0deg, #101218, #272B3A, #101218, rgba(${chameleonTheme.primaryRgb}, 0.35), #101218)`,
                      }}
                    />
                  )}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Vinyl Grooves & Spindle Center Cap */}
            <div className="pointer-events-none absolute inset-1.5 sm:inset-2 rounded-full border border-white/10" />
            <div
              className="pointer-events-none absolute w-4 h-4 sm:w-6 sm:h-6 rounded-full bg-[#070709] border flex items-center justify-center shadow-md transition-colors duration-700"
              style={{ borderColor: chameleonTheme.primaryHex }}
            >
              <motion.div
                animate={{ scale: isPlaying ? [1, 1.35, 1] : 1 }}
                transition={{
                  duration: 60 / bpm,
                  repeat: isPlaying ? Infinity : 0,
                  ease: 'easeInOut',
                }}
                className="w-1.5 h-1.5 rounded-full transition-colors duration-700"
                style={{ backgroundColor: chameleonTheme.primaryHex }}
              />
            </div>
          </motion.div>

          {/* Motorized Tonearm that pivots onto the record when playing */}
          <motion.div
            animate={{
              rotate: isPlaying ? 24 : 0,
            }}
            transition={{
              type: 'spring',
              stiffness: 180,
              damping: 22,
              mass: 0.8,
            }}
            style={{ transformOrigin: '85% 15%' }}
            className="pointer-events-none absolute -top-1 -right-1 w-8 h-12 sm:w-10 sm:h-16 z-20"
          >
            {/* Tonearm Pivot Base */}
            <div className="absolute top-1 right-1 w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 rounded-full bg-zinc-700 border border-white/30" />
            {/* Tonearm Shaft */}
            <div
              className="absolute top-2.5 sm:top-3 right-2 sm:right-2.5 w-[2px] h-7 sm:h-11 rounded-full origin-top -rotate-12 transition-colors duration-700"
              style={{
                background: `linear-gradient(to bottom, #d4d4d8, ${chameleonTheme.primaryHex})`,
              }}
            />
            {/* Cartridge Stylus Head */}
            <div
              className="absolute bottom-1 sm:bottom-1.5 right-3 sm:right-4 w-2 h-2 rounded-xs transition-all duration-700"
              style={{
                backgroundColor: chameleonTheme.primaryHex,
                boxShadow: `0 0 10px rgba(${chameleonTheme.primaryRgb}, 0.85)`,
              }}
            />
          </motion.div>
        </div>

        {/* 24-Band Live Spectrum Visualizer using compositor-only scaleY with spring physics */}
        <div
          className="flex-1 h-14 sm:h-20 flex items-end justify-between gap-[1.5px] sm:gap-[3px] px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg bg-[#0C0D12] border relative overflow-hidden transition-colors duration-700"
          style={{
            borderColor: isPlaying
              ? `rgba(${chameleonTheme.primaryRgb}, 0.2)`
              : 'rgba(255, 255, 255, 0.05)',
          }}
        >
          {bars.map((scaleVal, i) => (
            <motion.span
              key={i}
              animate={{
                scaleY: scaleVal,
                opacity: isPlaying ? 1 : 0.35,
              }}
              transition={{
                type: 'spring',
                stiffness: 220,
                damping: 24,
                mass: 0.5,
              }}
              style={{
                transformOrigin: 'bottom',
                backgroundColor: isPlaying
                  ? scaleVal > 0.72
                    ? chameleonTheme.secondaryHex
                    : chameleonTheme.primaryHex
                  : 'rgba(255, 255, 255, 0.25)',
                boxShadow:
                  isPlaying && scaleVal > 0.7
                    ? `0 0 8px rgba(${chameleonTheme.primaryRgb}, 0.55)`
                    : 'none',
              }}
              className="flex-1 min-w-0 h-full rounded-full transition-colors duration-500"
            />
          ))}
        </div>
      </div>

      {/* Bottom Status Row with Live Chromatic Swatch & State Transition */}
      <div className="flex items-center justify-between text-[10px] font-mono-tabular text-zinc-400 relative z-10 gap-2">
        <div className="flex items-center gap-1.5 truncate">
          <span
            className="w-2 h-2 rounded-full shrink-0 transition-all duration-700"
            style={{
              backgroundColor: chameleonTheme.primaryHex,
              boxShadow: `0 0 8px rgba(${chameleonTheme.primaryRgb}, 0.9)`,
            }}
          />
          <span className="truncate">{chameleonTheme.moodLabel}</span>
        </div>
        <AnimatePresence mode="wait">
          <motion.span
            key={isPlaying ? 'playing' : 'paused'}
            initial={{ opacity: 0, x: 6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -6 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="shrink-0 font-medium transition-colors duration-700"
            style={{ color: isPlaying ? chameleonTheme.primaryHex : '#71717a' }}
          >
            {isPlaying ? 'LOCKED · PLAYING' : 'DECK PAUSED'}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
};
