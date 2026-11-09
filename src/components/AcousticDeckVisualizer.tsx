import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PlaybackSource } from '../utils/audioSynth';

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
}) => {
  const [tick, setTick] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);

  // Trigger a sonic shockwave ring whenever play state toggles or track changes
  useEffect(() => {
    setPulseKey((k) => k + 1);
  }, [isPlaying, trackId, transitionTrigger]);

  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.max(90, Math.round((60 / bpm) * 250));
    const timer = window.setInterval(() => {
      setTick((t) => (t + 1) % 32);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, bpm]);

  const bars = Array.from({ length: 24 }, (_, idx) => {
    if (!isPlaying) return 0.14 + (((idx * 7) % 16) / 100);
    const wave = Math.sin((idx + tick) * 0.65) * 0.5 + 0.5;
    const pulse = (idx + tick) % 4 === 0 ? 1 : 0.65;
    const scaleY = 0.18 + wave * pulse * (energy * 0.075);
    return Math.min(0.95, Math.max(0.14, scaleY));
  });

  return (
    <div className="w-full lg:w-[390px] rounded-xl bg-[#070709] border border-white/[0.08] p-4 flex flex-col justify-between shrink-0 select-none relative overflow-hidden">
      {/* Subtle Ambient Gold Shockwave Flash on Track Change / Play */}
      <AnimatePresence mode="popLayout">
        <motion.div
          key={`flash-${pulseKey}`}
          initial={{ opacity: isPlaying ? 0.35 : 0.15, scale: 0.85 }}
          animate={{ opacity: 0, scale: 1.45 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute inset-0 rounded-xl"
          style={{
            background:
              'radial-gradient(circle at 26% 52%, rgba(229, 169, 60, 0.38) 0%, rgba(229, 169, 60, 0) 70%)',
          }}
        />
      </AnimatePresence>

      {/* Top Telemetry Row with Animated Track Cue Status */}
      <div className="flex items-center justify-between text-[11px] font-mono-tabular text-zinc-400 relative z-10">
        <span>
          {activeSource === 'stream' ? 'APPLE MUSIC · 256KBPS AAC' : 'OFFLINE SYNTH ENGINE'}
        </span>
        <AnimatePresence mode="wait">
          <motion.span
            key={`${trackId}-${isPlaying ? 'play' : 'pause'}`}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="text-[#E5A93C] font-semibold"
          >
            {bpm} BPM · CUT {hookStart}–{hookEnd}
          </motion.span>
        </AnimatePresence>
      </div>

      {/* Center Rotary Platter + Motorized Tonearm + 24-Band Acoustic Equalizer */}
      <div className="my-4 flex items-center gap-5 relative z-10">
        {/* Turntable Platter Well */}
        <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
          {/* Expanding Sonic Ring on Play / Track Drop */}
          <AnimatePresence>
            {isPlaying && (
              <motion.div
                key={`ring-${pulseKey}`}
                initial={{ opacity: 0.75, scale: 0.75 }}
                animate={{ opacity: 0, scale: 1.55 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-0 rounded-full border border-[#E5A93C]"
              />
            )}
          </AnimatePresence>

          {/* Outer Strobe Bezel */}
          <motion.div
            animate={{
              scale: isPlaying ? 1 : 0.96,
              opacity: isPlaying ? 1 : 0.75,
            }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`w-22 h-22 rounded-full bg-[#101219] border flex items-center justify-center relative overflow-hidden shadow-inner transition-colors duration-200 ${
              isPlaying ? 'border-[#E5A93C]/60' : 'border-white/15'
            }`}
          >
            {/* Disc Swap Animation on Track Change */}
            <AnimatePresence mode="wait">
              <motion.div
                key={trackId}
                initial={{ opacity: 0, scale: 0.65, rotate: -75 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 1.25, rotate: 75 }}
                transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                className="w-full h-full rounded-full"
              >
                <div
                  className={`w-full h-full rounded-full flex items-center justify-center ${
                    isPlaying ? 'animate-spin' : ''
                  }`}
                  style={{ animationDuration: '4.2s' }}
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
                      className="w-full h-full rounded-full"
                      style={{
                        background:
                          'conic-gradient(from 0deg, #101218, #272B3A, #101218, #E5A93C44, #101218)',
                      }}
                    />
                  )}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Vinyl Grooves & Spindle Center Cap */}
            <div className="pointer-events-none absolute inset-2 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute w-6 h-6 rounded-full bg-[#070709] border border-[#E5A93C] flex items-center justify-center shadow-md">
              <motion.div
                animate={{ scale: isPlaying ? [1, 1.35, 1] : 1 }}
                transition={{
                  duration: 60 / bpm,
                  repeat: isPlaying ? Infinity : 0,
                  ease: 'easeInOut',
                }}
                className="w-1.5 h-1.5 rounded-full bg-[#E5A93C]"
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
              stiffness: 240,
              damping: 20,
            }}
            style={{ transformOrigin: '85% 15%' }}
            className="pointer-events-none absolute -top-1 -right-1 w-10 h-16 z-20"
          >
            {/* Tonearm Pivot Base */}
            <div className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-zinc-700 border border-white/30" />
            {/* Tonearm Shaft */}
            <div className="absolute top-3 right-2.5 w-[2px] h-11 bg-gradient-to-b from-zinc-300 to-[#E5A93C] rounded-full origin-top -rotate-12" />
            {/* Cartridge Stylus Head */}
            <div className="absolute bottom-1.5 right-4 w-2 h-2.5 rounded-xs bg-[#E5A93C] shadow-[0_0_8px_rgba(229,169,60,0.8)]" />
          </motion.div>
        </div>

        {/* 24-Band Live Spectrum Visualizer using compositor-only scaleY */}
        <div className="flex-1 h-22 flex items-end justify-between gap-[3px] px-2.5 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.05] relative overflow-hidden">
          {bars.map((scaleVal, i) => (
            <motion.span
              key={i}
              animate={{
                scaleY: scaleVal,
                opacity: isPlaying ? 1 : 0.35,
              }}
              transition={{ duration: 0.14, ease: 'easeOut' }}
              style={{ transformOrigin: 'bottom' }}
              className={`flex-1 h-full rounded-full ${
                isPlaying
                  ? scaleVal > 0.72
                    ? 'bg-amber-300'
                    : 'bg-[#E5A93C]'
                  : 'bg-white/25'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Bottom Status Row with Animated State Transition */}
      <div className="flex items-center justify-between text-[11px] font-mono-tabular text-zinc-500 relative z-10">
        <span>ZERO-VIDEO PURE AUDIO</span>
        <AnimatePresence mode="wait">
          <motion.span
            key={isPlaying ? 'playing' : 'paused'}
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.16 }}
            className={isPlaying ? 'text-[#E5A93C] font-medium' : 'text-zinc-500'}
          >
            {isPlaying ? 'TONEARM LOCKED · PLAYING' : 'DECK PAUSED'}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
};
