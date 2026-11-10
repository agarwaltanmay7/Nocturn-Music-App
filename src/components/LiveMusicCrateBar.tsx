import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Sparkles,
  Plus,
  Play,
  Check,
  RefreshCw,
  X,
  Disc3,
  ChevronDown,
} from 'lucide-react';
import { LanguageId, NightPhaseId, SongTrack } from '../data/songs';
import {
  searchLiveAppleMusic,
  fetchTrendingDropsForRoom,
  saveTrackToHostCrate,
} from '../utils/liveMusicDiscovery';
import { triggerHaptic } from '../utils/audioSynth';
import { ChameleonTheme } from '../utils/colorExtractor';

interface LiveMusicCrateBarProps {
  selectedLanguages: LanguageId[];
  selectedGenres: string[];
  nightPhase: NightPhaseId;
  playlist: SongTrack[];
  chameleonTheme: ChameleonTheme;
  onAddTrackToSet: (track: SongTrack, playImmediately: boolean) => void;
  onBlendTrendingBatch: (tracks: SongTrack[]) => void;
}

const QUICK_SEARCH_SEEDS = [
  'Aayi Nai Stree 2',
  'Karan Aujla',
  'Diljit Dosanjh',
  'Millionaire Honey Singh',
  'Hanumankind Big Dawgs',
  'Anirudh Ravichander',
];

export const LiveMusicCrateBar: React.FC<LiveMusicCrateBarProps> = ({
  selectedLanguages,
  selectedGenres,
  nightPhase,
  playlist,
  chameleonTheme,
  onAddTrackToSet,
  onBlendTrendingBatch,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SongTrack[]>([]);
  const [trendingDrops, setTrendingDrops] = useState<SongTrack[]>([]);
  const [isLoadingTrending, setIsLoadingTrending] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [showTrendingRadar, setShowTrendingRadar] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : false
  );
  const [autoBlendEnabled, setAutoBlendEnabled] = useState(true);
  const [recentlyAddedIds, setRecentlyAddedIds] = useState<Set<string>>(new Set());

  const hasAutoBlendedRef = useRef<string>('');
  const playlistIds = new Set(
    playlist.map((t) => `${t.title.toLowerCase()}__${t.artists.toLowerCase()}`)
  );

  const primaryLang: LanguageId = selectedLanguages[0] || 'hindi';

  // 1. Auto-Fetch Trending & New Releases whenever room languages, genres, or phase change
  const syncTrendingReleases = async (shouldAutoBlend = false) => {
    setIsLoadingTrending(true);
    try {
      const drops = await fetchTrendingDropsForRoom(
        selectedLanguages,
        selectedGenres,
        nightPhase,
        playlist
      );
      setTrendingDrops(drops);
      if (shouldAutoBlend && drops.length > 0) {
        onBlendTrendingBatch(drops.slice(0, 4));
      }
    } finally {
      setIsLoadingTrending(false);
    }
  };

  useEffect(() => {
    const roomKey = `${selectedLanguages.join(',')}_${selectedGenres.join(',')}_${nightPhase}`;
    const shouldBlendNow = autoBlendEnabled && hasAutoBlendedRef.current !== roomKey;
    hasAutoBlendedRef.current = roomKey;
    syncTrendingReleases(shouldBlendNow);
  }, [selectedLanguages.join(','), selectedGenres.join(','), nightPhase]);

  // 2. Debounced Live On-Demand Apple Music Search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const found = await searchLiveAppleMusic(trimmed, primaryLang, 8);
        setSearchResults(found);
      } finally {
        setIsSearching(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [searchQuery, primaryLang]);

  const handleQueueOrDrop = (track: SongTrack, playImmediately: boolean) => {
    triggerHaptic(playImmediately ? 15 : 10);
    saveTrackToHostCrate(track);
    setRecentlyAddedIds((prev) => new Set(prev).add(track.id));
    onAddTrackToSet(track, playImmediately);
  };

  const isTrackInSet = (track: SongTrack) => {
    const key = `${track.title.toLowerCase()}__${track.artists.toLowerCase()}`;
    return playlistIds.has(key) || recentlyAddedIds.has(track.id);
  };

  return (
    <div className="mt-4 sm:mt-7 rounded-2xl border border-white/[0.08] bg-[#0B0D13] p-3 sm:p-5 transition-all duration-300">
      {/* Compact Single-Row Search Bar + Expand Button on Mobile */}
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setIsMobileDrawerOpen(true)}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Add any song from Apple Music..."
            className="w-full min-h-[42px] bg-[#12151F] border border-white/[0.09] focus:border-[#E5A93C] rounded-xl pl-10 pr-9 py-2 text-base sm:text-sm text-[#F5F3EF] placeholder:text-zinc-500 focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="w-8 h-8 rounded-lg text-zinc-400 hover:text-white flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={isLoadingTrending}
          onClick={() => {
            triggerHaptic(10);
            setShowTrendingRadar((v) => !v);
            setIsMobileDrawerOpen((v) => !v);
          }}
          className="min-h-[42px] px-3 sm:px-4 py-2 rounded-xl bg-[#141824] border border-white/10 hover:border-[#E5A93C]/50 text-xs font-mono-tabular uppercase tracking-wider text-[#E5A93C] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden xs:inline">Fresh Drops</span>
          <span className="xs:hidden">New</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isMobileDrawerOpen || showTrendingRadar ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>

      {/* Expandable Suggestions & Trending Controls (Hidden by default on phones to eliminate clutter) */}
      {(isMobileDrawerOpen || showTrendingRadar || searchQuery.trim() !== '') && (
        <div className="mt-3 pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-0.5">
            <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-zinc-500 shrink-0">
              Try:
            </span>
            {QUICK_SEARCH_SEEDS.map((seed) => (
              <button
                key={seed}
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  setSearchQuery(seed);
                }}
                className={`min-h-[28px] px-2.5 py-1 rounded-lg text-[11px] font-mono-tabular transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  searchQuery.toLowerCase() === seed.toLowerCase()
                    ? 'bg-[#E5A93C] text-[#070709] font-semibold'
                    : 'bg-white/[0.04] text-zinc-400 hover:text-[#F5F3EF]'
                }`}
              >
                {seed}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={isLoadingTrending}
            onClick={() => {
              triggerHaptic(12);
              syncTrendingReleases(true);
            }}
            className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#161925] border border-[#E5A93C]/40 text-[10px] font-mono-tabular uppercase tracking-wider text-[#E5A93C] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ml-auto"
          >
            <RefreshCw className={`w-3 h-3 ${isLoadingTrending ? 'animate-spin' : ''}`} />
            <span>Sync New Hits</span>
          </button>
        </div>
      )}

      {/* =====================================================================
          MODE A: LIVE ON-DEMAND SEARCH RESULTS (When user types in search bar)
      ===================================================================== */}
      <AnimatePresence mode="wait">
        {searchQuery.trim() !== '' && (
          <motion.div
            key="live-search-results"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="mt-3 pt-3 border-t border-white/[0.07]"
          >
            <div className="flex items-center justify-between text-[11px] font-mono-tabular text-zinc-400 mb-2.5">
              <span className="truncate">
                {isSearching
                  ? `SEARCHING "${searchQuery.toUpperCase()}"...`
                  : `APPLE MUSIC (${searchResults.length} MATCHES)`}
              </span>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-zinc-400 hover:text-white underline underline-offset-4 cursor-pointer shrink-0 ml-2"
              >
                Close
              </button>
            </div>

            {isSearching && searchResults.length === 0 ? (
              <div className="py-6 flex items-center justify-center gap-2 text-xs font-mono-tabular text-zinc-400">
                <Disc3 className="w-4 h-4 animate-spin text-[#E5A93C]" />
                <span>Searching Apple Music...</span>
              </div>
            ) : searchResults.length === 0 ? (
              <div className="py-5 text-center text-xs text-zinc-500 font-mono-tabular">
                No streamable previews found for &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {searchResults.map((track) => {
                  const alreadyInSet = isTrackInSet(track);
                  return (
                    <div
                      key={track.id}
                      className="p-2.5 rounded-xl bg-[#10131C] border border-white/[0.07] flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {track.artworkUrl ? (
                          <img
                            src={track.artworkUrl}
                            alt={track.title}
                            className="w-10 h-10 rounded-lg object-cover shrink-0 border border-white/10"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                            <Disc3 className="w-4 h-4 text-[#E5A93C]" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="font-display text-xs sm:text-sm font-bold text-[#F5F3EF] truncate">
                            {track.title}
                          </div>
                          <div className="text-[11px] text-zinc-400 truncate">
                            {track.artists} · {track.bpm} BPM
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleQueueOrDrop(track, true)}
                          style={{ backgroundColor: chameleonTheme.primaryHex }}
                          className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-[#070709] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-[#070709]" />
                          <span>Play</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleQueueOrDrop(track, false)}
                          className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer ${
                            alreadyInSet
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                              : 'border-white/15 bg-white/[0.03] text-[#F5F3EF]'
                          }`}
                        >
                          {alreadyInSet ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          MODE B: AUTO-SYNCED TRENDING & NEW RELEASES RADAR (When expanded)
      ===================================================================== */}
      {searchQuery.trim() === '' && showTrendingRadar && (
        <div className="mt-3 pt-3 border-t border-white/[0.06]">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-mono-tabular text-zinc-400 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              <span className="truncate">
                FRESH DROPS · {selectedLanguages.map((l) => l.toUpperCase()).join(' + ')}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic(10);
                setAutoBlendEnabled((v) => !v);
              }}
              className="text-[10px] sm:text-[11px] font-mono-tabular text-zinc-400 shrink-0 cursor-pointer"
            >
              Auto-Blend:{' '}
              <span className={autoBlendEnabled ? 'text-emerald-400 font-semibold' : 'text-zinc-500'}>
                {autoBlendEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1 no-scrollbar">
            {trendingDrops.map((track) => {
              const inSet = isTrackInSet(track);
              return (
                <div
                  key={track.id}
                  className="w-[240px] sm:w-[275px] shrink-0 p-2.5 rounded-xl bg-[#10131C] border border-white/[0.07] flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {track.artworkUrl ? (
                      <img
                        src={track.artworkUrl}
                        alt={track.title}
                        className="w-10 h-10 rounded-lg object-cover shrink-0 border border-white/10"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                        <Disc3 className="w-4 h-4 text-[#E5A93C]" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-xs font-bold text-[#F5F3EF] truncate">
                        {track.title}
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate">
                        {track.artists}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleQueueOrDrop(track, true)}
                      className="w-8 h-8 rounded-lg bg-[#E5A93C] text-[#070709] flex items-center justify-center cursor-pointer"
                      aria-label={`Play ${track.title}`}
                    >
                      <Play className="w-3 h-3 fill-[#070709]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQueueOrDrop(track, false)}
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                        inSet
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          : 'border-white/15 bg-white/[0.03] text-zinc-300'
                      }`}
                      aria-label={`Queue ${track.title}`}
                    >
                      {inSet ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
