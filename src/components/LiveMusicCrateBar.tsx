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
  // Default collapsed on mobile screens (< 640px) so the tracklist stays immediately visible above the fold
  const [showTrendingRadar, setShowTrendingRadar] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : false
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
    <div className="mt-4 sm:mt-8 rounded-2xl border border-white/[0.08] bg-[#0B0D13] p-3.5 sm:p-6 transition-all duration-500">
      {/* Top Row: Live Apple Music Search Input + Auto-Sync Status */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-mono-tabular uppercase tracking-widest text-[#E5A93C]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>LIVE APPLE MUSIC CRATE · 100M+ SONGS</span>
            </div>
            <p className="hidden sm:block text-xs sm:text-sm text-zinc-400 mt-0.5">
              Search any song in the world to drop its 256kbps hook, or sync trending releases.
            </p>
          </div>
        </div>

        {/* Search Input Box (16px on mobile to prevent iOS Safari zoom) */}
        <div className="relative flex-1 max-w-xl">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any song or artist to add..."
            className="w-full min-h-[44px] bg-[#12151F] border border-white/[0.1] focus:border-[#E5A93C] rounded-xl pl-10 pr-10 py-2 text-base sm:text-sm text-[#F5F3EF] placeholder:text-zinc-500 focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="w-9 h-9 rounded-lg text-zinc-400 hover:text-white flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Quick Search Suggestions & Trending Controls Bar */}
      <div className="mt-2.5 sm:mt-3.5 pt-2.5 sm:pt-3.5 border-t border-white/[0.05] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-0.5">
          <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-zinc-500 shrink-0 mr-0.5">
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
              className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-mono-tabular transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                searchQuery.toLowerCase() === seed.toLowerCase()
                  ? 'bg-[#E5A93C] text-[#070709] font-semibold'
                  : 'bg-white/[0.04] text-zinc-400 hover:text-[#F5F3EF] hover:bg-white/[0.08]'
              }`}
            >
              {seed}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-between sm:justify-end sm:ml-auto">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              setShowTrendingRadar((v) => !v);
            }}
            className="min-h-[34px] px-3 py-1.5 rounded-lg border border-white/10 hover:border-white/25 text-[11px] font-mono-tabular uppercase tracking-wider text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            {showTrendingRadar ? 'Hide Fresh Radar' : `Fresh Drops (${trendingDrops.length})`}
          </button>

          <button
            type="button"
            disabled={isLoadingTrending}
            onClick={() => {
              triggerHaptic(12);
              syncTrendingReleases(true);
            }}
            className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#161925] border border-[#E5A93C]/40 hover:border-[#E5A93C] text-[11px] font-mono-tabular uppercase tracking-wider text-[#E5A93C] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingTrending ? 'animate-spin' : ''}`} />
            <span>Sync New Hits</span>
          </button>
        </div>
      </div>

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
            transition={{ duration: 0.22 }}
            className="mt-4 pt-4 border-t border-white/[0.07]"
          >
            <div className="flex items-center justify-between text-xs font-mono-tabular text-zinc-400 mb-3">
              <span>
                {isSearching
                  ? `SEARCHING APPLE MUSIC FOR "${searchQuery.toUpperCase()}"...`
                  : `APPLE MUSIC LIVE RESULTS (${searchResults.length} HOOK CUTS READY)`}
              </span>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-zinc-400 hover:text-white underline underline-offset-4 cursor-pointer"
              >
                Close Search
              </button>
            </div>

            {isSearching && searchResults.length === 0 ? (
              <div className="py-8 flex items-center justify-center gap-2.5 text-xs font-mono-tabular text-zinc-400">
                <Disc3 className="w-4 h-4 animate-spin text-[#E5A93C]" />
                <span>Querying Apple Music 256kbps AAC Hook Server...</span>
              </div>
            ) : searchResults.length === 0 ? (
              <div className="py-6 text-center text-xs text-zinc-500 font-mono-tabular">
                No streamable hook previews found for &ldquo;{searchQuery}&rdquo;. Try another song or artist name.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
                {searchResults.map((track) => {
                  const alreadyInSet = isTrackInSet(track);
                  return (
                    <div
                      key={track.id}
                      className="p-3 rounded-xl bg-[#10131C] border border-white/[0.07] hover:border-white/20 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {track.artworkUrl ? (
                          <img
                            src={track.artworkUrl}
                            alt={track.title}
                            className="w-12 h-12 rounded-lg object-cover shrink-0 border border-white/10"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                            <Disc3 className="w-5 h-5 text-[#E5A93C]" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="font-display text-sm sm:text-base font-bold text-[#F5F3EF] truncate">
                            {track.title}
                          </div>
                          <div className="text-xs text-zinc-400 truncate mt-0.5">
                            {track.artists}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] font-mono-tabular text-zinc-500 mt-1">
                            {track.releaseYear && (
                              <>
                                <span className="text-[#E5A93C]">{track.releaseYear}</span>
                                <span>·</span>
                              </>
                            )}
                            <span>{track.bpm} BPM</span>
                            <span>·</span>
                            <span>
                              {track.hookStart}–{track.hookEnd}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleQueueOrDrop(track, true)}
                          style={{ backgroundColor: chameleonTheme.primaryHex }}
                          className="min-h-[40px] px-3 py-2 rounded-xl text-[#070709] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                          title="Insert and play hook immediately"
                        >
                          <Play className="w-3.5 h-3.5 fill-[#070709]" />
                          <span>Drop</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleQueueOrDrop(track, false)}
                          className={`min-h-[40px] px-3 py-2 rounded-xl border text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 transition-all cursor-pointer ${
                            alreadyInSet
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                              : 'border-white/15 bg-white/[0.03] text-[#F5F3EF] hover:border-[#E5A93C] hover:text-[#E5A93C]'
                          }`}
                          title="Add to Tonight's Set queue"
                        >
                          {alreadyInSet ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">In Set</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Queue</span>
                            </>
                          )}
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
          MODE B: AUTO-SYNCED TRENDING & NEW RELEASES RADAR (When not searching)
      ===================================================================== */}
      {searchQuery.trim() === '' && showTrendingRadar && (
        <div className="mt-4 pt-4 border-t border-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-zinc-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>
                AUTO-SYNCED TRENDING RELEASES FOR{' '}
                <strong className="text-[#F5F3EF]">
                  {selectedLanguages.map((l) => l.toUpperCase()).join(' + ')}
                </strong>
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic(10);
                setAutoBlendEnabled((v) => !v);
              }}
              className="text-[11px] font-mono-tabular text-zinc-400 hover:text-[#E5A93C] transition-colors cursor-pointer"
            >
              Auto-Blend New Drops:{' '}
              <span className={autoBlendEnabled ? 'text-emerald-400 font-semibold' : 'text-zinc-500'}>
                {autoBlendEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {isLoadingTrending && trendingDrops.length === 0 ? (
            <div className="py-5 flex items-center justify-center gap-2 text-xs font-mono-tabular text-zinc-500">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#E5A93C]" />
              <span>Fetching latest chart-toppers from Apple Music...</span>
            </div>
          ) : (
            <div className="flex items-stretch gap-3 overflow-x-auto pb-2 no-scrollbar">
              {trendingDrops.map((track) => {
                const inSet = isTrackInSet(track);
                return (
                  <div
                    key={track.id}
                    className="w-[265px] sm:w-[290px] shrink-0 p-3 rounded-xl bg-[#10131C] border border-white/[0.07] hover:border-white/20 flex items-center justify-between gap-2.5 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {track.artworkUrl ? (
                        <img
                          src={track.artworkUrl}
                          alt={track.title}
                          className="w-11 h-11 rounded-lg object-cover shrink-0 border border-white/10"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                          <Disc3 className="w-4 h-4 text-[#E5A93C]" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-xs sm:text-sm font-bold text-[#F5F3EF] truncate">
                          {track.title}
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate">
                          {track.artists}
                        </div>
                        <div className="text-[10px] font-mono-tabular text-zinc-500 mt-0.5">
                          {track.releaseYear || 'NEW'} · {track.bpm} BPM
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleQueueOrDrop(track, true)}
                        className="w-9 h-9 rounded-lg bg-[#E5A93C] text-[#070709] flex items-center justify-center hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                        title="Play this hook immediately"
                        aria-label={`Play ${track.title}`}
                      >
                        <Play className="w-3.5 h-3.5 fill-[#070709]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQueueOrDrop(track, false)}
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                          inSet
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                            : 'border-white/15 bg-white/[0.03] text-zinc-300 hover:border-[#E5A93C] hover:text-[#E5A93C]'
                        }`}
                        title={inSet ? 'Already in Tonight’s Set' : 'Add to Tonight’s Set'}
                        aria-label={`Queue ${track.title}`}
                      >
                        {inSet ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
