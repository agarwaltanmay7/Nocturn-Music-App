import React, { useRef, useState } from 'react';
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  X,
  ListPlus,
  Trash2,
  Heart,
} from 'lucide-react';
import { SongTrack } from '../data/songs';
import { EnergyBars } from './EnergyBars';
import { ChameleonTheme } from '../utils/colorExtractor';
import { hapticAction, hapticRemove, hapticTap, hapticTick } from '../utils/haptics';

interface SwipeableTrackRowProps {
  track: SongTrack;
  idx: number;
  totalTracks: number;
  isCurrent: boolean;
  isPlaying: boolean;
  isLiked?: boolean;
  chameleonTheme: ChameleonTheme;
  onSelectTrack: (idx: number) => void;
  onPlayNext: (trackId: string, idx: number) => void;
  onRemoveTrack: (trackId: string, idx: number, e?: React.MouseEvent) => void;
  onToggleLike?: (track: SongTrack, e: React.MouseEvent) => void;
  onMoveTrack: (idx: number, direction: -1 | 1, e: React.MouseEvent) => void;
  onDragStart: (idx: number) => void;
  onDropAt: (idx: number) => void;
}

const SWIPE_ACTION_THRESHOLD = 68;
const MAX_SWIPE_DISTANCE = 112;

export const SwipeableTrackRow: React.FC<SwipeableTrackRowProps> = ({
  track,
  idx,
  totalTracks,
  isCurrent,
  isPlaying,
  isLiked = false,
  chameleonTheme,
  onSelectTrack,
  onPlayNext,
  onRemoveTrack,
  onToggleLike,
  onMoveTrack,
  onDragStart,
  onDropAt,
}) => {
  const [offsetX, setOffsetX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);

  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const directionLockedRef = useRef<'horizontal' | 'vertical' | null>(null);
  const thresholdTriggeredRef = useRef(false);
  const didSwipeRef = useRef(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    startXRef.current = touch.clientX;
    startYRef.current = touch.clientY;
    directionLockedRef.current = null;
    thresholdTriggeredRef.current = false;
    didSwipeRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startXRef.current === null || startYRef.current === null) return;
    const touch = e.touches[0];
    if (!touch) return;

    const dx = touch.clientX - startXRef.current;
    const dy = touch.clientY - startYRef.current;

    if (!directionLockedRef.current) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
        directionLockedRef.current = 'vertical';
        return;
      }
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        directionLockedRef.current = 'horizontal';
        setIsSwiping(true);
        didSwipeRef.current = true;
      } else {
        return;
      }
    }

    if (directionLockedRef.current !== 'horizontal') return;

    // Dampen swipe beyond threshold for tactile elastic feel
    const clamped = Math.max(
      -MAX_SWIPE_DISTANCE,
      Math.min(MAX_SWIPE_DISTANCE, dx * 0.82)
    );
    setOffsetX(clamped);

    const crossed = Math.abs(clamped) >= SWIPE_ACTION_THRESHOLD;
    if (crossed && !thresholdTriggeredRef.current) {
      thresholdTriggeredRef.current = true;
      hapticTick();
    } else if (!crossed && thresholdTriggeredRef.current) {
      thresholdTriggeredRef.current = false;
      hapticTick();
    }
  };

  const handleTouchEnd = () => {
    if (directionLockedRef.current === 'horizontal') {
      if (offsetX >= SWIPE_ACTION_THRESHOLD) {
        // Swipe Right -> Play Next in Queue
        hapticAction();
        setOffsetX(0);
        setIsSwiping(false);
        onPlayNext(track.id, idx);
      } else if (offsetX <= -SWIPE_ACTION_THRESHOLD) {
        // Swipe Left -> Remove Track with Undo Toast
        hapticRemove();
        setOffsetX(0);
        setIsSwiping(false);
        onRemoveTrack(track.id, idx);
      } else {
        setOffsetX(0);
        setIsSwiping(false);
      }
    } else {
      setOffsetX(0);
      setIsSwiping(false);
    }

    startXRef.current = null;
    startYRef.current = null;
    directionLockedRef.current = null;
    thresholdTriggeredRef.current = false;
  };

  const isPlayNextReady = offsetX >= SWIPE_ACTION_THRESHOLD;
  const isRemoveReady = offsetX <= -SWIPE_ACTION_THRESHOLD;

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={() => onDropAt(idx)}
      className="relative overflow-hidden select-none"
    >
      {/* Behind-the-Row Touch Gesture Action Backdrops (Visible during horizontal swipe on Smartphones) */}
      {offsetX !== 0 && (
        <div className="absolute inset-0 flex items-center justify-between pointer-events-none z-0">
          {/* Left Reveal (Swipe Right -> Play Next) */}
          <div
            className={`h-full flex items-center gap-2 px-4 transition-colors duration-150 ${
              offsetX > 0 ? 'opacity-100' : 'opacity-0'
            } ${
              isPlayNextReady
                ? 'bg-[#E5A93C] text-[#070709]'
                : 'bg-[#E5A93C]/25 text-[#E5A93C]'
            }`}
            style={{ width: `${Math.max(0, offsetX + 24)}px` }}
          >
            <ListPlus
              className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                isPlayNextReady ? 'scale-125' : 'scale-100'
              }`}
            />
            <span className="text-[10px] font-mono-tabular font-bold uppercase tracking-wider whitespace-nowrap">
              Play Next
            </span>
          </div>

          {/* Right Reveal (Swipe Left -> Remove from Set) */}
          <div
            className={`h-full ml-auto flex items-center justify-end gap-2 px-4 transition-colors duration-150 ${
              offsetX < 0 ? 'opacity-100' : 'opacity-0'
            } ${
              isRemoveReady
                ? 'bg-rose-500 text-white'
                : 'bg-rose-500/25 text-rose-300'
            }`}
            style={{ width: `${Math.max(0, Math.abs(offsetX) + 24)}px` }}
          >
            <span className="text-[10px] font-mono-tabular font-bold uppercase tracking-wider whitespace-nowrap">
              Remove
            </span>
            <Trash2
              className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                isRemoveReady ? 'scale-125' : 'scale-100'
              }`}
            />
          </div>
        </div>
      )}

      {/* Foreground Track Row */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onClick={() => {
          if (didSwipeRef.current) {
            didSwipeRef.current = false;
            return;
          }
          hapticTap();
          onSelectTrack(idx);
        }}
        style={{
          transform: offsetX !== 0 ? `translate3d(${offsetX}px, 0, 0)` : undefined,
          transition: isSwiping
            ? 'none'
            : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), background-color 300ms ease',
          background: isCurrent
            ? `linear-gradient(90deg, rgba(${chameleonTheme.primaryRgb}, 0.15) 0%, rgba(${chameleonTheme.secondaryRgb}, 0.05) 60%, rgba(11, 12, 16, 0.98) 100%)`
            : '#0B0C10',
        }}
        className={`relative z-10 group px-3 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-2 sm:gap-4 cursor-pointer ${
          isCurrent ? '' : 'hover:bg-[#11131A] active:bg-[#141720]'
        }`}
      >
        {/* Left: Drag Handle (Desktop only) + Index + Title & Metadata */}
        <div className="flex items-center gap-2.5 sm:gap-5 min-w-0 flex-1">
          <div
            draggable
            onDragStart={() => onDragStart(idx)}
            className="hidden sm:block text-zinc-600 group-hover:text-zinc-400 transition-colors shrink-0 cursor-grab active:cursor-grabbing"
            title="Drag to reorder"
          >
            <GripVertical className="w-4 h-4" />
          </div>

          <span
            className="font-mono-tabular text-xs sm:text-sm font-semibold w-5 sm:w-6 shrink-0 transition-colors duration-500"
            style={{ color: isCurrent ? chameleonTheme.primaryHex : '#71717a' }}
          >
            {String(idx + 1).padStart(2, '0')}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="font-display text-sm sm:text-xl font-bold tracking-tight truncate transition-colors duration-500"
                style={{ color: isCurrent ? chameleonTheme.primaryHex : '#F5F3EF' }}
              >
                {track.title}
              </span>
              {isCurrent && (
                <span
                  className="sm:hidden text-[11px] font-semibold shrink-0"
                  style={{ color: chameleonTheme.primaryHex }}
                >
                  · {isPlaying ? 'Playing' : 'Paused'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-zinc-400 truncate mt-0.5">
              <span className="truncate">{track.artists}</span>
              <span aria-hidden="true" className="hidden sm:inline text-zinc-600 shrink-0">
                ·
              </span>
              <span className="hidden sm:inline font-mono-tabular text-xs text-zinc-500 shrink-0">
                {track.bpm} BPM
              </span>
              {track.isLiveDrop && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline text-zinc-600 shrink-0">
                    ·
                  </span>
                  <span className="hidden sm:inline font-mono-tabular text-[11px] text-emerald-400 shrink-0">
                    {track.releaseYear ? `${track.releaseYear}` : 'NEW'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: VU Energy Bars + Hook Timestamp Window (Desktop) + Reorder + Heart [Like] + 44x44pt Skip [X] */}
        <div className="flex items-center gap-1 sm:gap-6 shrink-0">
          <div className="hidden sm:block">
            <EnergyBars
              energy={track.energy}
              isPlaying={isCurrent && isPlaying}
              activeColor={chameleonTheme.primaryHex}
              activeRgb={chameleonTheme.primaryRgb}
            />
          </div>

          <div className="hidden sm:block text-right w-24">
            <div className="font-mono-tabular text-sm font-medium text-[#F5F3EF]">
              {track.hookStart} – {track.hookEnd}
            </div>
            <div className="text-[11px] font-mono-tabular text-zinc-500">
              {track.hookEndSec - track.hookStartSec}s hook
            </div>
          </div>

          <div className="hidden sm:flex flex-col gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={(e) => onMoveTrack(idx, -1, e)}
              disabled={idx === 0}
              className="w-7 h-5 flex items-center justify-center rounded bg-white/[0.05] text-zinc-400 hover:text-white disabled:opacity-20 cursor-pointer"
              title="Move track up"
              aria-label="Move track up"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => onMoveTrack(idx, 1, e)}
              disabled={idx === totalTracks - 1}
              className="w-7 h-5 flex items-center justify-center rounded bg-white/[0.05] text-zinc-400 hover:text-white disabled:opacity-20 cursor-pointer"
              title="Move track down"
              aria-label="Move track down"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {onToggleLike && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                hapticTap();
                onToggleLike(track, e);
              }}
              aria-label={isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
              title={isLiked ? 'Saved in Liked Hooks' : 'Save to Liked Hooks'}
              className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                isLiked
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-400'
                  : 'border-white/10 hover:border-white/30 text-zinc-400 hover:text-rose-400'
              }`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-400 text-rose-400' : ''}`} />
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              hapticRemove();
              onRemoveTrack(track.id, idx, e);
            }}
            aria-label={`Remove ${track.title} from set`}
            title="Skip / remove track from tonight's set"
            className="w-11 h-11 rounded-xl border border-white/10 hover:border-white/30 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
