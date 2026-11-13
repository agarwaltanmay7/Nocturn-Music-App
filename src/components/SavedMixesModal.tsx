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
  currentPlaylist: SongTrack[];
  currentLanguages: LanguageId[];
  currentNightPhase: NightPhaseId;
  onSaveCurrentMix: (name: string) => void;
  onLoadSavedMix: (mix: SavedCustomMix) => void;
  onDeleteSavedMix: (mixId: string) => void;
  onShareMix: (mix?: SavedCustomMix) => void;
}

const QUICK_MIX_NAME_SUGGESTIONS = [
  'Car Road Trip Mix',
  'Friday House Party',
  'Only Bangers Set',
  'Late Night Drive',
];

export const SavedMixesModal: React.FC<SavedMixesModalProps> = ({
  isOpen,
  onClose,
  savedMixes,
  currentPlaylist,
  currentLanguages,
  onSaveCurrentMix,
  onLoadSavedMix,
  onDeleteSavedMix,
  onShareMix,
}) => {
  const [mixName, setMixName] = useState('');
  const [justSaved, setJustSaved] = useState(false);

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
            className="w-full sm:max-w-lg max-h-[88vh] bg-[#0E1016] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl p-5 sm:p-7 pb-safe flex flex-col shadow-[0_-20px_80px_rgba(0,0,0,0.85)]"
          >
            {/* Mobile Sheet Handle */}
            <div className="w-10 h-1.5 bg-white/15 rounded-full mx-auto mb-4 sm:hidden shrink-0" />

            <div className="flex items-start justify-between gap-4 shrink-0">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-widest text-[#E5A93C]">
                  <Bookmark className="w-3.5 h-3.5 fill-[#E5A93C]" />
                  <span>SAVED MIXES &amp; WHATSAPP SHARE</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#F5F3EF] mt-1">
                  Your Saved Mixes
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Save your favorite playlists on this phone or share them on WhatsApp with friends.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-10 h-10 rounded-full border border-white/10 hover:border-white/30 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0"
                aria-label="Close saved mixes"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Save Current Active Mix Card */}
            <form
              onSubmit={handleSave}
              className="mt-4 p-4 rounded-2xl bg-[#131620] border border-white/10 shrink-0"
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
                  className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-[#070709] border border-white/10 text-xs sm:text-sm text-[#F5F3EF] placeholder:text-zinc-500 focus:outline-none focus:border-[#E5A93C]"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl bg-[#E5A93C] text-[#070709] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-transform"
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

            {/* Saved Mixes List */}
            <div className="mt-4 flex-1 overflow-y-auto space-y-2.5 pr-1">
              {savedMixes.length === 0 ? (
                <div className="p-8 rounded-2xl border border-white/[0.06] bg-[#090A0E] text-center">
                  <Sparkles className="w-6 h-6 text-[#E5A93C] mx-auto mb-2 opacity-80" />
                  <p className="text-sm font-semibold text-[#F5F3EF]">No saved mixes yet</p>
                  <p className="text-xs text-zinc-400 mt-1">
                    Type a name above and tap <strong>Save Mix</strong> to keep your favorite party or road trip sets ready for 1-tap playback.
                  </p>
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
                        {mix.languages.map((l) => l.toUpperCase()).join(', ')} · Saved{' '}
                        {mix.createdAt}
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
                        className="h-9 px-3 rounded-xl bg-[#E5A93C] text-[#070709] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-transform"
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
                        className="w-9 h-9 rounded-xl border border-white/10 hover:border-[#E5A93C] bg-white/[0.03] flex items-center justify-center text-zinc-300 hover:text-[#E5A93C] cursor-pointer"
                        title="Share this mix on WhatsApp"
                        aria-label="Share this mix"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          hapticTap();
                          onDeleteSavedMix(mix.id);
                        }}
                        className="w-9 h-9 rounded-xl border border-white/10 hover:border-red-400/50 bg-white/[0.03] flex items-center justify-center text-zinc-400 hover:text-red-400 cursor-pointer"
                        title="Delete saved mix"
                        aria-label="Delete saved mix"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
