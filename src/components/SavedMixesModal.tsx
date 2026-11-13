import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Bookmark,
  Play,
  Trash2,
  Share2,
  Plus,
  Car,
  Sparkles,
  Check,
  Heart,
  QrCode,
  Award,
  Ban,
} from 'lucide-react';
import { LanguageId, NightPhaseId, SongTrack } from '../data/songs';
import { hapticAction, hapticTap } from '../utils/haptics';

export interface SavedCustomMix {
  id: string;
  name: string;
  createdAt: string;
  languages: LanguageId[];
  nightPhase: NightPhaseId;
  tracks: SongTrack[];
}

interface SavedMixesModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedMixes: SavedCustomMix[];
  likedTracks: SongTrack[];
  blockedCount: number;
  hooksPlayedCount: number;
  currentPlaylist: SongTrack[];
  currentLanguages: LanguageId[];
  currentNightPhase: NightPhaseId;
  onSaveCurrentMix: (name: string) => void;
  onLoadSavedMix: (mix: SavedCustomMix) => void;
  onPlayLikedTracks: () => void;
  onClearBlockedTracks: () => void;
  onDeleteSavedMix: (mixId: string) => void;
  onShareMix: (mix?: SavedCustomMix) => void;
}

const QUICK_MIX_NAME_SUGGESTIONS = [
  'Car Road Trip Mix',
  'Friday House Party',
  'Romantic & Sufi Night',
  'Only Bangers Set',
];

export const SavedMixesModal: React.FC<SavedMixesModalProps> = ({
  isOpen,
  onClose,
  savedMixes,
  likedTracks,
  blockedCount,
  hooksPlayedCount,
  currentPlaylist,
  currentLanguages,
  onSaveCurrentMix,
  onLoadSavedMix,
  onPlayLikedTracks,
  onClearBlockedTracks,
  onDeleteSavedMix,
  onShareMix,
}) => {
  const [mixName, setMixName] = useState('');
  const [justSaved, setJustSaved] = useState(false);
  const [showQrPass, setShowQrPass] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed =
      mixName.trim() ||
      `${currentLanguages.map((l) => l.toUpperCase()).join(' + ')} Mix (${currentPlaylist.length} Songs)`;
    hapticAction();
    onSaveCurrentMix(trimmed);
    setMixName('');
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2200);
  };

  const hostTier =
    hooksPlayedCount >= 50
      ? 'Resident Club Curator'
      : hooksPlayedCount >= 15
      ? 'VIP Room Host'
      : 'Rising Party Host';

  const shareUrlForQr =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?mix=1&langs=${encodeURIComponent(
          currentLanguages.join(',')
        )}`
      : 'https://nocturn.app';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[90vh] ios-material border-t sm:border border-white/15 rounded-t-[28px] sm:rounded-2xl p-5 sm:p-7 pb-safe flex flex-col shadow-[0_-20px_80px_rgba(0,0,0,0.9)]"
          >
            {/* Mobile Sheet Handle */}
            <div className="w-10 h-1.5 bg-white/20 rounded-full mx-auto mb-4 sm:hidden shrink-0" />

            <div className="flex items-start justify-between gap-4 shrink-0">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-widest text-[#E5A93C]">
                  <Bookmark className="w-3.5 h-3.5 fill-[#E5A93C]" />
                  <span>SAVED MIXES · LIKED HOOKS · QR PASS</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#F5F3EF] mt-1">
                  Your NOCTURN Crate
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-11 h-11 rounded-full border border-white/10 hover:border-white/30 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0"
                aria-label="Close saved mixes"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto space-y-3.5 pr-1 no-scrollbar">
              {/* 1. Personal Host Stats & Club Card */}
              <div className="p-3.5 rounded-2xl bg-[#11131C] border border-white/10 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-[#E5A93C]">
                    <Award className="w-3.5 h-3.5" />
                    <span>{hostTier}</span>
                  </div>
                  <div className="text-xs text-zinc-300 mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span>
                      <strong className="text-[#F5F3EF]">{hooksPlayedCount}</strong> hooks played
                    </span>
                    <span>·</span>
                    <span>
                      <strong className="text-[#F5F3EF]">{likedTracks.length}</strong> liked
                    </span>
                    <span>·</span>
                    <span>
                      <strong className="text-[#F5F3EF]">{savedMixes.length}</strong> mixes
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setShowQrPass((v) => !v);
                  }}
                  className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    showQrPass
                      ? 'border-[#E5A93C] bg-[#E5A93C] text-[#070709]'
                      : 'border-white/15 bg-white/[0.04] text-[#F5F3EF]'
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  <span>Guest QR</span>
                </button>
              </div>

              {/* 2. Collapsible Guest Song Request / Party Share QR Code Pass */}
              <AnimatePresence>
                {showQrPass && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="p-4 rounded-2xl bg-[#141724] border border-[#E5A93C]/40 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
                      <div className="w-28 h-28 rounded-xl bg-white p-2 shrink-0 flex items-center justify-center">
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                            shareUrlForQr
                          )}`}
                          alt="Scan to join NOCTURN party mix"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#E5A93C] font-semibold">
                          CROWD REQUEST &amp; CO-HOST PASS
                        </div>
                        <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                          Friends in the car or at the party can scan this QR code on their phone to open this exact mix and request songs.
                        </p>
                        <button
                          type="button"
                          onClick={() => onShareMix()}
                          className="mt-2.5 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#E5A93C] text-[#070709] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Send Link on WhatsApp</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* 3. Liked Hooks Collection (1-Tap Play) & Blocked Songs Memory */}
              <div className="p-3.5 rounded-2xl bg-[#131520] border border-rose-500/25 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-sm font-display font-bold text-[#F5F3EF]">
                    <Heart className="w-4 h-4 fill-rose-400 text-rose-400 shrink-0" />
                    <span>Your Liked Hooks ({likedTracks.length})</span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {likedTracks.length > 0
                      ? 'Play all the chorus hooks you hearted across sessions.'
                      : 'Tap the Heart icon on any song or player to save your favorites here.'}
                  </p>
                </div>

                {likedTracks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      hapticAction();
                      onPlayLikedTracks();
                      onClose();
                    }}
                    className="min-h-[44px] px-4 rounded-xl bg-rose-500 text-white text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-transform"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Play Liked</span>
                  </button>
                )}
              </div>

              {blockedCount > 0 && (
                <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Ban className="w-3.5 h-3.5 text-amber-400" />
                    <span>{blockedCount} songs hidden from future mixes</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      onClearBlockedTracks();
                    }}
                    className="text-[#E5A93C] hover:underline font-medium cursor-pointer"
                  >
                    Reset Hidden
                  </button>
                </div>
              )}

              {/* 4. Save Current Active Mix Card */}
              <form
                onSubmit={handleSave}
                className="p-4 rounded-2xl bg-[#131620] border border-white/10"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-[#F5F3EF] mb-2">
                  <span>Save Active Playlist ({currentPlaylist.length} Songs)</span>
                  <button
                    type="button"
                    onClick={() => {
                      hapticAction();
                      onShareMix();
                    }}
                    className="text-[#E5A93C] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share Active Mix</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={mixName}
                    onChange={(e) => setMixName(e.target.value)}
                    placeholder="Name this mix (e.g. Goan Road Trip)..."
                    className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-[#070709] border border-white/10 text-xs sm:text-sm text-[#F5F3EF] placeholder:text-zinc-500 focus:outline-none focus:border-[#E5A93C]"
                  />
                  <button
                    type="submit"
                    className="h-11 px-4 rounded-xl bg-[#E5A93C] text-[#070709] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-transform"
                  >
                    {justSaved ? (
                      <>
                        <Check className="w-4 h-4 stroke-[2.5]" />
                        <span>Saved</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                        <span>Save Mix</span>
                      </>
                    )}
                  </button>
                </div>

                {/* 1-Tap Quick Name Chips */}
                <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {QUICK_MIX_NAME_SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => {
                        hapticTap();
                        setMixName(suggestion);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-[11px] text-zinc-300 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </form>

              {/* 5. Saved Mixes List */}
              <div className="space-y-2.5">
                {savedMixes.length === 0 ? (
                  <div className="p-6 rounded-2xl border border-white/[0.06] bg-[#090A0E] text-center">
                    <Sparkles className="w-6 h-6 text-[#E5A93C] mx-auto mb-2 opacity-80" />
                    <p className="text-sm font-semibold text-[#F5F3EF]">No saved mixes yet</p>
                  </div>
                ) : (
                  savedMixes.map((mix) => (
                    <div
                      key={mix.id}
                      className="p-3.5 rounded-2xl border border-white/[0.08] bg-[#0A0B10] hover:border-white/20 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {mix.nightPhase === 'road_trip' && (
                            <Car className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
                          )}
                          <h3 className="font-display text-sm sm:text-base font-bold text-[#F5F3EF] truncate">
                            {mix.name}
                          </h3>
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                          {mix.tracks.length} songs ·{' '}
                          {mix.languages.map((l) => l.toUpperCase()).join(', ')} · {mix.createdAt}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            hapticAction();
                            onLoadSavedMix(mix);
                            onClose();
                          }}
                          className="h-11 px-3.5 rounded-xl bg-[#E5A93C] text-[#070709] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-transform"
                        >
                          <Play className="w-3.5 h-3.5 fill-[#070709]" />
                          <span>Play</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            hapticTap();
                            onShareMix(mix);
                          }}
                          className="w-11 h-11 rounded-xl border border-white/10 hover:border-[#E5A93C] bg-white/[0.03] flex items-center justify-center text-zinc-300 hover:text-[#E5A93C] cursor-pointer"
                          title="Share this mix on WhatsApp"
                          aria-label="Share this mix"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            hapticTap();
                            onDeleteSavedMix(mix.id);
                          }}
                          className="w-11 h-11 rounded-xl border border-white/10 hover:border-red-400/50 bg-white/[0.03] flex items-center justify-center text-zinc-400 hover:text-red-400 cursor-pointer"
                          title="Delete saved mix"
                          aria-label="Delete saved mix"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
