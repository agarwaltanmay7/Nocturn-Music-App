import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Search, ArrowUpRight, Sparkles, Plus, Play, Check, Disc3 } from 'lucide-react';
import { LANGUAGES, SONG_CATALOG, LanguageId, SongTrack } from '../data/songs';
import { EnergyBars } from './EnergyBars';
import {
  searchLiveAppleMusic,
  loadHostCrateTracks,
  saveTrackToHostCrate,
} from '../utils/liveMusicDiscovery';
import { triggerHaptic } from '../utils/audioSynth';

interface SongListsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLanguageAndStart: (lang: LanguageId) => void;
  onAddTrackToSet?: (track: SongTrack, playImmediately: boolean) => void;
}

export const SongListsModal: React.FC<SongListsModalProps> = ({
  isOpen,
  onClose,
  onSelectLanguageAndStart,
  onAddTrackToSet,
}) => {
  const [activeLang, setActiveLang] = useState<LanguageId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [liveResults, setLiveResults] = useState<SongTrack[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [hostCrate, setHostCrate] = useState<SongTrack[]>([]);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (isOpen) {
      setHostCrate(loadHostCrateTracks());
    }
  }, [isOpen]);

  // Live Apple Music Search inside the Master Vault when user types
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setLiveResults([]);
      setIsSearchingLive(false);
      return;
    }

    setIsSearchingLive(true);
    const timer = window.setTimeout(async () => {
      try {
        const preferredLang: LanguageId = activeLang === 'all' ? 'hindi' : activeLang;
        const found = await searchLiveAppleMusic(trimmed, preferredLang, 8);
        setLiveResults(found);
      } finally {
        setIsSearchingLive(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [searchQuery, activeLang]);

  const combinedLocalCatalog = [...hostCrate, ...SONG_CATALOG];
  const seenLocalIds = new Set<string>();
  const dedupedCatalog = combinedLocalCatalog.filter((song) => {
    const key = `${song.title.toLowerCase()}__${song.artists.toLowerCase()}`;
    if (seenLocalIds.has(key)) return false;
    seenLocalIds.add(key);
    return true;
  });

  const filteredSongs = dedupedCatalog.filter((song) => {
    const matchesLang = activeLang === 'all' || song.language === activeLang;
    const matchesQuery =
      !searchQuery.trim() ||
      song.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      song.artists.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesLang && matchesQuery;
  });

  const handleAddFromVault = (song: SongTrack, playNow: boolean) => {
    triggerHaptic(12);
    const updatedCrate = saveTrackToHostCrate(song);
    setHostCrate(updatedCrate);
    setAddedIds((prev) => new Set(prev).add(song.id));
    onAddTrackToSet?.(song, playNow);
    if (playNow) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-8"
        >
          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 330, damping: 29, mass: 0.8 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl bg-[#0D0E12] border-t sm:border border-white/[0.09] rounded-t-3xl sm:rounded-2xl overflow-hidden flex flex-col max-h-[88vh] sm:max-h-[85vh] pb-safe shadow-[0_30px_90px_rgba(0,0,0,0.85)]"
          >
            <div className="w-10 h-1.5 bg-white/15 rounded-full mx-auto mt-3 sm:hidden" />
            {/* Header */}
            <div className="flex items-center justify-between px-5 sm:px-8 py-4 sm:py-6 border-b border-white/[0.07]">
              <div>
                <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#E5A93C]">
                  NOCTURN ARCHIVE + LIVE APPLE MUSIC 100M+ SEARCH
                </p>
                <h2 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-[#F5F3EF] mt-1">
                  Curated Master Vault &amp; Live Discovery
                </h2>
              </div>
              <button
                onClick={onClose}
                className="w-11 h-11 rounded-full border border-white/10 hover:border-[#E5A93C] flex items-center justify-center text-zinc-400 hover:text-[#E5A93C] transition-colors cursor-pointer shrink-0"
                aria-label="Close vault"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Interactive Filter Controls */}
            <div className="px-5 sm:px-8 py-4 border-b border-white/[0.06] bg-[#0A0B0E] flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
                <button
                  onClick={() => setActiveLang('all')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeLang === 'all'
                      ? 'bg-[#E5A93C] text-[#070709] font-semibold'
                      : 'bg-white/[0.04] text-zinc-400 hover:text-white'
                  }`}
                >
                  All ({1396 + hostCrate.length})
                </button>
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.id}
                    onClick={() => setActiveLang(lang.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeLang === lang.id
                        ? 'bg-[#E5A93C] text-[#070709] font-semibold'
                        : 'bg-white/[0.04] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {lang.label} · {lang.readyCount}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search vault or live Apple Music..."
                  className="w-full sm:w-64 bg-[#12141B] border border-white/[0.08] rounded-lg pl-9 pr-3 py-2 text-sm text-[#F5F3EF] placeholder:text-zinc-500 focus:outline-none focus:border-[#E5A93C] transition-colors"
                />
              </div>
            </div>

            {/* Track list (Local Vault + Live Apple Music Results) */}
            <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05] px-5 sm:px-8">
              {/* Live Apple Music Discovery Section when user types */}
              {searchQuery.trim() !== '' && (
                <div className="py-4">
                  <div className="flex items-center justify-between text-xs font-mono-tabular text-[#E5A93C] mb-3">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      {isSearchingLive
                        ? `SEARCHING APPLE MUSIC LIVE CATALOG FOR "${searchQuery.toUpperCase()}"...`
                        : `LIVE APPLE MUSIC RESULTS (${liveResults.length})`}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {liveResults.map((track) => {
                      const isAdded = addedIds.has(track.id);
                      return (
                        <div
                          key={track.id}
                          className="p-3 rounded-xl bg-[#12151F] border border-white/[0.07] flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {track.artworkUrl ? (
                              <img
                                src={track.artworkUrl}
                                alt={track.title}
                                className="w-11 h-11 rounded-lg object-cover shrink-0 border border-white/10"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                                <Disc3 className="w-4 h-4 text-[#E5A93C]" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-display text-sm sm:text-base font-bold text-[#F5F3EF] truncate">
                                {track.title}
                              </div>
                              <div className="text-xs text-zinc-400 truncate">
                                {track.artists} · {track.bpm} BPM · {track.hookStart}–{track.hookEnd}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleAddFromVault(track, true)}
                              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#E5A93C] text-[#070709] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1 hover:brightness-110 cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-[#070709]" />
                              <span>Drop</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAddFromVault(track, false)}
                              className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer ${
                                isAdded
                                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                  : 'border-white/15 text-zinc-300 hover:border-[#E5A93C] hover:text-[#E5A93C]'
                              }`}
                            >
                              {isAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                              <span className="hidden sm:inline">{isAdded ? 'Added' : 'Queue'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Curated Master Vault + Saved Host Crate Tracks */}
              {filteredSongs.map((song, index) => {
                const isAdded = addedIds.has(song.id);
                return (
                  <div
                    key={song.id}
                    className="py-3.5 flex items-center justify-between gap-3 sm:gap-4 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                      <span className="font-mono-tabular text-xs text-zinc-500 w-6 shrink-0">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-sm sm:text-lg font-bold text-[#F5F3EF] truncate">
                          {song.title}
                        </div>
                        <div className="text-xs sm:text-sm text-zinc-400 truncate mt-0.5">
                          {song.artists} · <span className="text-zinc-500">{song.bpm} BPM</span>
                          {song.isLiveDrop && (
                            <span className="text-[#E5A93C] font-mono-tabular text-[11px] ml-1.5">
                              · LIVE DROP
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-6 shrink-0">
                      <div className="hidden sm:block">
                        <EnergyBars energy={song.energy} />
                      </div>
                      <span className="hidden md:block font-mono-tabular text-xs sm:text-sm text-[#E5A93C] w-24 text-right">
                        {song.hookStart} – {song.hookEnd}
                      </span>
                      {onAddTrackToSet && (
                        <button
                          type="button"
                          onClick={() => handleAddFromVault(song, false)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            isAdded
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                              : 'border-white/15 text-zinc-300 hover:border-[#E5A93C] hover:text-[#E5A93C]'
                          }`}
                        >
                          {isAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                          <span>{isAdded ? 'In Set' : 'Queue'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="px-5 sm:px-8 py-4 border-t border-white/[0.07] bg-[#090A0D] flex items-center justify-between gap-3">
              <span className="text-xs text-zinc-500 truncate">
                {filteredSongs.length} vault cuts + live Apple Music streaming
              </span>
              <button
                onClick={() => {
                  if (activeLang !== 'all') {
                    onSelectLanguageAndStart(activeLang);
                  }
                  onClose();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#E5A93C] text-[#070709] text-xs font-semibold tracking-wider uppercase hover:brightness-110 active:scale-[0.98] transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Curate With Selection</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
