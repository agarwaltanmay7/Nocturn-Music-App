import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronDown,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Volume2,
  VolumeX,
  Headphones,
  Radio,
  Sparkles,
  Disc3,
  Zap,
  Airplay,
} from 'lucide-react';
import { SongTrack } from '../data/songs';
import { partySynth, PlaybackSource } from '../utils/audioSynth';
import { ChameleonTheme } from '../utils/colorExtractor';
import { AcousticDeckVisualizer } from './AcousticDeckVisualizer';
import { HookWaveformScrubber } from './HookWaveformScrubber';
import { hapticAction, hapticTap } from '../utils/haptics';

interface NowPlayingSheetProps {
  isOpen: boolean;
  onClose: () => void;
  currentTrack: SongTrack;
  nextTrack: SongTrack | null;
  currentTrackIndex: number;
  totalTracks: number;
  isPlaying: boolean;
  isMuted: boolean;
  hookElapsedSec: number;
  audioMode: PlaybackSource;
  resolvedSource: PlaybackSource;
  currentArtworkUrl: string | null;
  transitionCount: number;
  lastActionLabel: string;
  chameleonTheme: ChameleonTheme;
  onTogglePlayPause: () => void;
  onSkipNext: () => void;
  onSkipPrev: () => void;
  onShuffle: () => void;
  onToggleMute: () => void;
  onToggleAudioMode: () => void;
  onSeek: (targetSec: number) => void;
  onAuditionNextMix: () => void;
  onEmergencyPeakDrop: () => void;
}

export const NowPlayingSheet: React.FC<NowPlayingSheetProps> = ({
  isOpen,
  onClose,
  currentTrack,
  nextTrack,
  currentTrackIndex,
  totalTracks,
  isPlaying,
  isMuted,
  hookElapsedSec,
  audioMode,
  resolvedSource,
  currentArtworkUrl,
  transitionCount,
  lastActionLabel,
  chameleonTheme,
  onTogglePlayPause,
  onSkipNext,
  onSkipPrev,
  onShuffle,
  onToggleMute,
  onToggleAudioMode,
  onSeek,
  onAuditionNextMix,
  onEmergencyPeakDrop,
}) => {
  const [dragDownY, setDragDownY] = useState(0);
  const [showAirPlayTip, setShowAirPlayTip] = useState(false);
  const startYRef = useRef<number | null>(null);

  const handleHeaderTouchStart = (e: React.TouchEvent) => {
    startYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleHeaderTouchMove = (e: React.TouchEvent) => {
    if (startYRef.current === null) return;
    const dy = (e.touches[0]?.clientY ?? startYRef.current) - startYRef.current;
    if (dy > 0) {
      setDragDownY(Math.min(220, dy * 0.85));
    }
  };

  const handleHeaderTouchEnd = () => {
    if (dragDownY > 75) {
      hapticTap();
      setDragDownY(0);
      onClose();
    } else {
      setDragDownY(0);
    }
    startYRef.current = null;
  };

  const handleAirPlayTap = () => {
    hapticTap();
    const openedNativePicker = partySynth.triggerAirPlayPicker();
    if (!openedNativePicker) {
      setShowAirPlayTip((v) => !v);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Dimmed Backdrop */}
          <motion.div
            key="np-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={() => {
              hapticTap();
              onClose();
            }}
            className="sm:hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-md"
          />

          {/* Full-Screen Expandable Now Playing Bottom Sheet (Respects iPhone Dynamic Island Safe Area) */}
          <motion.div
            key="np-sheet"
            initial={{ y: '100%' }}
            animate={{ y: dragDownY }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            className="sm:hidden fixed inset-x-0 bottom-0 top-safe-sheet z-50 rounded-t-[28px] ios-material border-t border-white/15 flex flex-col justify-between overflow-y-auto no-scrollbar pb-safe shadow-[0_-24px_80px_rgba(0,0,0,0.92)]"
            style={{
              borderColor: `rgba(${chameleonTheme.primaryRgb}, 0.45)`,
            }}
          >
            {/* Multi-Layer Chameleon Ambient Wash */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-96 transition-all duration-1000"
              style={{
                opacity: isPlaying ? 0.42 : 0.22,
                background: `radial-gradient(80% 70% at 50% 12%, rgba(${chameleonTheme.primaryRgb}, 0.38) 0%, rgba(${chameleonTheme.secondaryRgb}, 0.16) 55%, rgba(9, 10, 15, 0) 100%)`,
              }}
            />

            {/* Top Pull-Down Handle & Header Bar (All buttons >= 44x44pt per Apple HIG) */}
            <div
              onTouchStart={handleHeaderTouchStart}
              onTouchMove={handleHeaderTouchMove}
              onTouchEnd={handleHeaderTouchEnd}
              className="relative z-10 px-4 pt-2.5 pb-2 select-none"
            >
              <div className="w-10 h-1.5 rounded-full bg-white/25 mx-auto mb-2.5" />

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onClose();
                  }}
                  aria-label="Minimize Now Playing sheet"
                  className="w-11 h-11 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-zinc-200 active:scale-95 transition-transform cursor-pointer shrink-0"
                >
                  <ChevronDown className="w-5 h-5" />
                </button>

                <div className="text-center min-w-0 flex-1 px-2">
                  <div
                    className="flex items-center justify-center gap-1.5 text-[11px] font-semibold truncate"
                    style={{ color: chameleonTheme.primaryHex }}
                  >
                    <Disc3 className={`w-3.5 h-3.5 shrink-0 ${isPlaying ? 'animate-spin' : ''}`} />
                    <span className="truncate">
                      {isPlaying ? 'Playing Chorus Hook' : 'Paused'}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">
                    Song {currentTrackIndex + 1} of {totalTracks} · {lastActionLabel}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleAirPlayTap}
                    aria-label="AirPlay & Bluetooth Audio Output"
                    className={`w-11 h-11 rounded-2xl border flex items-center justify-center active:scale-95 transition-transform cursor-pointer ${
                      showAirPlayTip
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-white/[0.06] border-white/10 text-zinc-200'
                    }`}
                    title="AirPlay & Car Bluetooth Output"
                  >
                    <Airplay className="w-4 h-4 text-[#E5A93C]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      onToggleAudioMode();
                    }}
                    className="h-11 px-3 rounded-2xl bg-white/[0.06] border border-white/10 text-[11px] font-mono-tabular uppercase tracking-wider text-zinc-200 flex items-center gap-1.5 active:scale-95 transition-transform cursor-pointer shrink-0"
                  >
                    {audioMode === 'stream' ? (
                      <>
                        <Headphones className="w-3.5 h-3.5 text-[#E5A93C]" />
                        <span>AAC</span>
                      </>
                    ) : (
                      <>
                        <Radio className="w-3.5 h-3.5 text-[#E5A93C]" />
                        <span>Synth</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Collapsible iPhone AirPlay / Bluetooth & Silent-Switch Tip Banner */}
              <AnimatePresence>
                {showAirPlayTip && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2.5 p-3 rounded-2xl bg-[#121520]/95 border border-[#E5A93C]/35 text-xs text-zinc-300 leading-relaxed">
                      <div className="font-semibold text-[#E5A93C]">
                        iPhone AirPlay, Car Bluetooth &amp; Silent Switch Tip
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-300">
                        • To switch between <strong>iPhone Speaker, AirPods, CarPlay, or Bluetooth</strong>, swipe down <strong>Control Center</strong> and tap the <strong>AirPlay</strong> icon.
                        <br />• AAC songs play even when your iPhone Ringer switch is on Silent. If using <strong>Offline Synth</strong> mode, flip the physical Silent switch ON.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Centerpiece Motorized Vinyl Deck & 24-Band Spectrum Visualizer */}
            <div className="relative z-10 px-4 my-auto py-1 flex flex-col justify-center">
              <AcousticDeckVisualizer
                trackId={currentTrack.id}
                title={currentTrack.title}
                artists={currentTrack.artists}
                bpm={currentTrack.bpm}
                energy={currentTrack.energy}
                hookStart={currentTrack.hookStart}
                hookEnd={currentTrack.hookEnd}
                isPlaying={isPlaying}
                activeSource={resolvedSource}
                artworkUrl={currentArtworkUrl}
                transitionTrigger={transitionCount}
                chameleonTheme={chameleonTheme}
              />

              {/* Song Title, Artist & Hook Telemetry */}
              <div className="mt-4 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-2xl font-extrabold text-[#F5F3EF] tracking-tight truncate">
                    {currentTrack.title}
                  </h2>
                  <p className="text-sm text-zinc-400 truncate mt-0.5">
                    {currentTrack.artists}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-zinc-400 mt-1">
                    <span className="uppercase text-zinc-200">{currentTrack.language}</span>
                    <span>·</span>
                    <span style={{ color: chameleonTheme.primaryHex }}>
                      Energy {currentTrack.energy}/10
                    </span>
                    <span>·</span>
                    <span>AirPlay &amp; Lock Screen Ready</span>
                  </div>
                </div>
              </div>

              {/* 60-Bar Interactive Waveform Scrubber */}
              <HookWaveformScrubber
                trackId={currentTrack.id}
                bpm={currentTrack.bpm}
                energy={currentTrack.energy}
                hookStart={currentTrack.hookStart}
                hookEnd={currentTrack.hookEnd}
                hookStartSec={currentTrack.hookStartSec}
                hookEndSec={currentTrack.hookEndSec}
                elapsedSec={hookElapsedSec}
                isPlaying={isPlaying}
                chameleonTheme={chameleonTheme}
                onSeek={onSeek}
              />
            </div>

            {/* Bottom Thumb-Zone Transport Deck + Up Next Transition Audition */}
            <div className="relative z-10 px-4 pt-2 pb-5">
              {/* Main 5-Button Ergonomic Transport Row (All >= 44x44pt) */}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onToggleMute();
                  }}
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                  className="w-11 h-11 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-zinc-300 active:scale-90 transition-transform cursor-pointer"
                >
                  {isMuted ? (
                    <VolumeX className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#E5A93C]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onSkipPrev();
                  }}
                  aria-label="Previous Hook"
                  className="w-12 h-12 rounded-2xl bg-white/[0.07] border border-white/10 flex items-center justify-center text-[#F5F3EF] active:scale-90 transition-transform cursor-pointer"
                >
                  <SkipBack className="w-5 h-5" />
                </button>

                <motion.button
                  whileTap={{ scale: 0.92 }}
                  type="button"
                  onClick={() => {
                    hapticAction();
                    onTogglePlayPause();
                  }}
                  style={{
                    backgroundColor: chameleonTheme.primaryHex,
                    boxShadow: isPlaying
                      ? `0 0 32px rgba(${chameleonTheme.primaryRgb}, 0.5)`
                      : 'none',
                  }}
                  aria-label={isPlaying ? 'Pause Hook' : 'Play Hook'}
                  className="w-16 h-16 rounded-full text-[#070709] flex items-center justify-center cursor-pointer transition-all duration-300"
                >
                  {isPlaying ? (
                    <Pause className="w-7 h-7 fill-[#070709]" />
                  ) : (
                    <Play className="w-7 h-7 fill-[#070709] ml-0.5" />
                  )}
                </motion.button>

                <button
                  type="button"
                  onClick={() => {
                    hapticAction();
                    onSkipNext();
                  }}
                  aria-label="Next Hook"
                  className="w-12 h-12 rounded-2xl bg-white/[0.07] border border-white/10 flex items-center justify-center text-[#F5F3EF] active:scale-90 transition-transform cursor-pointer"
                >
                  <SkipForward className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    hapticAction();
                    onShuffle();
                  }}
                  aria-label="Shuffle Queue"
                  className="w-11 h-11 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-zinc-300 active:scale-90 transition-transform cursor-pointer"
                >
                  <Shuffle className="w-4 h-4" />
                </button>
              </div>

              {/* Up Next, 1-Tap Transition Mix Audition & Emergency Banger Rescue Bar (44pt buttons) */}
              <div className="mt-4 p-3 rounded-2xl bg-[#11131B]/90 border border-white/[0.1] flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  {nextTrack ? (
                    <>
                      <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-zinc-400 truncate">
                        UP NEXT IN QUEUE
                      </div>
                      <div className="text-xs font-display font-bold text-[#F5F3EF] truncate mt-0.5">
                        {nextTrack.title}{' '}
                        <span className="font-sans font-normal text-zinc-400">
                          · {nextTrack.artists}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="text-xs font-display font-bold text-[#F5F3EF]">
                      Emergency Crowd Rescue
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {nextTrack && (
                    <button
                      type="button"
                      onClick={() => {
                        hapticAction();
                        onAuditionNextMix();
                      }}
                      className="min-h-[44px] px-3 py-2 rounded-xl bg-white/[0.06] border border-white/15 text-zinc-200 text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 active:scale-95 transition-transform cursor-pointer shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#E5A93C]" />
                      <span>Mix</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      hapticAction();
                      onEmergencyPeakDrop();
                    }}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#E5A93C] text-[#070709] text-[11px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1 shadow-[0_0_20px_rgba(229,169,60,0.4)] active:scale-95 transition-transform cursor-pointer shrink-0"
                    title="Immediately drop a 9–10/10 energy crowd-pleaser in your selected languages"
                  >
                    <Zap className="w-3.5 h-3.5 fill-[#070709]" />
                    <span>Banger</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
