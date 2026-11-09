import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Sliders, ChevronDown, Sparkles } from 'lucide-react';
import { SongTrack } from '../data/songs';
import { ChameleonTheme } from '../utils/colorExtractor';
import { triggerHaptic } from '../utils/audioSynth';

export interface TransitionAnalysis {
  bpmDelta: number;
  signedDelta: number;
  pitchPercent: string;
  overlapSeconds: number;
  techniqueName: string;
  shortTechnique: string;
  compatibilityLabel: string;
  eqRecipe: string;
  energyDirection: string;
  accentHex: string;
  accentRgb: string;
  curveType: 'long_blend' | 'tempo_glide' | 'filter_sweep' | 'slam_cut';
}

export function analyzeTrackTransition(
  outgoing: SongTrack,
  incoming: SongTrack
): TransitionAnalysis {
  const signedDelta = incoming.bpm - outgoing.bpm;
  const rawDelta = Math.abs(signedDelta);
  // Check if tracks are near 2:1 or 3:2 harmonic tempo relationship
  const halfDoubleDelta = Math.min(
    Math.abs(outgoing.bpm * 2 - incoming.bpm),
    Math.abs(incoming.bpm * 2 - outgoing.bpm)
  );
  const effectiveDelta = Math.min(rawDelta, halfDoubleDelta);

  const pitchPctVal = ((incoming.bpm - outgoing.bpm) / Math.max(1, outgoing.bpm)) * 100;
  const pitchPercent = `${pitchPctVal >= 0 ? '+' : ''}${pitchPctVal.toFixed(1)}%`;

  const energyDiff = incoming.energy - outgoing.energy;
  const energyDirection =
    energyDiff >= 2
      ? 'ENERGY SURGE ↑'
      : energyDiff <= -2
      ? 'BREATHER COOL ↓'
      : 'STEADY FLOOR →';

  if (effectiveDelta <= 3) {
    const overlap = effectiveDelta === 0 ? 7.0 : 6.0;
    return {
      bpmDelta: rawDelta,
      signedDelta,
      pitchPercent,
      overlapSeconds: overlap,
      techniqueName: '8-Bar Beatmatch Crossfade',
      shortTechnique: 'Beatmatch Blend',
      compatibilityLabel: '98% BPM LOCK',
      eqRecipe: `Lock kick phase at ${outgoing.hookEnd} · Swap sub-bass EQ 3.0s into overlap`,
      energyDirection,
      accentHex: '#34D399',
      accentRgb: '52, 211, 153',
      curveType: 'long_blend',
    };
  }

  if (effectiveDelta <= 8) {
    return {
      bpmDelta: rawDelta,
      signedDelta,
      pitchPercent,
      overlapSeconds: 4.2,
      techniqueName: '4-Bar Tempo Glide & Bass Swap',
      shortTechnique: 'Tempo Glide',
      compatibilityLabel: '91% SYNC GLIDE',
      eqRecipe: `Nudge tempo ${pitchPercent} over 4 bars · High-pass outgoing vocal tail at 280Hz`,
      energyDirection,
      accentHex: '#E5A93C',
      accentRgb: '229, 169, 60',
      curveType: 'tempo_glide',
    };
  }

  if (effectiveDelta <= 16) {
    return {
      bpmDelta: rawDelta,
      signedDelta,
      pitchPercent,
      overlapSeconds: 2.5,
      techniqueName: '2-Bar High-Pass Filter Sweep & Echo Tail',
      shortTechnique: 'HPF Echo Sweep',
      compatibilityLabel: '82% FILTER BRIDGE',
      eqRecipe: `Sweep resonant HPF + 1/4-note delay tail on ${outgoing.hookEnd} · Drop ${incoming.title} on beat 1`,
      energyDirection,
      accentHex: '#38BDF8',
      accentRgb: '56, 189, 248',
      curveType: 'filter_sweep',
    };
  }

  return {
    bpmDelta: rawDelta,
    signedDelta,
    pitchPercent,
    overlapSeconds: 0.8,
    techniqueName: 'Reverb Freeze & On-Beat Power Slam',
    shortTechnique: 'Power Slam Drop',
    compatibilityLabel: 'PIVOT DROP',
    eqRecipe: `Kill outgoing lows at ${outgoing.hookEnd} · Instant zero-gap chorus drop at ${incoming.hookStart}`,
    energyDirection,
    accentHex: '#F43F5E',
    accentRgb: '244, 63, 94',
    curveType: 'slam_cut',
  };
}

function subtractSecondsFromTimeStr(timeStr: string, secondsToSubtract: number): string {
  const parts = timeStr.split(':').map(Number);
  if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    return timeStr;
  }
  const total = Math.max(0, parts[0] * 60 + parts[1] - Math.round(secondsToSubtract));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function addSecondsToTimeStr(timeStr: string, secondsToAdd: number): string {
  const parts = timeStr.split(':').map(Number);
  if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    return timeStr;
  }
  const total = parts[0] * 60 + parts[1] + Math.round(secondsToAdd);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

interface TransitionPreviewConnectorProps {
  outgoingTrack: SongTrack;
  incomingTrack: SongTrack;
  outgoingIndex: number;
  isActiveTransition: boolean;
  isAuditioningThisTransition: boolean;
  chameleonTheme: ChameleonTheme;
  onAuditionTransition: (outgoingIndex: number, overlapSeconds: number) => void;
}

export const TransitionPreviewConnector: React.FC<TransitionPreviewConnectorProps> = ({
  outgoingTrack,
  incomingTrack,
  outgoingIndex,
  isActiveTransition,
  isAuditioningThisTransition,
  chameleonTheme,
  onAuditionTransition,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const analysis = analyzeTrackTransition(outgoingTrack, incomingTrack);

  // Visual overlap width percentage in the dual-deck timeline diagram
  const overlapWidthPct = Math.min(68, Math.max(16, Math.round((analysis.overlapSeconds / 8) * 68)));
  const outgoingStartPct = 50 - Math.round(overlapWidthPct / 2);
  const incomingEndPct = 50 + Math.round(overlapWidthPct / 2);

  const outgoingMixStart = subtractSecondsFromTimeStr(
    outgoingTrack.hookEnd,
    analysis.overlapSeconds
  );
  const incomingMixEnd = addSecondsToTimeStr(
    incomingTrack.hookStart,
    analysis.overlapSeconds
  );

  return (
    <div
      className="relative bg-[#08090D] border-t border-white/[0.04] px-3 sm:px-6 py-1.5 sm:py-2 transition-colors duration-300"
      style={
        isActiveTransition || isAuditioningThisTransition
          ? {
              background: `linear-gradient(90deg, rgba(${chameleonTheme.primaryRgb}, 0.08) 0%, rgba(${analysis.accentRgb}, 0.07) 50%, rgba(8, 9, 13, 0.95) 100%)`,
            }
          : undefined
      }
    >
      {/* Compact Row: Crossfade Curve SVG + Technique + Overlap Time + BPM Delta + Audition CTA */}
      <div className="flex items-center justify-between gap-2 sm:gap-4">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(8);
            setIsExpanded((v) => !v);
          }}
          className="flex items-center gap-2 sm:gap-3.5 min-w-0 flex-1 text-left group cursor-pointer py-0.5"
        >
          {/* Mini Dual-Slope Crossfade SVG */}
          <div
            className="w-10 sm:w-16 h-5 sm:h-6 rounded-md bg-[#0E1017] border border-white/[0.08] px-1 flex items-center justify-center shrink-0 overflow-hidden"
            title={`${analysis.techniqueName} (${analysis.overlapSeconds.toFixed(1)}s overlap)`}
          >
            <svg viewBox="0 0 64 24" className="w-full h-full overflow-visible">
              {/* Shaded overlap zone */}
              <rect
                x={32 - overlapWidthPct * 0.35}
                y="2"
                width={overlapWidthPct * 0.7}
                height="20"
                rx="2"
                fill={`rgba(${analysis.accentRgb}, 0.18)`}
              />
              {/* Outgoing track decay curve */}
              <path
                d={
                  analysis.curveType === 'slam_cut'
                    ? 'M 2 5 L 31 5 L 34 20 L 62 20'
                    : 'M 2 5 C 20 5, 26 5, 48 20 L 62 20'
                }
                fill="none"
                stroke="rgba(245, 243, 239, 0.55)"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              {/* Incoming track attack curve */}
              <path
                d={
                  analysis.curveType === 'slam_cut'
                    ? 'M 2 20 L 30 20 L 33 5 L 62 5'
                    : 'M 2 20 L 16 20 C 38 5, 44 5, 62 5'
                }
                fill="none"
                stroke={analysis.accentHex}
                strokeWidth="1.85"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Unboxed Studio Telemetry (Single-line on smartphones, Zero-Pill Discipline) */}
          <div className="min-w-0 flex-1 flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-mono-tabular truncate">
            <span
              className="font-semibold tracking-wide truncate"
              style={{ color: analysis.accentHex }}
            >
              <span className="sm:hidden">{analysis.shortTechnique}</span>
              <span className="hidden sm:inline">{analysis.techniqueName}</span>
            </span>

            <span className="text-zinc-600 shrink-0" aria-hidden="true">
              ·
            </span>

            <span className="text-[#F5F3EF] font-medium shrink-0">
              {analysis.overlapSeconds.toFixed(1)}s
              <span className="hidden sm:inline"> overlap</span>
            </span>

            <span className="text-zinc-600 shrink-0" aria-hidden="true">
              ·
            </span>

            <span className="text-zinc-400 shrink-0">
              <span className="hidden sm:inline">
                {outgoingTrack.bpm}→{incomingTrack.bpm} BPM{' '}
              </span>
              <span className="text-zinc-400 sm:text-zinc-500">
                {analysis.signedDelta === 0
                  ? 'Δ 0 BPM'
                  : `Δ ${analysis.signedDelta > 0 ? '+' : ''}${analysis.signedDelta} BPM`}
              </span>
            </span>

            <span className="hidden md:inline text-zinc-600 shrink-0" aria-hidden="true">
              ·
            </span>

            <span className="hidden md:inline text-zinc-400 shrink-0">
              {analysis.compatibilityLabel}
            </span>
          </div>

          <ChevronDown
            className={`w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-300 shrink-0 transition-transform duration-200 ${
              isExpanded ? 'rotate-180 text-[#E5A93C]' : ''
            }`}
          />
        </button>

        {/* 1-Tap Audition Transition Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            triggerHaptic(12);
            onAuditionTransition(outgoingIndex, analysis.overlapSeconds);
          }}
          className={`min-h-[30px] sm:min-h-[32px] px-2 sm:px-3 py-1 rounded-lg border text-[10px] sm:text-[11px] font-mono-tabular uppercase tracking-wider inline-flex items-center gap-1 shrink-0 transition-all cursor-pointer ${
            isAuditioningThisTransition
              ? 'border-[#E5A93C] bg-[#E5A93C] text-[#070709] font-bold shadow-[0_0_16px_rgba(229,169,60,0.4)]'
              : 'border-white/10 hover:border-[#E5A93C]/60 bg-white/[0.03] text-zinc-300 hover:text-[#E5A93C]'
          }`}
          title="Preview the final seconds of Track A's hook dropping into Track B"
        >
          <Play
            className={`w-3 h-3 ${
              isAuditioningThisTransition ? 'fill-[#070709]' : 'fill-current'
            }`}
          />
          <span>{isAuditioningThisTransition ? 'Mixing' : 'Mix'}</span>
        </button>
      </div>

      {/* Expandable Visual Dual-Deck Overlap Timeline & DJ Cue Recipe */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-2.5 pt-2.5 border-t border-white/[0.06] grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-center">
              {/* Visual Dual-Deck Overlap Bar */}
              <div className="lg:col-span-7 bg-[#0D0F16] border border-white/[0.07] rounded-xl p-3">
                <div className="flex items-center justify-between text-[10px] font-mono-tabular text-zinc-400 mb-2">
                  <span className="truncate max-w-[42%]">
                    OUT: <strong className="text-[#F5F3EF]">{outgoingTrack.title}</strong> ({outgoingMixStart}–{outgoingTrack.hookEnd})
                  </span>
                  <span
                    className="font-semibold shrink-0"
                    style={{ color: analysis.accentHex }}
                  >
                    {analysis.overlapSeconds.toFixed(1)}S MIX WINDOW
                  </span>
                  <span className="truncate max-w-[42%] text-right">
                    IN: <strong className="text-[#F5F3EF]">{incomingTrack.title}</strong> ({incomingTrack.hookStart}–{incomingMixEnd})
                  </span>
                </div>

                {/* Dual-Layer Crossfade Envelope Visualization */}
                <div className="relative h-11 rounded-lg bg-[#07080C] border border-white/[0.06] overflow-hidden px-2 py-1.5 flex flex-col justify-between">
                  {/* Center Overlap Highlight Zone */}
                  <div
                    className="pointer-events-none absolute inset-y-0 border-x transition-all duration-300"
                    style={{
                      left: `${outgoingStartPct}%`,
                      width: `${overlapWidthPct}%`,
                      backgroundColor: `rgba(${analysis.accentRgb}, 0.14)`,
                      borderColor: `rgba(${analysis.accentRgb}, 0.45)`,
                    }}
                  />

                  {/* Deck A (Outgoing Hook Tail) */}
                  <div className="relative z-10 flex items-center gap-2">
                    <span className="text-[9px] font-mono-tabular text-zinc-400 w-10 shrink-0">
                      DECK A
                    </span>
                    <div className="flex-1 h-3 rounded-sm bg-white/[0.04] overflow-hidden relative">
                      <div
                        className="h-full rounded-sm"
                        style={{
                          width: `${incomingEndPct}%`,
                          background: `linear-gradient(90deg, rgba(245,243,239,0.5) 0%, rgba(245,243,239,0.45) ${outgoingStartPct}%, rgba(${analysis.accentRgb}, 0.15) 100%)`,
                        }}
                      />
                    </div>
                    <span className="text-[9px] font-mono-tabular text-zinc-500 w-12 text-right shrink-0">
                      {outgoingTrack.bpm} BPM
                    </span>
                  </div>

                  {/* Deck B (Incoming Hook Pickup) */}
                  <div className="relative z-10 flex items-center gap-2">
                    <span
                      className="text-[9px] font-mono-tabular font-semibold w-10 shrink-0"
                      style={{ color: analysis.accentHex }}
                    >
                      DECK B
                    </span>
                    <div className="flex-1 h-3 rounded-sm bg-white/[0.04] overflow-hidden relative">
                      <div
                        className="h-full rounded-sm ml-auto"
                        style={{
                          width: `${100 - outgoingStartPct}%`,
                          background: `linear-gradient(90deg, rgba(${analysis.accentRgb}, 0.2) 0%, ${analysis.accentHex} ${overlapWidthPct}%, ${analysis.accentHex} 100%)`,
                        }}
                      />
                    </div>
                    <span
                      className="text-[9px] font-mono-tabular font-semibold w-12 text-right shrink-0"
                      style={{ color: analysis.accentHex }}
                    >
                      {incomingTrack.bpm} BPM
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: DJ Cue & EQ Recipe */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-2 text-xs">
                <div className="flex items-center justify-between text-[11px] font-mono-tabular text-zinc-400">
                  <span className="inline-flex items-center gap-1.5 text-[#F5F3EF] font-semibold">
                    <Sliders className="w-3.5 h-3.5 text-[#E5A93C]" />
                    <span>CUE &amp; EQ RECIPE</span>
                  </span>
                  <span>
                    PITCH DELTA: <strong className="text-[#F5F3EF]">{analysis.pitchPercent}</strong> ·{' '}
                    {analysis.energyDirection}
                  </span>
                </div>

                <p className="text-xs text-zinc-300 leading-relaxed font-mono-tabular bg-[#0D0F16] border border-white/[0.06] rounded-lg px-3 py-2">
                  {analysis.eqRecipe}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
