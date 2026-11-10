import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import { ChameleonTheme, DEFAULT_CHAMELEON_THEME } from '../utils/colorExtractor';
import { hapticAction, hapticTap, hapticTick } from '../utils/haptics';

interface HookWaveformScrubberProps {
  trackId: string;
  bpm: number;
  energy: number;
  hookStart: string;
  hookEnd: string;
  hookStartSec: number;
  hookEndSec: number;
  elapsedSec: number;
  isPlaying: boolean;
  chameleonTheme?: ChameleonTheme;
  onSeek: (newElapsedSec: number) => void;
}

const TOTAL_BARS = 60;
const INTRO_BARS = 10;
const OUTRO_BARS = 10;
const HOOK_BARS = TOTAL_BARS - INTRO_BARS - OUTRO_BARS; // 40 active hook bars

function formatTimestamp(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export const HookWaveformScrubber: React.FC<HookWaveformScrubberProps> = ({
  trackId,
  bpm,
  energy,
  hookStart,
  hookEnd,
  hookStartSec,
  hookEndSec,
  elapsedSec,
  isPlaying,
  chameleonTheme = DEFAULT_CHAMELEON_THEME,
  onSeek,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);

  const hookDuration = Math.max(15, hookEndSec - hookStartSec);
  const progressRatio = Math.min(1, Math.max(0, elapsedSec / hookDuration));

  // Generate a deterministic, musical 60-bar waveform profile per track
  const waveformHeights = useMemo(() => {
    let seed = 0;
    for (let i = 0; i < trackId.length; i++) {
      seed = (seed * 31 + trackId.charCodeAt(i)) % 10007;
    }

    return Array.from({ length: TOTAL_BARS }, (_, idx) => {
      const pseudo = Math.sin(seed + idx * 1.37) * 0.5 + 0.5;
      const harmonic = Math.cos(idx * 0.55 + bpm * 0.05) * 0.5 + 0.5;

      if (idx < INTRO_BARS) {
        const ramp = (idx + 1) / INTRO_BARS;
        return 0.2 + ramp * 0.28 * pseudo;
      }

      if (idx >= TOTAL_BARS - OUTRO_BARS) {
        const tailIdx = idx - (TOTAL_BARS - OUTRO_BARS);
        const fade = 1 - tailIdx / OUTRO_BARS;
        return 0.18 + fade * 0.26 * harmonic;
      }

      const hookIdx = idx - INTRO_BARS;
      const isDropPeak = hookIdx < 5 || hookIdx % 8 === 0;
      const energyBoost = 0.42 + (energy / 10) * 0.42;
      const raw = energyBoost * (0.55 + pseudo * 0.3 + harmonic * 0.25) + (isDropPeak ? 0.12 : 0);
      return Math.min(0.98, Math.max(0.28, raw));
    });
  }, [trackId, bpm, energy]);

  const clientXToHookRatio = (clientX: number): number => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0;
    const rawRatio = (clientX - rect.left) / rect.width;
    const hookStartNorm = INTRO_BARS / TOTAL_BARS;
    const hookEndNorm = (TOTAL_BARS - OUTRO_BARS) / TOTAL_BARS;
    const mapped = (rawRatio - hookStartNorm) / (hookEndNorm - hookStartNorm);
    return Math.min(1, Math.max(0, mapped));
  };

  const commitSeekFromClientX = (clientX: number) => {
    const ratio = clientXToHookRatio(clientX);
    const targetSec = Math.round(ratio * hookDuration);
    onSeek(targetSec);
  };

  const activeDisplayRatio = isDragging && hoverRatio !== null ? hoverRatio : progressRatio;
  const activeHookBarFloat = activeDisplayRatio * HOOK_BARS;
  const hoveredSec =
    hoverRatio !== null ? Math.round(hoverRatio * hookDuration) : elapsedSec;

  return (
    <div
      className="mt-4 sm:mt-5 select-none"
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      {/* Top Telemetry & Replay Drop Button */}
      <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-mono-tabular text-zinc-400 mb-2">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 truncate">
          <span
            className="font-semibold transition-colors duration-500 truncate"
            style={{ color: chameleonTheme.primaryHex }}
          >
            HOOK {hookStart}–{hookEnd}
          </span>
          <span className="text-zinc-600">·</span>
          <span className="text-zinc-300 shrink-0">
            {formatTimestamp(hookStartSec + elapsedSec)}{' '}
            <span className="text-zinc-500 hidden xs:inline">
              (+{elapsedSec}s/{hookDuration}s)
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hoverRatio !== null && (
            <span
              className="text-[10px] sm:text-[11px] font-semibold px-1.5 py-0.5 rounded bg-white/[0.06] transition-colors"
              style={{ color: chameleonTheme.primaryHex }}
            >
              {formatTimestamp(hookStartSec + hoveredSec)}
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              hapticAction();
              onSeek(0);
            }}
            className="min-h-[32px] inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-mono-tabular uppercase tracking-wider text-zinc-300 hover:text-white px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] transition-all active:scale-95 cursor-pointer"
            title="Re-trigger the chorus drop from the start of the hook"
          >
            <RotateCcw
              className="w-3 h-3 transition-colors duration-500 shrink-0"
              style={{ color: chameleonTheme.primaryHex }}
            />
            <span>Replay Drop</span>
          </button>
        </div>
      </div>

      {/* Interactive 60-Bar Studio Waveform Scrubber (Smartphone & Desktop Responsive) */}
      <div
        ref={containerRef}
        role="slider"
        aria-label="Interactive Hook Waveform Scrubber"
        aria-valuemin={0}
        aria-valuemax={hookDuration}
        aria-valuenow={elapsedSec}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            hapticTick();
            onSeek(Math.min(hookDuration - 1, elapsedSec + 3));
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            hapticTick();
            onSeek(Math.max(0, elapsedSec - 3));
          }
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          hapticTap();
          setIsDragging(true);
          const r = clientXToHookRatio(e.clientX);
          setHoverRatio(r);
          commitSeekFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          const r = clientXToHookRatio(e.clientX);
          setHoverRatio(r);
          if (isDragging) {
            hapticTick();
            commitSeekFromClientX(e.clientX);
          }
        }}
        onPointerUp={(e) => {
          if (isDragging) {
            hapticTap();
            commitSeekFromClientX(e.clientX);
            setIsDragging(false);
          }
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }}
        onPointerLeave={() => {
          if (!isDragging) {
            setHoverRatio(null);
          }
        }}
        className="relative h-12 sm:h-14 w-full rounded-xl bg-[#070709] border border-white/[0.08] px-1.5 sm:px-2.5 py-2 flex items-center justify-between gap-[1px] sm:gap-[2.5px] cursor-ew-resize overflow-hidden group touch-none"
      >
        {/* Highlighted Hook Window Bracket Backdrop (Middle 40 Bars) */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 transition-all duration-700"
          style={{
            left: `${(INTRO_BARS / TOTAL_BARS) * 100}%`,
            width: `${(HOOK_BARS / TOTAL_BARS) * 100}%`,
            background: `linear-gradient(180deg, rgba(${chameleonTheme.primaryRgb}, 0.12) 0%, rgba(${chameleonTheme.primaryRgb}, 0.03) 100%)`,
            borderLeft: `1px dashed rgba(${chameleonTheme.primaryRgb}, 0.45)`,
            borderRight: `1px dashed rgba(${chameleonTheme.primaryRgb}, 0.45)`,
          }}
        />

        {/* Top Micro-Labels for Intro / Peak Hook / Outro */}
        <div className="pointer-events-none absolute inset-x-2 top-1 flex items-center justify-between text-[8px] sm:text-[9px] font-mono-tabular uppercase tracking-wider z-20">
          <span className="text-zinc-600 hidden sm:inline">INTRO SKIPPED</span>
          <span
            className="mx-auto font-semibold transition-colors duration-500 truncate"
            style={{ color: `rgba(${chameleonTheme.primaryRgb}, 0.9)` }}
          >
            PEAK CHORUS HOOK · TAP OR DRAG
          </span>
          <span className="text-zinc-600 hidden sm:inline">OUTRO CUT</span>
        </div>

        {/* 60 Acoustic Waveform Bars */}
        {waveformHeights.map((heightNorm, idx) => {
          const isIntro = idx < INTRO_BARS;
          const isOutro = idx >= TOTAL_BARS - OUTRO_BARS;
          const isHookRegion = !isIntro && !isOutro;
          const hookBarIndex = idx - INTRO_BARS;

          const isPlayed = isHookRegion && hookBarIndex <= activeHookBarFloat;
          const isPlayheadBar =
            isHookRegion && Math.abs(hookBarIndex - activeHookBarFloat) < 0.75;
          const isHovered =
            hoverRatio !== null &&
            isHookRegion &&
            hookBarIndex <= hoverRatio * HOOK_BARS;

          let barColor = 'rgba(255, 255, 255, 0.22)';
          let barShadow = 'none';

          if (isIntro || isOutro) {
            barColor = 'rgba(255, 255, 255, 0.08)';
          } else if (isPlayheadBar) {
            barColor = '#F5F3EF';
            barShadow = `0 0 10px ${chameleonTheme.primaryHex}`;
          } else if (isPlayed) {
            barColor =
              heightNorm > 0.78
                ? chameleonTheme.secondaryHex
                : chameleonTheme.primaryHex;
            if (isPlaying && heightNorm > 0.75) {
              barShadow = `0 0 8px rgba(${chameleonTheme.primaryRgb}, 0.5)`;
            }
          } else if (isHovered) {
            barColor = `rgba(${chameleonTheme.primaryRgb}, 0.55)`;
          } else {
            barColor = 'rgba(255, 255, 255, 0.2)';
          }

          return (
            <motion.span
              key={idx}
              animate={{
                scaleY:
                  isPlaying && isPlayheadBar
                    ? Math.min(1, heightNorm + 0.15)
                    : heightNorm,
              }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              style={{
                backgroundColor: barColor,
                boxShadow: barShadow,
                transformOrigin: 'center',
              }}
              className="flex-1 min-w-0 h-6 sm:h-8 mt-2 rounded-full transition-colors duration-200"
            />
          );
        })}

        {/* Live Glowing Playhead Cursor Line */}
        <AnimatePresence>
          <motion.div
            key="playhead-line"
            className="pointer-events-none absolute top-1.5 bottom-1.5 w-[2px] rounded-full z-20"
            style={{
              left: `calc(${
                ((INTRO_BARS + activeDisplayRatio * HOOK_BARS) / TOTAL_BARS) * 100
              }% - 1px)`,
              backgroundColor: '#F5F3EF',
              boxShadow: `0 0 12px 2px ${chameleonTheme.primaryHex}`,
            }}
          />
        </AnimatePresence>
      </div>
    </div>
  );
};
