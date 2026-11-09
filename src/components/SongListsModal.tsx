import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Search, ArrowUpRight } from 'lucide-react';
import { LANGUAGES, SONG_CATALOG, LanguageId } from '../data/songs';
import { EnergyBars } from './EnergyBars';

interface SongListsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLanguageAndStart: (lang: LanguageId) => void;
}

export const SongListsModal: React.FC<SongListsModalProps> = ({
  isOpen,
  onClose,
  onSelectLanguageAndStart,
}) => {
  const [activeLang, setActiveLang] = useState<LanguageId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSongs = SONG_CATALOG.filter((song) => {
    const matchesLang = activeLang === 'all' || song.language === activeLang;
    const matchesQuery =
      !searchQuery.trim() ||
      song.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      song.artists.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesLang && matchesQuery;
  });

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
                  NOCTURN ARCHIVE · 1,396 HOOK-TIMED MASTERS
                </p>
                <h2 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-[#F5F3EF] mt-1">
                  Curated Master Vault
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
            <div className="px-6 sm:px-8 py-4 border-b border-white/[0.06] bg-[#0A0B0E] flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  onClick={() => setActiveLang('all')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeLang === 'all'
                      ? 'bg-[#E5A93C] text-[#070709] font-semibold'
                      : 'bg-white/[0.04] text-zinc-400 hover:text-white'
                  }`}
                >
                  All Languages (1,396)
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
                  placeholder="Search track or artist..."
                  className="w-full sm:w-56 bg-[#12141B] border border-white/[0.08] rounded-lg pl-9 pr-3 py-1.5 text-sm text-[#F5F3EF] placeholder:text-zinc-500 focus:outline-none focus:border-[#E5A93C] transition-colors"
                />
              </div>
            </div>

            {/* Track list */}
            <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05] px-6 sm:px-8">
              {filteredSongs.map((song, index) => (
                <div
                  key={song.id}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="font-mono-tabular text-xs text-zinc-500 w-6">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-base sm:text-lg font-bold text-[#F5F3EF] truncate">
                        {song.title}
                      </div>
                      <div className="text-xs sm:text-sm text-zinc-400 truncate mt-0.5">
                        {song.artists} · <span className="text-zinc-500">{song.bpm} BPM</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 shrink-0">
                    <EnergyBars energy={song.energy} />
                    <span className="font-mono-tabular text-xs sm:text-sm text-[#E5A93C] w-24 text-right">
                      {song.hookStart} – {song.hookEnd}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="px-6 sm:px-8 py-4 border-t border-white/[0.07] bg-[#090A0D] flex items-center justify-between">
              <span className="text-xs text-zinc-500">
                Showing {filteredSongs.length} featured cuts · Zero-intro hook curation
              </span>
              <button
                onClick={() => {
                  if (activeLang !== 'all') {
                    onSelectLanguageAndStart(activeLang);
                  }
                  onClose();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#E5A93C] text-[#070709] text-xs font-semibold tracking-wider uppercase hover:brightness-110 active:scale-[0.98] transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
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
