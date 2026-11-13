/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Shuffle,
  SkipForward,
  SkipBack,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  GripVertical,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  ArrowLeft,
  Radio,
  Headphones,
  Sliders,
  Disc3,
  Check,
  Mail,
  ArrowUpRight,
  ChevronUp,
  Zap,
  Car,
  Bookmark,
  Share2,
  Sun,
  Airplay,
  Search,
  Heart,
  RefreshCw,
  Clock,
  Ban,
} from 'lucide-react';
import {
  LANGUAGES,
  NIGHT_PHASES,
  CROWD_SIZES,
  LanguageId,
  NightPhaseId,
  CrowdSizeId,
  SongTrack,
  generatePartySet,
  SONG_CATALOG,
} from './data/songs';
import { EnergyBars } from './components/EnergyBars';
import { SongListsModal } from './components/SongListsModal';
import { SignInModal } from './components/SignInModal';
import {
  MobileInstallModal,
  PWAInstallButton,
  OfflineIndicator,
} from './components/MobileInstallModal';
import { SavedMixesModal, SavedCustomMix } from './components/SavedMixesModal';
import { AcousticDeckVisualizer } from './components/AcousticDeckVisualizer';
import { HookWaveformScrubber } from './components/HookWaveformScrubber';
import { LiveMusicCrateBar } from './components/LiveMusicCrateBar';
import { TransitionPreviewConnector } from './components/TransitionPreviewConnector';
import { SwipeableTrackRow } from './components/SwipeableTrackRow';
import { NowPlayingSheet } from './components/NowPlayingSheet';
import { partySynth, PlaybackSource, prefetchTrackAudio, triggerHaptic } from './utils/audioSynth';
import { hapticAction, hapticTap } from './utils/haptics';
import {
  ChameleonTheme,
  DEFAULT_CHAMELEON_THEME,
  extractChameleonTheme,
  getSignatureThemeForTrack,
} from './utils/colorExtractor';

type WizardStep = 1 | 2 | 3 | 4 | 'playlist';

const LANGUAGE_SUBTITLES: Record<LanguageId, string> = {
  hindi: 'Bollywood club anthems, car road trip singalongs, retro hooks & sufi',
  punjabi: 'Highway gedi road trip bass, bhangra drops & desi hip-hop',
  english: 'Sunset highway road trip anthems, mainfloor house & throwback pop',
  tamil_telugu: 'High-tempo kuthu percussion & mass dancefloor hooks',
  garba_gujarati: 'Festival dhol peaks, raas garba & modern folk fusion',
};

const NIGHT_PHASE_META: Record<NightPhaseId, { bpmRange: string; cueStyle: string }> = {
  warming_up: { bpmRange: '100–118 BPM', cueStyle: 'Smooth 50s vocal & groove build' },
  peak: { bpmRange: '118–136 BPM', cueStyle: 'Instant chorus drop, zero dead air' },
  road_trip: {
    bpmRange: '96–130 BPM',
    cueStyle: 'Highway cruise, gedi bass & singalong hooks',
  },
  winding_down: { bpmRange: '90–110 BPM', cueStyle: 'Extended melodic & acoustic hooks' },
  only_bangers: { bpmRange: '122–148 BPM', cueStyle: 'Strict peak-energy hook cuts only' },
};

const ACTIVE_SESSION_STORAGE_KEY = 'nocturn_active_session_v1';
const SAVED_MIXES_STORAGE_KEY = 'nocturn_saved_mixes_v1';
const LIKED_TRACKS_STORAGE_KEY = 'nocturn_liked_tracks_v1';
const BLOCKED_IDS_STORAGE_KEY = 'nocturn_blocked_ids_v1';
const HOOKS_PLAYED_STORAGE_KEY = 'nocturn_hooks_played_v1';
const PLAYED_HISTORY_STORAGE_KEY = 'nocturn_played_history_v1';

type HookLengthMode = 'quick' | 'standard' | 'extended';

interface SmartTimeSuggestion {
  badge: string;
  title: string;
  subtitle: string;
  languages: LanguageId[];
  genres: string[];
  phase: NightPhaseId;
  crowd: CrowdSizeId;
}

function getSmartTimeSuggestion(): SmartTimeSuggestion {
  const now = new Date();
  const day = now.getDay(); // 0 Sun .. 6 Sat
  const hour = now.getHours();
  const isWeekend = day === 0 || day === 5 || day === 6;

  if (hour >= 21 || hour < 3) {
    return {
      badge: isWeekend ? 'WEEKEND PEAK HOURS · RIGHT NOW' : 'LATE NIGHT SESSION · RIGHT NOW',
      title: isWeekend ? ' Peak House Party & Dance Anthems' : 'Late Night Sufi, Romantic & Groove',
      subtitle: isWeekend
        ? 'High-energy Hindi & Punjabi dancefloor chorus hooks calibrated for 10–20 guests'
        : 'Smooth late-night romantic, sufi & melodic hooks for a relaxed crowd',
      languages: ['hindi', 'punjabi'],
      genres: isWeekend
        ? ['hindi_dance', 'punjabi_bhangra', 'punjabi_hiphop']
        : ['hindi_romantic', 'hindi_sufi'],
      phase: isWeekend ? 'peak' : 'winding_down',
      crowd: isWeekend ? '10-20' : '4-6',
    };
  }

  if (hour >= 17 && hour < 21) {
    return {
      badge: 'EVENING GOLDEN HOUR · RIGHT NOW',
      title: 'Sunset Pre-Game & Warming Up Mix',
      subtitle: 'Feel-good romantic, retro & upbeat warm-up hooks as guests arrive',
      languages: ['hindi', 'punjabi', 'english'],
      genres: ['hindi_romantic', 'hindi_retro', 'punjabi_hiphop'],
      phase: 'warming_up',
      crowd: '10-20',
    };
  }

  return {
    badge: 'DAYTIME & HIGHWAY CRUISE · RIGHT NOW',
    title: 'Car Road Trip & Sing-Along Anthems',
    subtitle: 'Highway gedi bass, Bollywood road trip hooks & throwback pop',
    languages: ['hindi', 'punjabi', 'english'],
    genres: ['hindi_roadtrip', 'punjabi_roadtrip', 'english_roadtrip'],
    phase: 'road_trip',
    crowd: '4-6',
  };
}

interface PersistedSession {
  selectedLanguages: LanguageId[];
  selectedGenres: string[];
  nightPhase: NightPhaseId;
  crowdSize: CrowdSizeId;
  playlist: SongTrack[];
  currentTrackIndex: number;
  updatedAt: number;
}

function loadPersistedSession(): PersistedSession | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedSession;
    if (
      parsed &&
      Array.isArray(parsed.playlist) &&
      parsed.playlist.length > 0 &&
      Array.isArray(parsed.selectedLanguages)
    ) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function loadInitialSavedMixes(): SavedCustomMix[] {
  try {
    const raw = localStorage.getItem(SAVED_MIXES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedCustomMix[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  // Pre-seed 2 ready-to-play mixes on first launch
  const roadTripTracks = generatePartySet(
    ['hindi', 'punjabi', 'english'],
    ['hindi_roadtrip', 'punjabi_roadtrip', 'english_roadtrip'],
    'road_trip',
    '10-20'
  ).tracks;
  const partyTracks = generatePartySet(
    ['hindi', 'punjabi'],
    [],
    'only_bangers',
    '10-20'
  ).tracks;
  return [
    {
      id: 'preset-road-trip',
      name: 'Car Road Trip (Hindi · Punjabi · English)',
      createdAt: 'Preset',
      languages: ['hindi', 'punjabi', 'english'],
      nightPhase: 'road_trip',
      tracks: roadTripTracks,
    },
    {
      id: 'preset-house-party',
      name: 'House Party Non-Stop Bangers',
      createdAt: 'Preset',
      languages: ['hindi', 'punjabi'],
      nightPhase: 'only_bangers',
      tracks: partyTracks,
    },
  ];
}

export default function App() {
  const initialSession = useMemo(() => loadPersistedSession(), []);

  // Wizard state
  const [step, setStep] = useState<WizardStep>(1);
  const [selectedLanguages, setSelectedLanguages] = useState<LanguageId[]>(
    () => initialSession?.selectedLanguages || ['hindi', 'punjabi']
  );
  const [selectedGenres, setSelectedGenres] = useState<string[]>(
    () => initialSession?.selectedGenres || []
  );
  const [nightPhase, setNightPhase] = useState<NightPhaseId>(
    () => initialSession?.nightPhase || 'peak'
  );
  const [crowdSize, setCrowdSize] = useState<CrowdSizeId>(
    () => initialSession?.crowdSize || '10-20'
  );
  const [hasSavedSession, setHasSavedSession] = useState<boolean>(() => Boolean(initialSession));

  // Playlist & Player state
  const [playlist, setPlaylist] = useState<SongTrack[]>(() => {
    if (initialSession && initialSession.playlist.length > 0) {
      return initialSession.playlist;
    }
    return generatePartySet(['hindi', 'punjabi'], [], 'peak', '10-20').tracks;
  });
  const [skippedTracks, setSkippedTracks] = useState<SongTrack[]>([]);
  const [poolStats, setPoolStats] = useState({ totalPoolSongs: 292, totalPoolMinutes: 336 });
  const [isApprovedAndPlaying, setIsApprovedAndPlaying] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(() => {
    if (initialSession && typeof initialSession.currentTrackIndex === 'number') {
      return Math.max(
        0,
        Math.min(initialSession.playlist.length - 1, initialSession.currentTrackIndex)
      );
    }
    return 0;
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioMode, setAudioMode] = useState<PlaybackSource>('stream');
  const [resolvedSource, setResolvedSource] = useState<PlaybackSource>('stream');
  const [currentArtworkUrl, setCurrentArtworkUrl] = useState<string | null>(null);
  const [chameleonTheme, setChameleonTheme] = useState<ChameleonTheme>(DEFAULT_CHAMELEON_THEME);
  const [isMuted, setIsMuted] = useState(false);
  const [hookElapsedSec, setHookElapsedSec] = useState(0);
  const [transitionDirection, setTransitionDirection] = useState<1 | -1>(1);
  const [transitionCount, setTransitionCount] = useState(0);
  const [lastActionLabel, setLastActionLabel] = useState<string>('HOOK CUE LOCKED');
  // Default Mix Map OFF on smartphones (< 640px) so the tracklist is clean and uncluttered by default
  const [showTransitions, setShowTransitions] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : false
  );
  const [auditioningTransitionIdx, setAuditioningTransitionIdx] = useState<number | null>(null);
  const auditionTimerRef = useRef<number | null>(null);

  // Modals, Mobile Sheet, Mobile Tune Drawer, Saved Mixes, Wake Lock & Toast state
  const [isSongListsOpen, setIsSongListsOpen] = useState(false);
  const [isSignInOpen, setIsSignInOpen] = useState(false);
  const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);
  const [isSavedMixesOpen, setIsSavedMixesOpen] = useState(false);
  const [isNowPlayingSheetOpen, setIsNowPlayingSheetOpen] = useState(false);
  const [isMobileTuneOpen, setIsMobileTuneOpen] = useState(false);
  const [savedMixes, setSavedMixes] = useState<SavedCustomMix[]>(() => loadInitialSavedMixes());
  const [keepScreenAwake, setKeepScreenAwake] = useState<boolean>(true);
  const [hookLengthMode, setHookLengthMode] = useState<HookLengthMode>('standard');

  // Repeat-Usage Memory: Liked Hooks, Blocked Track IDs, Played History & Host Hook Counter
  const [likedTracks, setLikedTracks] = useState<SongTrack[]>(() => {
    try {
      const raw = localStorage.getItem(LIKED_TRACKS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SongTrack[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [blockedTrackIds, setBlockedTrackIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(BLOCKED_IDS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [hooksPlayedCount, setHooksPlayedCount] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(HOOKS_PLAYED_STORAGE_KEY);
      const num = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(num) && num >= 0 ? num : 0;
    } catch {
      return 0;
    }
  });

  const [playedHistoryIds, setPlayedHistoryIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(PLAYED_HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const likedTrackIds = useMemo(() => new Set(likedTracks.map((t) => t.id)), [likedTracks]);
  const blockedIdSet = useMemo(() => new Set(blockedTrackIds), [blockedTrackIds]);
  const smartSuggestion = useMemo(() => getSmartTimeSuggestion(), []);

  const [toastBanner, setToastBanner] = useState<{
    message: string;
    canUndo?: boolean;
    canBlock?: boolean;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(() => {
    try {
      return localStorage.getItem('nocturn_host_email');
    } catch {
      return null;
    }
  });

  // Drag-and-drop, Mobile Swipe Gesture & Peak Drop Rescue history state
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const usedPeakDropIdsRef = useRef<Set<string>>(new Set());

  const builderSectionRef = useRef<HTMLDivElement>(null);

  const showToast = (message: string, canUndo = false, canBlock = false) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastBanner({ message, canUndo, canBlock });
    toastTimerRef.current = window.setTimeout(() => {
      setToastBanner(null);
      toastTimerRef.current = null;
    }, 4200);
  };

  const currentTrack: SongTrack | undefined = playlist[currentTrackIndex];

  // Build playlist and transition to 'playlist' step (filtering out any permanently blocked tracks)
  const buildAndOpenSet = (
    langs = selectedLanguages,
    genres = selectedGenres,
    phase = nightPhase,
    crowd = crowdSize
  ) => {
    const effectiveLangs: LanguageId[] = langs.length > 0 ? langs : ['hindi', 'punjabi'];
    const result = generatePartySet(effectiveLangs, genres, phase, crowd);
    const filtered = result.tracks.filter((t) => !blockedIdSet.has(t.id));
    setPlaylist(filtered.length > 0 ? filtered : result.tracks);
    setSkippedTracks([]);
    setPoolStats({
      totalPoolSongs: result.totalPoolSongs,
      totalPoolMinutes: result.totalPoolMinutes,
    });
    setCurrentTrackIndex(0);
    setIsApprovedAndPlaying(false);
    setIsPlaying(false);
    partySynth.stop();
    setStep('playlist');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 🔄 "Fresh 20 Songs" No-Repeat Set Generator (Prioritizes unplayed tracks matching Languages + Styles + Phase + Crowd)
  const handleFreshSet = () => {
    hapticAction();
    const effectiveLangs: LanguageId[] =
      selectedLanguages.length > 0 ? selectedLanguages : ['hindi', 'punjabi'];
    const currentSetIds = new Set(playlist.map((t) => t.id));
    const historySet = new Set(playedHistoryIds);

    // Generate candidate pool matching the room's Languages, Styles, Night Phase & Crowd
    const baseResult = generatePartySet(effectiveLangs, selectedGenres, nightPhase, crowdSize);

    // Also pull matching catalog tracks that weren't in the current 20-track slice
    const matchingCatalog = SONG_CATALOG.filter((t) => {
      if (blockedIdSet.has(t.id)) return false;
      if (!effectiveLangs.includes(t.language)) return false;
      if (selectedGenres.length > 0) {
        const langHasSelectedGenre = selectedGenres.some((g) => g.startsWith(t.language));
        if (langHasSelectedGenre && !selectedGenres.includes(t.genre)) {
          return false;
        }
      }
      return true;
    });

    // Prioritize songs not in current playlist AND not in recent played history
    const freshUnplayed = matchingCatalog.filter(
      (t) => !currentSetIds.has(t.id) && !historySet.has(t.id)
    );
    const notInCurrentSet = matchingCatalog.filter((t) => !currentSetIds.has(t.id));

    const poolToDrawFrom =
      freshUnplayed.length >= 20
        ? freshUnplayed
        : notInCurrentSet.length >= 15
          ? notInCurrentSet
          : baseResult.tracks.filter((t) => !blockedIdSet.has(t.id));

    // Shuffle candidate pool and pick 20 fresh hooks
    const shuffled = [...poolToDrawFrom];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const fresh20 = shuffled.slice(0, 20);
    if (fresh20.length === 0) return;

    setPlaylist(fresh20);
    setCurrentTrackIndex(0);
    setHookElapsedSec(0);
    setTransitionDirection(1);
    setTransitionCount((c) => c + 1);
    setLastActionLabel('FRESH 20 HOOKS DEALT');
    showToast('Dealt 20 fresh, unplayed songs for your vibe!');
  };

  // ❤️ Toggle Like / Favorite on a track
  const handleToggleLikeTrack = (track: SongTrack, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    hapticTap();
    setLikedTracks((prev) => {
      const exists = prev.some((t) => t.id === track.id);
      if (exists) {
        showToast(`Removed "${track.title}" from Liked Hooks`);
        return prev.filter((t) => t.id !== track.id);
      } else {
        showToast(`❤️ Saved "${track.title}" to Liked Hooks`);
        return [track, ...prev];
      }
    });
  };

  // Play all Liked Hooks as a custom set
  const handlePlayLikedTracks = () => {
    if (likedTracks.length === 0) return;
    hapticAction();
    partySynth.unlockMobileAudio();
    setPlaylist(likedTracks);
    setCurrentTrackIndex(0);
    setHookElapsedSec(0);
    setIsApprovedAndPlaying(true);
    setIsPlaying(true);
    setStep('playlist');
    showToast(`Playing your ${likedTracks.length} Liked Hooks ❤️`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 🚫 Permanently Block / Hide the last removed track so it never plays again
  const handleBlockLastSkipped = () => {
    if (skippedTracks.length === 0) return;
    hapticAction();
    const [target] = skippedTracks;
    setBlockedTrackIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
    setToastBanner(null);
    showToast(`🚫 Blocked "${target.title}" — won't be suggested again`);
  };

  const handleClearBlockedTracks = () => {
    hapticTap();
    setBlockedTrackIds([]);
    showToast('Reset hidden songs — all tracks restored to catalog');
  };

  // 1-Tap Quick Preset: Launch Hindi + Punjabi + English Car Road Trip Mix
  const handleLaunchRoadTripMix = () => {
    hapticAction();
    const rtLangs: LanguageId[] = ['hindi', 'punjabi', 'english'];
    const rtGenres: string[] = ['hindi_roadtrip', 'punjabi_roadtrip', 'english_roadtrip'];
    setSelectedLanguages(rtLangs);
    setSelectedGenres(rtGenres);
    setNightPhase('road_trip');
    buildAndOpenSet(rtLangs, rtGenres, 'road_trip', crowdSize);
    showToast('Car Road Trip Mix loaded (Hindi · Punjabi · English)');
  };

  // Pure-Audio Engine synchronization (zero video overhead)
  useEffect(() => {
    partySynth.setMuted(isMuted);
  }, [isMuted]);

  // Sync Screen Wake Lock toggle for Car Dashboards & Party Tables
  useEffect(() => {
    partySynth.setKeepScreenAwake(keepScreenAwake);
  }, [keepScreenAwake]);

  // Auto-save active playlist, languages, vibe, and song position to localStorage
  useEffect(() => {
    try {
      if (playlist.length === 0) return;
      const payload: PersistedSession = {
        selectedLanguages,
        selectedGenres,
        nightPhase,
        crowdSize,
        playlist,
        currentTrackIndex,
        updatedAt: Date.now(),
      };
      localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [selectedLanguages, selectedGenres, nightPhase, crowdSize, playlist, currentTrackIndex]);

  // Persist custom saved mixes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(SAVED_MIXES_STORAGE_KEY, JSON.stringify(savedMixes));
    } catch {
      // ignore storage errors
    }
  }, [savedMixes]);

  // Persist Liked Hooks, Blocked Track IDs, Played History & Host Stats to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LIKED_TRACKS_STORAGE_KEY, JSON.stringify(likedTracks));
    } catch {
      // ignore
    }
  }, [likedTracks]);

  useEffect(() => {
    try {
      localStorage.setItem(BLOCKED_IDS_STORAGE_KEY, JSON.stringify(blockedTrackIds));
    } catch {
      // ignore
    }
  }, [blockedTrackIds]);

  useEffect(() => {
    try {
      localStorage.setItem(HOOKS_PLAYED_STORAGE_KEY, String(hooksPlayedCount));
    } catch {
      // ignore
    }
  }, [hooksPlayedCount]);

  useEffect(() => {
    try {
      localStorage.setItem(
        PLAYED_HISTORY_STORAGE_KEY,
        JSON.stringify(playedHistoryIds.slice(-150))
      );
    } catch {
      // ignore
    }
  }, [playedHistoryIds]);

  // Parse shared WhatsApp / Deep Link URL parameters on initial load (?mix=1&langs=...&phase=...&tracks=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (!params.get('mix')) return;

    const langsParam = params.get('langs');
    const phaseParam = params.get('phase') as NightPhaseId | null;
    const tracksParam = params.get('tracks');

    const validLangIds = new Set<LanguageId>(LANGUAGES.map((l) => l.id));
    const parsedLangs: LanguageId[] = langsParam
      ? langsParam
          .split(',')
          .filter((l): l is LanguageId => validLangIds.has(l as LanguageId))
      : ['hindi', 'punjabi'];

    const effectiveLangs: LanguageId[] =
      parsedLangs.length > 0 ? parsedLangs : ['hindi', 'punjabi'];
    const validPhases = new Set<NightPhaseId>(NIGHT_PHASES.map((p) => p.id));
    const effectivePhase: NightPhaseId =
      phaseParam && validPhases.has(phaseParam) ? phaseParam : 'peak';

    setSelectedLanguages(effectiveLangs);
    setNightPhase(effectivePhase);

    if (tracksParam) {
      const requestedIds = tracksParam.split(',').filter(Boolean);
      const trackMap = new Map(SONG_CATALOG.map((t) => [t.id, t]));
      const matched = requestedIds
        .map((id) => trackMap.get(id))
        .filter((t): t is SongTrack => Boolean(t));

      if (matched.length > 0) {
        setPlaylist(matched);
        setCurrentTrackIndex(0);
        setStep('playlist');
        showToast(`Loaded shared mix (${matched.length} songs)! Tap Start Playing Mix`);
        window.history.replaceState({}, '', window.location.pathname);
        return;
      }
    }

    const generated = generatePartySet(effectiveLangs, [], effectivePhase, '10-20');
    setPlaylist(generated.tracks);
    setCurrentTrackIndex(0);
    setStep('playlist');
    showToast('Loaded shared mix! Tap Start Playing Mix');
    window.history.replaceState({}, '', window.location.pathname);
  }, []);

  // Pre-fetch current and next 2 tracks in Apple Music so skipping is instantaneous
  useEffect(() => {
    if (playlist.length === 0) return;
    const indicesToPrefetch = [
      currentTrackIndex,
      (currentTrackIndex + 1) % playlist.length,
      (currentTrackIndex + 2) % playlist.length,
    ];
    indicesToPrefetch.forEach((idx) => {
      const trk = playlist[idx];
      if (trk) {
        prefetchTrackAudio(trk.title, trk.artists);
      }
    });
  }, [playlist, currentTrackIndex]);

  useEffect(() => {
    if (!isPlaying || !currentTrack) {
      partySynth.stop();
      return;
    }

    partySynth.playStreamOrSynth({
      title: currentTrack.title,
      artists: currentTrack.artists,
      bpm: currentTrack.bpm,
      energy: currentTrack.energy,
      genre: currentTrack.genre,
      preferredMode: audioMode,
      onSourceResolved: (src, artwork) => {
        setResolvedSource(src);
        setCurrentArtworkUrl(artwork);
      },
      onProgress: (currentSec) => {
        setHookElapsedSec(Math.floor(currentSec));
      },
      onStreamEnded: () => {
        setTransitionDirection(1);
        setTransitionCount((c) => c + 1);
        setLastActionLabel('AUTO-DROPPED NEXT HOOK');
        setCurrentTrackIndex((currIdx) =>
          playlist.length > 0 ? (currIdx + 1) % playlist.length : 0
        );
      },
    });

    return () => {
      partySynth.stop();
    };
  }, [isPlaying, currentTrack, audioMode, playlist.length]);

  // Hook duration timer that automatically drops into the next track's hook (respects HookLengthMode)
  const effectiveHookDuration = useMemo(() => {
    if (!currentTrack) return 35;
    const base = Math.max(15, currentTrack.hookEndSec - currentTrack.hookStartSec);
    if (hookLengthMode === 'quick') return Math.min(30, base);
    if (hookLengthMode === 'extended') return Math.min(60, base + 15);
    return base;
  }, [currentTrack, hookLengthMode]);

  useEffect(() => {
    if (!isPlaying || !currentTrack) return;

    const timer = window.setInterval(() => {
      setHookElapsedSec((prev) => {
        if (prev + 1 >= effectiveHookDuration) {
          setCurrentTrackIndex((currIdx) =>
            playlist.length > 0 ? (currIdx + 1) % playlist.length : 0
          );
          return 0;
        }
        return prev + 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPlaying, currentTrack, playlist.length, effectiveHookDuration]);

  useEffect(() => {
    setHookElapsedSec(0);
    if (isPlaying && currentTrack) {
      setHooksPlayedCount((c) => c + 1);
      setPlayedHistoryIds((prev) =>
        prev.includes(currentTrack.id) ? prev : [...prev.slice(-149), currentTrack.id]
      );
    }
  }, [currentTrackIndex, currentTrack?.id]);

  // Chameleon Room Glow: Extract dominant palette from Apple Music artwork or track signature
  useEffect(() => {
    if (!currentTrack) {
      setChameleonTheme(DEFAULT_CHAMELEON_THEME);
      return;
    }

    // Apply instant signature palette immediately on track change
    const instantSignature = getSignatureThemeForTrack(currentTrack);
    setChameleonTheme((prev) =>
      currentArtworkUrl && prev.source === 'artwork' ? prev : instantSignature
    );

    let cancelled = false;
    if (currentArtworkUrl) {
      extractChameleonTheme(currentArtworkUrl, currentTrack).then((extracted) => {
        if (!cancelled) {
          setChameleonTheme(extracted);
        }
      });
    } else {
      setChameleonTheme(instantSignature);
    }

    return () => {
      cancelled = true;
    };
  }, [currentTrack, currentArtworkUrl]);

  // Toggle language selection in Step 1
  const toggleLanguage = (langId: LanguageId) => {
    setSelectedLanguages((prev) =>
      prev.includes(langId) ? prev.filter((id) => id !== langId) : [...prev, langId]
    );
  };

  // Toggle genre selection in Step 2
  const toggleGenre = (genreId: string) => {
    setSelectedGenres((prev) =>
      prev.includes(genreId) ? prev.filter((id) => id !== genreId) : [...prev, genreId]
    );
  };

  // Reset wizard to step 1
  const resetWizard = () => {
    setIsPlaying(false);
    setIsApprovedAndPlaying(false);
    partySynth.stop();
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Swipe Right -> Pin track to "Play Next" (immediately below currentTrackIndex)
  const handlePlayNext = (trackId: string, idx: number) => {
    const targetTrack = playlist[idx];
    if (!targetTrack) return;

    const targetInsertIdx = isApprovedAndPlaying
      ? Math.min(playlist.length - 1, currentTrackIndex + 1)
      : 0;

    if (idx === targetInsertIdx) {
      showToast(`"${targetTrack.title}" is already up next`);
      return;
    }

    const copy = [...playlist];
    const [moved] = copy.splice(idx, 1);
    const adjustedInsert =
      idx < currentTrackIndex ? currentTrackIndex : Math.min(copy.length, currentTrackIndex + 1);
    copy.splice(isApprovedAndPlaying ? adjustedInsert : 0, 0, moved);

    setPlaylist(copy);
    if (isApprovedAndPlaying && idx < currentTrackIndex) {
      setCurrentTrackIndex((c) => Math.max(0, c - 1));
    }
    setLastActionLabel('QUEUED NEXT IN SET');
    setTransitionCount((c) => c + 1);
    showToast(`Playing next: ${targetTrack.title}`);
  };

  // Remove / skip a track from Tonight's Set (with 4-second Undo Toast Banner)
  const handleRemoveTrack = (trackId: string, idx: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const removed = playlist.find((t) => t.id === trackId);
    if (!removed) return;

    const remaining = playlist.filter((t) => t.id !== trackId);

    const usedIds = new Set([
      ...remaining.map((t) => t.id),
      ...skippedTracks.map((t) => t.id),
      ...blockedTrackIds,
      removed.id,
    ]);
    const replacement = SONG_CATALOG.find(
      (t) =>
        !usedIds.has(t.id) &&
        (selectedLanguages.length === 0 || selectedLanguages.includes(t.language))
    );

    const updatedList = replacement ? [...remaining, replacement] : remaining;
    setPlaylist(updatedList);
    setSkippedTracks((prev) => [removed, ...prev]);
    setPoolStats((prev) => ({
      totalPoolSongs: Math.max(updatedList.length, prev.totalPoolSongs - 1),
      totalPoolMinutes: Math.max(
        Math.round(updatedList.length * 1.1),
        prev.totalPoolMinutes - 1
      ),
    }));

    if (idx < currentTrackIndex) {
      setCurrentTrackIndex((c) => Math.max(0, c - 1));
    } else if (idx === currentTrackIndex && currentTrackIndex >= updatedList.length) {
      setCurrentTrackIndex(0);
    }

    showToast(`Removed "${removed.title}"`, true, true);
  };

  // Restore last skipped track
  const handleRestoreSkipped = () => {
    if (skippedTracks.length === 0) return;
    hapticAction();
    const [lastSkipped, ...rest] = skippedTracks;
    setSkippedTracks(rest);
    setPlaylist((prev) => {
      const insertAt = Math.min(prev.length, currentTrackIndex + 1);
      const copy = [...prev];
      copy.splice(insertAt, 0, lastSkipped);
      return copy;
    });
    setPoolStats((prev) => ({
      totalPoolSongs: prev.totalPoolSongs + 1,
      totalPoolMinutes: prev.totalPoolMinutes + 1,
    }));
    showToast(`Restored "${lastSkipped.title}"`);
  };

  // Shuffle playlist order
  const handleShufflePlaylist = () => {
    if (playlist.length <= 1) return;
    const copy = [...playlist];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setTransitionDirection(1);
    setTransitionCount((c) => c + 1);
    setLastActionLabel('QUEUE SHUFFLED · NEW HOOK');
    setPlaylist(copy);
    setCurrentTrackIndex(0);
    setHookElapsedSec(0);
  };

  // Move track up/down in queue
  const moveTrack = (idx: number, direction: -1 | 1, e: React.MouseEvent) => {
    e.stopPropagation();
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= playlist.length) return;
    const copy = [...playlist];
    [copy[idx], copy[targetIdx]] = [copy[targetIdx], copy[idx]];
    setPlaylist(copy);
    if (currentTrackIndex === idx) setCurrentTrackIndex(targetIdx);
    else if (currentTrackIndex === targetIdx) setCurrentTrackIndex(idx);
  };

  // Toggle Play / Pause with kinetic & haptic feedback
  const handleTogglePlayPause = () => {
    triggerHaptic(12);
    partySynth.unlockMobileAudio();
    setIsPlaying((prev) => {
      const next = !prev;
      setTransitionCount((c) => c + 1);
      setLastActionLabel(next ? 'HOOK IGNITED · PLAYING' : 'TONEARM LIFTED · PAUSED');
      return next;
    });
  };

  // Skip to next or previous track
  const handleSkipNext = () => {
    if (playlist.length === 0) return;
    triggerHaptic(10);
    partySynth.unlockMobileAudio();
    setTransitionDirection(1);
    setTransitionCount((c) => c + 1);
    setLastActionLabel('NEXT HOOK DROPPED');
    setCurrentTrackIndex((prev) => (prev + 1) % playlist.length);
    setHookElapsedSec(0);
    if (!isPlaying) {
      setIsApprovedAndPlaying(true);
      setIsPlaying(true);
    }
  };

  const handleSkipPrev = () => {
    if (playlist.length === 0) return;
    triggerHaptic(10);
    partySynth.unlockMobileAudio();
    setTransitionDirection(-1);
    setTransitionCount((c) => c + 1);
    setLastActionLabel('PREVIOUS HOOK REWOUND');
    setCurrentTrackIndex((prev) => (prev - 1 + playlist.length) % playlist.length);
    setHookElapsedSec(0);
    if (!isPlaying) {
      setIsApprovedAndPlaying(true);
      setIsPlaying(true);
    }
  };

  const handleApproveAndPlay = () => {
    triggerHaptic(15);
    partySynth.unlockMobileAudio();
    setTransitionDirection(1);
    setTransitionCount((c) => c + 1);
    setLastActionLabel('SET APPROVED · DROPPING HOOK');
    setIsApprovedAndPlaying(true);
    setIsPlaying(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Add a live Apple Music track from Search or Trending Radar into Tonight's Set
  const handleAddTrackToSet = (track: SongTrack, playImmediately: boolean) => {
    partySynth.unlockMobileAudio();

    setPlaylist((prev) => {
      const existingIdx = prev.findIndex(
        (t) =>
          t.id === track.id ||
          (t.title.toLowerCase() === track.title.toLowerCase() &&
            t.artists.toLowerCase() === track.artists.toLowerCase())
      );

      if (playImmediately) {
        if (existingIdx !== -1) {
          const copy = [...prev];
          const [found] = copy.splice(existingIdx, 1);
          return [found, ...copy];
        }
        return [track, ...prev];
      } else {
        if (existingIdx !== -1) return prev;
        const insertAt = Math.min(prev.length, currentTrackIndex + 1);
        const copy = [...prev];
        copy.splice(insertAt, 0, track);
        return copy;
      }
    });

    setPoolStats((prev) => ({
      totalPoolSongs: prev.totalPoolSongs + 1,
      totalPoolMinutes: prev.totalPoolMinutes + 1,
    }));

    if (playImmediately) {
      setStep('playlist');
      setCurrentTrackIndex(0);
      setHookElapsedSec(0);
      setTransitionDirection(1);
      setTransitionCount((c) => c + 1);
      setLastActionLabel('LIVE DROP · PLAYING HOOK');
      setIsApprovedAndPlaying(true);
      setIsPlaying(true);
    } else {
      setLastActionLabel('QUEUED NEXT IN SET');
      setTransitionCount((c) => c + 1);
    }
  };

  // Auto-blend newly synced trending Apple Music hits into Tonight's Set
  const handleBlendTrendingBatch = (newTracks: SongTrack[]) => {
    if (newTracks.length === 0) return;
    setPlaylist((prev) => {
      const existingKeys = new Set(
        prev.map((t) => `${t.title.toLowerCase()}__${t.artists.toLowerCase()}`)
      );
      const uniqueIncoming = newTracks.filter(
        (t) => !existingKeys.has(`${t.title.toLowerCase()}__${t.artists.toLowerCase()}`)
      );
      if (uniqueIncoming.length === 0) return prev;

      // Interleave fresh drops after the first track so the active track isn't disrupted
      const copy = [...prev];
      uniqueIncoming.forEach((trk, i) => {
        const pos = Math.min(copy.length, (i + 1) * 2);
        copy.splice(pos, 0, trk);
      });
      return copy;
    });
  };

  // Audition the exact overlap transition between Track[outgoingIdx] and Track[outgoingIdx + 1]
  const handleAuditionTransition = (outgoingIdx: number, overlapSeconds: number) => {
    if (outgoingIdx < 0 || outgoingIdx >= playlist.length - 1) return;
    partySynth.unlockMobileAudio();

    if (auditionTimerRef.current !== null) {
      clearTimeout(auditionTimerRef.current);
      auditionTimerRef.current = null;
    }

    const outgoingTrack = playlist[outgoingIdx];
    const hookDur = Math.max(15, outgoingTrack.hookEndSec - outgoingTrack.hookStartSec);
    const previewTailSec = Math.max(2.5, Math.min(4.5, overlapSeconds));
    const seekTarget = Math.max(0, Math.round(hookDur - previewTailSec));

    setAuditioningTransitionIdx(outgoingIdx);
    setTransitionDirection(1);
    setTransitionCount((c) => c + 1);
    setLastActionLabel(
      `AUDITIONING MIX · ${String(outgoingIdx + 1).padStart(2, '0')} → ${String(outgoingIdx + 2).padStart(2, '0')}`
    );
    setCurrentTrackIndex(outgoingIdx);
    setIsApprovedAndPlaying(true);
    setIsPlaying(true);

    // Seek to the outgoing hook tail once stream starts, then drop into incoming track
    window.setTimeout(() => {
      setHookElapsedSec(seekTarget);
      partySynth.seekTo(Math.max(0, 29 - previewTailSec));
    }, 280);

    auditionTimerRef.current = window.setTimeout(() => {
      triggerHaptic(14);
      setTransitionDirection(1);
      setTransitionCount((c) => c + 1);
      setLastActionLabel(
        `TRANSITION LOCKED · DROPPED #${String(outgoingIdx + 2).padStart(2, '0')}`
      );
      setCurrentTrackIndex(outgoingIdx + 1);
      setHookElapsedSec(0);
      setAuditioningTransitionIdx(null);
      auditionTimerRef.current = null;
    }, Math.round(previewTailSec * 1000));
  };

  // Optimize queue order by harmonic BPM proximity so transitions are ultra-smooth
  const handleOptimizeBpmOrder = () => {
    if (playlist.length <= 2) return;
    triggerHaptic(12);
    const remaining = [...playlist];
    const startIdx = isApprovedAndPlaying ? currentTrackIndex : 0;
    const anchor = remaining.splice(startIdx, 1)[0];
    const ordered: SongTrack[] = [anchor];

    while (remaining.length > 0) {
      const last = ordered[ordered.length - 1];
      let bestIdx = 0;
      let bestDelta = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const d = Math.abs(remaining[i].bpm - last.bpm);
        if (d < bestDelta) {
          bestDelta = d;
          bestIdx = i;
        }
      }
      ordered.push(remaining.splice(bestIdx, 1)[0]);
    }

    setPlaylist(ordered);
    setCurrentTrackIndex(0);
    setTransitionCount((c) => c + 1);
    setLastActionLabel('BPM HARMONIC FLOW LOCKED');
  };

  // 1-Tap "Emergency Banger" (⚡ Peak Drop): Instantly cues a 9–10/10 energy crowd-pleaser
  const handleEmergencyPeakDrop = () => {
    hapticAction();
    partySynth.unlockMobileAudio();

    const activeLangs: LanguageId[] =
      selectedLanguages.length > 0 ? selectedLanguages : ['hindi', 'punjabi'];
    const currentId = playlist[currentTrackIndex]?.id;

    // 1. Look for an unplayed 9-10/10 energy anthem in SONG_CATALOG matching the room's languages
    let candidates = SONG_CATALOG.filter(
      (t) =>
        activeLangs.includes(t.language) &&
        t.energy >= 9 &&
        t.id !== currentId &&
        !usedPeakDropIdsRef.current.has(t.id)
    );

    // If all 9-10 energy tracks were used, reset the history set so it can cycle fresh again
    if (candidates.length === 0) {
      usedPeakDropIdsRef.current.clear();
      candidates = SONG_CATALOG.filter(
        (t) => activeLangs.includes(t.language) && t.energy >= 8 && t.id !== currentId
      );
    }

    if (candidates.length === 0) return;

    // Prefer 10/10 energy bangers first, with slight randomization among top tier
    candidates.sort((a, b) => b.energy - a.energy || b.bpm - a.bpm);
    const topPool = candidates.slice(0, Math.min(8, candidates.length));
    const chosenBanger = topPool[Math.floor(Math.random() * topPool.length)];
    usedPeakDropIdsRef.current.add(chosenBanger.id);

    prefetchTrackAudio(chosenBanger.title, chosenBanger.artists);

    const targetSlot = isApprovedAndPlaying ? currentTrackIndex : 0;

    setPlaylist((prev) => {
      const existingIdx = prev.findIndex((t) => t.id === chosenBanger.id);
      const copy = [...prev];
      if (existingIdx !== -1) {
        const [found] = copy.splice(existingIdx, 1);
        const insertAt = Math.min(copy.length, targetSlot);
        copy.splice(insertAt, 0, found);
        return copy;
      } else {
        const insertAt = Math.min(copy.length, targetSlot);
        copy.splice(insertAt, 0, chosenBanger);
        return copy;
      }
    });

    setCurrentTrackIndex(targetSlot);
    setHookElapsedSec(0);
    setTransitionDirection(1);
    setTransitionCount((c) => c + 1);
    setLastActionLabel(`⚡ PEAK DROP · ${chosenBanger.bpm} BPM ANTHEM`);
    setIsApprovedAndPlaying(true);
    setIsPlaying(true);
    showToast(
      `⚡ Peak Drop: ${chosenBanger.title} (${chosenBanger.bpm} BPM · ${chosenBanger.energy}/10)`
    );
  };

  // Save current active playlist as a named mix
  const handleSaveCurrentMix = (name: string) => {
    const newMix: SavedCustomMix = {
      id: `mix-${Date.now()}`,
      name,
      createdAt: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      languages: selectedLanguages.length > 0 ? selectedLanguages : ['hindi', 'punjabi'],
      nightPhase,
      tracks: playlist,
    };
    setSavedMixes((prev) => [newMix, ...prev]);
    showToast(`Saved "${name}" to your mixes`);
  };

  // Load a saved mix and start playing
  const handleLoadSavedMix = (mix: SavedCustomMix) => {
    partySynth.unlockMobileAudio();
    setSelectedLanguages(mix.languages);
    setNightPhase(mix.nightPhase);
    setPlaylist(mix.tracks);
    setCurrentTrackIndex(0);
    setHookElapsedSec(0);
    setIsApprovedAndPlaying(true);
    setIsPlaying(true);
    setStep('playlist');
    showToast(`Playing "${mix.name}"`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSavedMix = (mixId: string) => {
    setSavedMixes((prev) => prev.filter((m) => m.id !== mixId));
    showToast('Removed saved mix');
  };

  // 1-Tap WhatsApp / Native Phone Share with Deep Link URL
  const handleShareMix = async (targetMix?: SavedCustomMix) => {
    hapticAction();
    const tracksToShare = targetMix ? targetMix.tracks : playlist;
    const langsToShare = targetMix ? targetMix.languages : selectedLanguages;
    const phaseToShare = targetMix ? targetMix.nightPhase : nightPhase;
    const mixTitle = targetMix
      ? targetMix.name
      : `NOCTURN ${NIGHT_PHASES.find((p) => p.id === phaseToShare)?.label || 'Party'} Mix`;

    const trackIds = tracksToShare
      .slice(0, 20)
      .map((t) => t.id)
      .join(',');
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const shareUrl = `${origin}/?mix=1&langs=${encodeURIComponent(
      langsToShare.join(',')
    )}&phase=${encodeURIComponent(phaseToShare)}&tracks=${encodeURIComponent(trackIds)}`;

    const topSongsPreview = tracksToShare
      .slice(0, 4)
      .map((t, i) => `${i + 1}. ${t.title} — ${t.artists}`)
      .join('\n');

    const shareText = `🎧 ${mixTitle} (${tracksToShare.length} Chorus Hooks)\n${topSongsPreview}\n\nTap to play this exact mix on NOCTURN:`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: mixTitle,
          text: shareText,
          url: shareUrl,
        });
        showToast('Shared mix!');
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard copy
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      showToast('Mix link copied! Paste in WhatsApp or Messages');
    } catch {
      showToast('Share link ready');
    }
  };

  // Sync iOS Safari, Android Chrome, CarPlay & Android Auto Lock-Screen MediaSession (including live position & scrubbing)
  useEffect(() => {
    if (!currentTrack) return;
    const hookDur = Math.max(15, currentTrack.hookEndSec - currentTrack.hookStartSec);
    partySynth.updateMediaSession({
      title: currentTrack.title,
      artists: currentTrack.artists,
      artworkUrl: currentArtworkUrl,
      isPlaying,
      durationSec: hookDur,
      positionSec: hookElapsedSec,
      onPlay: () => {
        setIsApprovedAndPlaying(true);
        setIsPlaying(true);
        setTransitionCount((c) => c + 1);
        setLastActionLabel('LOCK SCREEN · PLAY');
      },
      onPause: () => {
        setIsPlaying(false);
        setTransitionCount((c) => c + 1);
        setLastActionLabel('LOCK SCREEN · PAUSED');
      },
      onNext: handleSkipNext,
      onPrev: handleSkipPrev,
      onSeekTo: (targetSec) => {
        setHookElapsedSec(targetSec);
        partySynth.seekTo(targetSec);
      },
    });
  }, [currentTrack, currentArtworkUrl, isPlaying, hookElapsedSec]);

  // Horizontal touch swipe handler for iPhone & Android one-handed track skipping
  const handleDeckTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleDeckTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (deltaX < -50) {
      handleSkipNext();
    } else if (deltaX > 50) {
      handleSkipPrev();
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = Math.floor(sec % 60);
    return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  const step2LanguageConfigs = useMemo(() => {
    const activeIds: LanguageId[] =
      selectedLanguages.length > 0 ? selectedLanguages : ['hindi'];
    return LANGUAGES.filter((l) => activeIds.includes(l.id));
  }, [selectedLanguages]);

  const activePhaseLabel =
    NIGHT_PHASES.find((p) => p.id === nightPhase)?.label || 'PEAK';
  const activeCrowdLabel =
    CROWD_SIZES.find((c) => c.id === crowdSize)?.label || '10-20';

  const activeGlowTheme =
    step === 'playlist' && isApprovedAndPlaying ? chameleonTheme : DEFAULT_CHAMELEON_THEME;

  return (
    <div
      className="min-h-screen bg-[#070709] text-[#F5F3EF] flex flex-col relative selection:bg-[#E5A93C] selection:text-[#070709]"
      style={
        {
          '--chameleon-primary': activeGlowTheme.primaryHex,
          '--chameleon-rgb': activeGlowTheme.primaryRgb,
          '--chameleon-secondary-rgb': activeGlowTheme.secondaryRgb,
        } as React.CSSProperties
      }
    >
      {/* Album-Reactive Chameleon Room Glow (Multi-Layer Ambient Studio Wash) */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[560px] transition-all duration-1000"
        style={{
          opacity: isApprovedAndPlaying && isPlaying ? 0.52 : 0.3,
          background: `radial-gradient(68% 58% at 50% 0%, rgba(${activeGlowTheme.primaryRgb}, 0.24) 0%, rgba(${activeGlowTheme.secondaryRgb}, 0.1) 48%, rgba(7, 7, 9, 0) 100%)`,
        }}
        aria-hidden="true"
      />
      {step === 'playlist' && isApprovedAndPlaying && (
        <motion.div
          animate={{
            opacity: isPlaying ? [0.16, 0.3, 0.16] : 0.1,
            scale: isPlaying ? [0.96, 1.06, 0.96] : 1,
          }}
          transition={{
            duration: currentTrack ? Math.max(2.2, (60 / currentTrack.bpm) * 4) : 3.2,
            repeat: isPlaying ? Infinity : 0,
            ease: 'easeInOut',
          }}
          className="pointer-events-none fixed inset-x-0 top-24 h-[620px] transition-colors duration-1000"
          style={{
            background: `radial-gradient(50% 50% at 50% 35%, rgba(${activeGlowTheme.primaryRgb}, 0.22) 0%, rgba(${activeGlowTheme.secondaryRgb}, 0.08) 55%, rgba(7, 7, 9, 0) 100%)`,
          }}
          aria-hidden="true"
        />
      )}

      {/* =====================================================================
          STRICT 3-ZONE TOP BAR CONTRACT (Dynamic Island Safe-Area Ready)
          On iPhone (< 640px), primary navigation lives in the Bottom Tab Bar!
      ===================================================================== */}
      <header className="sticky top-0 z-40 ios-material-bar pt-safe border-b border-white/[0.08]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-10 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={resetWizard}
            className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#F5F3EF] whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] flex items-center"
          >
            NOCTURN
          </button>

          {/* Zone 2: Desktop Navigation links (Hidden on iPhone where the Bottom Tab Bar is used) */}
          <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-zinc-400">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                setStep(1);
              }}
              className={`hover:text-[#F5F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                step !== 'playlist' ? 'text-[#F5F3EF] font-semibold' : ''
              }`}
            >
              Room Curator
            </button>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="hidden md:inline hover:text-[#F5F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sonic Styles
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                setIsSongListsOpen(true);
              }}
              className="hover:text-[#F5F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Master Vault
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(10);
                buildAndOpenSet();
              }}
              className={`hover:text-[#F5F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                step === 'playlist' ? 'text-[#E5A93C] font-semibold' : ''
              }`}
            >
              Tonight&apos;s Set ({playlist.length})
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                setIsSavedMixesOpen(true);
              }}
              className="hover:text-[#E5A93C] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
            >
              <Bookmark className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span>Saved ({savedMixes.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setIsMobileModalOpen(true)}
              className="hidden lg:inline hover:text-[#F5F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              iOS &amp; Android
            </button>
          </nav>

          {/* Zone 3: Install App + Host Pass (44pt touch target on iOS) */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton
              compact
              onOpenInstallGuide={() => setIsMobileModalOpen(true)}
            />
            <button
              type="button"
              onClick={() => setIsSignInOpen(true)}
              className="min-h-[40px] sm:min-h-[40px] px-3.5 sm:px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#070709] bg-[#E5A93C] rounded-xl hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              {userEmail ? userEmail.split('@')[0] : 'Host Pass'}
            </button>
          </div>
        </div>
      </header>

      {/* =====================================================================
          MAIN WORKSPACE
      ===================================================================== */}
      <main className="flex-1 relative z-10">
        <AnimatePresence mode="wait">
          {/* -------------------------------------------------------------------
              STEP 1: LUXURY HERO + STEP 01 LANGUAGE SELECTOR
          ------------------------------------------------------------------- */}
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
              transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Editorial & Hardware Hero Section (Concise on Smartphones, Full Two-Column on Desktop) */}
            <section className="max-w-[1280px] mx-auto px-4 sm:px-10 pt-4 sm:pt-10 pb-5 sm:pb-14 border-b border-white/[0.07]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-stretch">
                {/* Left Column: Brand Proposition */}
                <div className="lg:col-span-7 flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] sm:text-xs font-mono-tabular uppercase tracking-widest text-[#E5A93C]">
                      PRIVATE ROOM SOUND · HOOK-TIMED CURATION
                    </div>

                    <h1
                      className="font-display font-extrabold text-[#F5F3EF] tracking-tight leading-[1.06] mt-2 sm:mt-4"
                      style={{ fontSize: 'clamp(1.75rem, 5.2vw, 4.25rem)', textWrap: 'balance' }}
                    >
                      The aux, elevated to a{' '}
                      <span className="font-editorial font-normal text-[#E5A93C]">
                        private listening club.
                      </span>
                    </h1>

                    <p className="text-zinc-400 text-xs sm:text-lg leading-relaxed mt-2 sm:mt-5 max-w-2xl">
                      Pick the room’s languages, styles, night phase, and crowd size—every track drops straight into its peak chorus hook.
                    </p>
                  </div>

                  <div className="hidden sm:flex mt-8 pt-6 border-t border-white/[0.07] flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-zinc-400 font-mono-tabular">
                      <span className="text-[#F5F3EF] font-medium">1,396 Master Cuts</span>
                      <span aria-hidden="true">·</span>
                      <span>5 Languages</span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => setIsSongListsOpen(true)}
                        className="text-[#E5A93C] underline underline-offset-4 hover:text-amber-300 transition-colors cursor-pointer"
                      >
                        Inspect Song Vault
                      </button>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => setIsMobileModalOpen(true)}
                        className="text-zinc-300 underline underline-offset-4 hover:text-[#E5A93C] transition-colors cursor-pointer"
                      >
                        iPhone & Android Setup
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(12);
                        builderSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="min-h-[48px] px-6 py-3 rounded-xl bg-[#E5A93C] text-[#070709] text-xs font-bold uppercase tracking-wider hover:brightness-110 active:scale-[0.98] transition-all inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Configure Room</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Right Column: Tactile Hardware Hook-Window Preview Deck (Desktop Only to keep Smartphones uncluttered) */}
                <div className="hidden lg:block lg:col-span-5">
                  <div className="h-full rounded-2xl bg-[#0E1016] border border-white/[0.08] p-7 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-xs font-mono-tabular text-zinc-400">
                      <span>HOOK ENGINE ARCHITECTURE</span>
                      <span className="text-[#E5A93C]">AUTO-CUE ENABLED</span>
                    </div>

                    <div className="my-6 p-5 rounded-xl bg-[#070709] border border-white/[0.06]">
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-xs font-mono-tabular text-zinc-500">
                            SAMPLE HOOK WINDOW · 118 BPM
                          </div>
                          <div className="font-display text-xl font-bold text-[#F5F3EF] mt-0.5 truncate">
                            Lutt Putt Gaya
                          </div>
                          <div className="text-xs text-zinc-400 truncate">
                            Arijit Singh, Swanand Kirkire &amp; IP Singh
                          </div>
                        </div>
                        <EnergyBars energy={7} />
                      </div>

                      {/* Visual 36-Bar Hook Slice Micro-Waveform Diagram */}
                      <div className="mt-5">
                        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-zinc-500 mb-2">
                          <span>0:00 Intro</span>
                          <span className="text-[#E5A93C] font-semibold">
                            2:27 — 2:59 Peak Hook
                          </span>
                          <span>3:42 Cut</span>
                        </div>
                        <div className="h-10 w-full rounded-xl bg-white/[0.03] border border-white/[0.06] px-2.5 py-1.5 relative overflow-hidden flex items-center justify-between gap-[3px]">
                          {Array.from({ length: 36 }, (_, bIdx) => {
                            const isHookSlice = bIdx >= 14 && bIdx <= 26;
                            const hPct = isHookSlice
                              ? 52 + ((bIdx * 17) % 45)
                              : 20 + ((bIdx * 11) % 24);
                            return (
                              <span
                                key={bIdx}
                                style={{ height: `${hPct}%` }}
                                className={`flex-1 min-w-[2px] rounded-full ${
                                  isHookSlice
                                    ? 'bg-[#E5A93C] shadow-[0_0_8px_rgba(229,169,60,0.45)]'
                                    : 'bg-white/[0.12]'
                                }`}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>Festival &amp; House Party Ready</span>
                      <button
                        type="button"
                        onClick={() => buildAndOpenSet()}
                        className="text-[#F5F3EF] hover:text-[#E5A93C] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span>Jump to Default Set</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* STEP 01 / 04: LANGUAGE CURATION */}
            <section
              ref={builderSectionRef}
              className="max-w-[1280px] mx-auto px-4 sm:px-10 py-5 sm:py-14 pb-24 sm:pb-28"
            >
              {/* Instant Resume Last Mix Banner (Auto-saved in localStorage) */}
              {hasSavedSession && playlist.length > 0 && (
                <div className="mb-5 p-3.5 sm:p-4 rounded-2xl bg-[#12141E] border border-[#E5A93C]/40 flex flex-wrap items-center justify-between gap-3 shadow-[0_12px_36px_rgba(229,169,60,0.1)]">
                  <div className="min-w-0">
                    <div className="text-[10px] sm:text-xs font-mono-tabular uppercase tracking-wider text-[#E5A93C] font-semibold">
                      AUTO-SAVED ON YOUR PHONE · READY TO RESUME
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-[#F5F3EF] truncate mt-0.5">
                      Song {currentTrackIndex + 1} of {playlist.length}:{' '}
                      {playlist[currentTrackIndex]?.title || playlist[0].title}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        hapticAction();
                        partySynth.unlockMobileAudio();
                        setIsApprovedAndPlaying(true);
                        setIsPlaying(true);
                        setStep('playlist');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#E5A93C] text-[#070709] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                    >
                      <Play className="w-3.5 h-3.5 fill-[#070709]" />
                      <span>Resume Mix</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHasSavedSession(false)}
                      className="w-11 h-11 rounded-xl border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                      aria-label="Dismiss resume banner"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* 🕒 Smart Time-of-Day & Day-of-Week "Right Now" Suggestion Card */}
              <div className="mb-5 p-3.5 sm:p-4 rounded-2xl bg-[#0E1017] border border-white/[0.09] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] sm:text-xs font-mono-tabular uppercase tracking-wider text-[#E5A93C] font-semibold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{smartSuggestion.badge}</span>
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-[#F5F3EF] mt-0.5">
                    {smartSuggestion.title}
                  </div>
                  <div className="text-[11px] sm:text-xs text-zinc-400 mt-0.5">
                    {smartSuggestion.subtitle}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    hapticAction();
                    setSelectedLanguages(smartSuggestion.languages);
                    setSelectedGenres(smartSuggestion.genres);
                    setNightPhase(smartSuggestion.phase);
                    setCrowdSize(smartSuggestion.crowd);
                    buildAndOpenSet(
                      smartSuggestion.languages,
                      smartSuggestion.genres,
                      smartSuggestion.phase,
                      smartSuggestion.crowd
                    );
                    showToast(`Loaded ${smartSuggestion.title}`);
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E5A93C]/50 bg-[#E5A93C]/15 hover:bg-[#E5A93C] text-[#E5A93C] hover:text-[#070709] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Load Right Now Mix</span>
                </button>
              </div>

              {/* Interactive 4-Step USP Curation Progress Bar (Visible on Both Smartphones & Desktop) */}
              <div className="flex items-center justify-between gap-2 pb-3 sm:pb-6 border-b border-white/[0.07] overflow-x-auto no-scrollbar">
                <div className="flex items-center gap-1.5 sm:gap-3 text-[11px] sm:text-xs font-mono-tabular whitespace-nowrap">
                  <span className="px-2.5 py-1 rounded-lg bg-[#E5A93C] text-[#070709] font-bold">
                    01. LANGUAGES
                  </span>
                  <span className="text-zinc-600">→</span>
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      setStep(2);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 transition-colors cursor-pointer"
                  >
                    02. MUSIC STYLES
                  </button>
                  <span className="text-zinc-600">→</span>
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      setStep(3);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 transition-colors cursor-pointer"
                  >
                    03. PARTY PHASE
                  </button>
                  <span className="text-zinc-600">→</span>
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      setStep(4);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 transition-colors cursor-pointer"
                  >
                    04. CROWD SIZE
                  </button>
                </div>
                <span className="text-[11px] sm:text-xs font-mono-tabular text-[#E5A93C] shrink-0">
                  {selectedLanguages.length} selected
                </span>
              </div>

              <div className="mt-4 sm:mt-8 flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-6">
                <div>
                  <h2
                    className="font-display font-bold text-[#F5F3EF] tracking-tight"
                    style={{ fontSize: 'clamp(1.45rem, 4vw, 3rem)' }}
                  >
                    01. What languages is the room feeling?
                  </h2>
                  <p className="text-zinc-400 text-xs sm:text-base mt-1 sm:mt-2">
                    Step 1 of 4 · Select your languages, then pick music styles (Romantic, Party, Sufi, Retro), party phase, and crowd size.
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleLaunchRoadTripMix}
                    className="min-h-[42px] px-4 sm:px-5 py-2.5 rounded-xl border border-[#E5A93C]/50 bg-[#E5A93C]/10 hover:bg-[#E5A93C]/20 text-[#E5A93C] text-xs sm:text-sm font-bold uppercase tracking-wider transition-all inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                    title="Instant Car Road Trip Mix with Hindi, Punjabi, and English highway anthems"
                  >
                    <Car className="w-4 h-4" />
                    <span>Car Road Trip Mix (Hindi · Punjabi · English)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (selectedLanguages.length === 0) {
                        setSelectedLanguages(['hindi']);
                      }
                      setStep(2);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="hidden md:inline-flex px-7 py-3.5 rounded-xl bg-[#E5A93C] text-[#070709] text-sm font-bold uppercase tracking-wider hover:brightness-110 transition-all items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_10px_30px_rgba(229,169,60,0.2)]"
                  >
                    <span>Next: Music Styles</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Language Cards Grid (Clean & Compact on Smartphones, Full Editorial Detail on Desktop) */}
              <div className="mt-4 sm:mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5">
                {LANGUAGES.map((lang, index) => {
                  const isSelected = selectedLanguages.includes(lang.id);
                  return (
                    <motion.button
                      key={lang.id}
                      type="button"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.35,
                        delay: index * 0.04,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => {
                        triggerHaptic(8);
                        toggleLanguage(lang.id);
                      }}
                      className={`group text-left rounded-2xl p-4 sm:p-7 border transition-colors duration-300 cursor-pointer flex sm:flex-col items-center sm:items-stretch justify-between min-h-[72px] sm:min-h-[180px] ${
                        isSelected
                          ? 'border-[#E5A93C] bg-[#13141C] shadow-[0_12px_40px_rgba(229,169,60,0.08)]'
                          : 'border-white/[0.08] bg-[#0C0D12] hover:border-white/25'
                      }`}
                    >
                      <div className="flex-1 min-w-0 pr-3 sm:pr-0">
                        <div className="hidden sm:flex items-center justify-between gap-3">
                          <span className="font-mono-tabular text-xs text-zinc-500">
                            0{index + 1} · {lang.readyCount} TRACKS READY
                          </span>
                          <span
                            className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all duration-300 ${
                              isSelected
                                ? 'border-[#E5A93C] bg-[#E5A93C] text-[#070709] scale-105'
                                : 'border-white/15 text-transparent group-hover:border-white/30'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          </span>
                        </div>

                        <div className="flex sm:block items-baseline gap-2.5">
                          <div className="font-display text-lg sm:text-3xl font-bold text-[#F5F3EF] sm:mt-3 tracking-tight">
                            {lang.label}
                          </div>
                          <span className="sm:hidden font-mono-tabular text-xs text-zinc-500">
                            · {lang.readyCount} cuts
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-zinc-400 mt-0.5 sm:mt-2 leading-relaxed truncate sm:whitespace-normal">
                          {LANGUAGE_SUBTITLES[lang.id]}
                        </p>
                      </div>

                      {/* Mobile Checkmark Pill */}
                      <span
                        className={`sm:hidden w-7 h-7 rounded-full border flex items-center justify-center shrink-0 transition-all duration-300 ${
                          isSelected
                            ? 'border-[#E5A93C] bg-[#E5A93C] text-[#070709]'
                            : 'border-white/15 text-transparent'
                        }`}
                      >
                        <Check className="w-4 h-4 stroke-[2.5]" />
                      </span>

                      <div className="hidden sm:flex mt-5 pt-4 border-t border-white/[0.05] items-center justify-between text-xs text-zinc-400">
                        <span>{lang.genres.length} style sub-curations</span>
                        <span className={isSelected ? 'text-[#E5A93C] font-medium' : 'text-zinc-500'}>
                          {isSelected ? 'Included in Set' : 'Tap to add'}
                        </span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Smartphone Thumb-Zone Sticky CTA -> Advances to Step 02: Music Styles (Romantic, Party, Sufi, Retro...) */}
              <div className="md:hidden fixed bottom-above-ios-tab left-0 right-0 z-30 px-4 pt-2 pb-2 bg-gradient-to-t from-[#070709] via-[#070709]/95 to-transparent pointer-events-none">
                <button
                  type="button"
                  onClick={() => {
                    hapticAction();
                    if (selectedLanguages.length === 0) {
                      setSelectedLanguages(['hindi', 'punjabi']);
                    }
                    setStep(2);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="pointer-events-auto w-full min-h-[52px] rounded-2xl bg-[#E5A93C] text-[#070709] text-sm font-extrabold uppercase tracking-wider shadow-[0_12px_40px_rgba(229,169,60,0.35)] flex items-center justify-center gap-2.5 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span>
                    Next: Music Styles (Romantic, Party, Sufi)
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          </motion.div>
        )}

        {/* -------------------------------------------------------------------
            STEP 2: WHAT KIND? (SONIC STYLES / GENRES)
        ------------------------------------------------------------------- */}
        {step === 2 && (
          <motion.section
            key="step-2"
            initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
            transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-[1280px] mx-auto px-4 sm:px-10 py-6 sm:py-10 pb-36"
          >
            {/* Step Progress Header */}
            <div className="flex items-center justify-between gap-3 pb-4 sm:pb-6 border-b border-white/[0.07] overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[38px] text-xs font-mono-tabular uppercase tracking-wider text-zinc-400 hover:text-[#F5F3EF] inline-flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>01. Languages</span>
              </button>

              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                <span className="px-2.5 py-1 rounded-lg bg-[#E5A93C] text-[#070709] text-[11px] sm:text-xs font-mono-tabular font-bold">
                  02 / 04 · MUSIC STYLES
                </span>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-[11px] sm:text-xs font-mono-tabular text-zinc-300 cursor-pointer"
                >
                  03. Phase →
                </button>
              </div>
            </div>

            {/* Heading */}
            <div className="mt-6 sm:mt-8 flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6">
              <div>
                <h1
                  className="font-display font-bold text-[#F5F3EF] tracking-tight"
                  style={{ fontSize: 'clamp(1.75rem, 4vw, 3.5rem)' }}
                >
                  02. What kind of music do you want to listen to?
                </h1>
                <p className="text-zinc-400 text-sm sm:text-lg mt-1.5 sm:mt-2">
                  Pick specific moods like <span className="text-[#F5F3EF] font-medium">Party / Dance</span>,{' '}
                  <span className="text-[#F5F3EF] font-medium">Romantic</span>,{' '}
                  <span className="text-[#F5F3EF] font-medium">Sufi</span>,{' '}
                  <span className="text-[#F5F3EF] font-medium">Retro</span>, or{' '}
                  <span className="text-[#F5F3EF] font-medium">Desi Hip-Hop</span>—or leave blank to blend all styles.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep(3);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hidden md:inline-flex px-7 py-3.5 rounded-xl bg-[#E5A93C] text-[#070709] text-sm font-bold uppercase tracking-wider hover:brightness-110 active:scale-[0.98] transition-all items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_10px_30px_rgba(229,169,60,0.2)]"
              >
                <span>Next: Party Phase</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* 1-Tap Mood Quick-Select Pills across Selected Languages */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {[
                {
                  label: '🔥 Party & Dance',
                  matchIds: [
                    'hindi_dance',
                    'punjabi_bhangra',
                    'english_dance',
                    'south_kuthu',
                    'garba_raas',
                  ],
                },
                {
                  label: '❤️ Romantic',
                  matchIds: ['hindi_romantic', 'punjabi_romantic', 'south_melody'],
                },
                {
                  label: '✨ Sufi & Soul',
                  matchIds: ['hindi_sufi', 'punjabi_romantic'],
                },
                {
                  label: '🕺 Retro & Throwback',
                  matchIds: ['hindi_retro', 'english_throwback', 'garba_folk'],
                },
                {
                  label: '🎤 Desi Hip-Hop & Pop',
                  matchIds: ['hindi_hiphop', 'punjabi_hiphop', 'english_hiphop', 'south_anirudh'],
                },
                {
                  label: '🚗 Car Road Trip',
                  matchIds: ['hindi_roadtrip', 'punjabi_roadtrip', 'english_roadtrip'],
                },
              ].map((moodPreset) => {
                const availableInSelectedLangs = step2LanguageConfigs
                  .flatMap((l) => l.genres.map((g) => g.id))
                  .filter((id) => moodPreset.matchIds.includes(id));

                if (availableInSelectedLangs.length === 0) return null;

                const allActive = availableInSelectedLangs.every((id) =>
                  selectedGenres.includes(id)
                );

                return (
                  <button
                    key={moodPreset.label}
                    type="button"
                    onClick={() => {
                      hapticTap();
                      if (allActive) {
                        setSelectedGenres((prev) =>
                          prev.filter((id) => !availableInSelectedLangs.includes(id))
                        );
                      } else {
                        setSelectedGenres((prev) =>
                          Array.from(new Set([...prev, ...availableInSelectedLangs]))
                        );
                      }
                    }}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      allActive
                        ? 'border-[#E5A93C] bg-[#E5A93C] text-[#070709] shadow-[0_6px_20px_rgba(229,169,60,0.25)]'
                        : 'border-white/15 bg-[#0E1016] text-zinc-200 hover:border-[#E5A93C]/60'
                    }`}
                  >
                    {moodPreset.label}
                  </button>
                );
              })}

              {selectedGenres.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setSelectedGenres([]);
                  }}
                  className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-mono-tabular text-zinc-400 hover:text-white border border-white/10 cursor-pointer"
                >
                  Clear ({selectedGenres.length})
                </button>
              )}
            </div>

            {/* Genre Cards Grouped by Selected Language (2-Column Grid on Smartphones) */}
            <div className="mt-7 sm:mt-10 space-y-8 sm:space-y-10">
              {step2LanguageConfigs.map((langConfig) => (
                <div key={langConfig.id} className="pt-5 sm:pt-6 border-t border-white/[0.06] first:border-t-0 first:pt-0">
                  <div className="flex items-center justify-between mb-3.5 sm:mb-4">
                    <h2 className="font-display text-base sm:text-lg font-bold uppercase tracking-wider text-[#E5A93C]">
                      {langConfig.label} Styles
                    </h2>
                    <span className="text-[11px] sm:text-xs font-mono-tabular text-zinc-500">
                      {langConfig.readyCount} tracks
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                    {langConfig.genres.map((genre, gIdx) => {
                      const isSelected = selectedGenres.includes(genre.id);
                      return (
                        <motion.button
                          key={genre.id}
                          type="button"
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.36,
                            delay: gIdx * 0.035,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          whileHover={{ y: -3 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            triggerHaptic(8);
                            toggleGenre(genre.id);
                          }}
                          className={`text-left rounded-2xl p-4 sm:p-6 border transition-colors duration-300 cursor-pointer flex flex-col justify-between min-h-[108px] sm:min-h-[138px] ${
                            isSelected
                              ? 'border-[#E5A93C] bg-[#14151E] shadow-[0_10px_30px_rgba(229,169,60,0.1)]'
                              : 'border-white/[0.08] bg-[#0C0D12] hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-display text-base sm:text-xl font-bold text-[#F5F3EF] tracking-tight leading-snug">
                              {genre.label}
                            </span>
                            <span
                              className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-all duration-300 ${
                                isSelected
                                  ? 'border-[#E5A93C] bg-[#E5A93C] text-[#070709] scale-105'
                                  : 'border-white/15 text-transparent'
                              }`}
                            >
                              <Check className="w-3 h-3 stroke-[2.5]" />
                            </span>
                          </div>

                          <div className="mt-4 sm:mt-6 flex items-center justify-between text-[11px] sm:text-xs font-mono-tabular text-zinc-400">
                            <span>{genre.readyCount} ready</span>
                            {isSelected && <span className="text-[#E5A93C]">Selected</span>}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Smartphone Thumb-Zone Sticky Continue CTA -> Advances to Step 03: Party Phase */}
            <div className="md:hidden fixed bottom-above-ios-tab left-0 right-0 z-30 px-4 pt-2 pb-2 bg-gradient-to-t from-[#070709] via-[#070709]/95 to-transparent pointer-events-none">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(12);
                  setStep(3);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="pointer-events-auto w-full min-h-[52px] rounded-2xl bg-[#E5A93C] text-[#070709] text-sm font-extrabold uppercase tracking-wider shadow-[0_12px_40px_rgba(229,169,60,0.35)] flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>
                  Next: Party Phase{' '}
                  {selectedGenres.length > 0 ? `(${selectedGenres.length} Styles)` : '(All Styles)'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.section>
        )}

        {/* -------------------------------------------------------------------
            STEP 3: WHERE IN THE NIGHT ARE WE?
        ------------------------------------------------------------------- */}
        {step === 3 && (
          <motion.section
            key="step-3"
            initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
            transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-[1280px] mx-auto px-4 sm:px-10 py-6 sm:py-10 pb-24"
          >
            <div className="flex items-center justify-between gap-3 pb-4 sm:pb-6 border-b border-white/[0.07]">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="min-h-[38px] text-xs font-mono-tabular uppercase tracking-wider text-zinc-400 hover:text-[#F5F3EF] inline-flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Sonic Styles</span>
              </button>

              <div className="flex items-center gap-3">
                <span className="text-[11px] sm:text-xs font-mono-tabular text-[#E5A93C]">
                  03 / 04 · NIGHT PHASE
                </span>
                <button
                  type="button"
                  onClick={resetWizard}
                  aria-label="Reset wizard"
                  className="w-9 h-9 rounded-full border border-white/10 hover:border-white/30 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-6 sm:mt-8">
              <h1
                className="font-display font-bold text-[#F5F3EF] tracking-tight"
                style={{ fontSize: 'clamp(1.75rem, 4vw, 3.5rem)' }}
              >
                03. Where in the night are we?
              </h1>
              <p className="text-zinc-400 text-sm sm:text-lg mt-1.5 sm:mt-2">
                Select the current phase of the party to calibrate BPM pacing and hook density.
              </p>
            </div>

            <div className="mt-6 sm:mt-8 grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5">
              {NIGHT_PHASES.map((phase, idx) => {
                const isSelected = nightPhase === phase.id;
                const meta = NIGHT_PHASE_META[phase.id];
                return (
                  <motion.button
                    key={phase.id}
                    type="button"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.42,
                      delay: idx * 0.055,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => {
                      triggerHaptic(10);
                      setNightPhase(phase.id);
                      setStep(4);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`group text-left rounded-2xl p-5 sm:p-8 border transition-colors duration-300 cursor-pointer flex flex-col justify-between min-h-[156px] sm:min-h-[210px] ${
                      isSelected
                        ? 'border-[#E5A93C] bg-[#13141C] shadow-[0_12px_40px_rgba(229,169,60,0.08)]'
                        : 'border-white/[0.08] bg-[#0C0D12] hover:border-[#E5A93C]/60'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-mono-tabular text-[11px] sm:text-xs text-zinc-500">
                          PHASE 0{idx + 1} · {meta.bpmRange}
                        </span>
                        <EnergyBars energy={phase.maxEnergy} />
                      </div>

                      <h2 className="font-display text-xl sm:text-3xl font-bold text-[#F5F3EF] mt-3 sm:mt-4 tracking-tight">
                        {phase.label}
                      </h2>
                      <p className="text-zinc-400 text-xs sm:text-base mt-1.5 sm:mt-2">
                        {phase.description}
                      </p>
                    </div>

                    <div className="mt-4 sm:mt-6 pt-3.5 sm:pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
                      <span className="truncate">{meta.cueStyle}</span>
                      <span className="text-[#E5A93C] font-medium inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform duration-300 shrink-0 ml-2">
                        Select <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.section>
        )}

        {/* -------------------------------------------------------------------
            STEP 4: HOW MANY PEOPLE?
        ------------------------------------------------------------------- */}
        {step === 4 && (
          <motion.section
            key="step-4"
            initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
            transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-[1280px] mx-auto px-4 sm:px-10 py-6 sm:py-10 pb-24"
          >
            <div className="flex items-center justify-between gap-3 pb-4 sm:pb-6 border-b border-white/[0.07]">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="min-h-[38px] text-xs font-mono-tabular uppercase tracking-wider text-zinc-400 hover:text-[#F5F3EF] inline-flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Night Phase</span>
              </button>

              <div className="flex items-center gap-3">
                <span className="text-[11px] sm:text-xs font-mono-tabular text-[#E5A93C]">
                  04 / 04 · ROOM SIZE
                </span>
                <button
                  type="button"
                  onClick={resetWizard}
                  aria-label="Reset wizard"
                  className="w-9 h-9 rounded-full border border-white/10 hover:border-white/30 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-6 sm:mt-8">
              <h1
                className="font-display font-bold text-[#F5F3EF] tracking-tight"
                style={{ fontSize: 'clamp(1.75rem, 4vw, 3.5rem)' }}
              >
                04. How many people are in the party?
              </h1>
              <p className="text-zinc-400 text-sm sm:text-lg mt-1.5 sm:mt-2">
                Final step. We tune vocal presence and hook cut length to match your crowd density.
              </p>
            </div>

            <div className="mt-6 sm:mt-8 grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-5">
              {CROWD_SIZES.map((crowd, idx) => {
                const isSelected = crowdSize === crowd.id;
                return (
                  <motion.button
                    key={crowd.id}
                    type="button"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.42,
                      delay: idx * 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => {
                      triggerHaptic(12);
                      setCrowdSize(crowd.id);
                      buildAndOpenSet(selectedLanguages, selectedGenres, nightPhase, crowd.id);
                    }}
                    className={`group text-left rounded-2xl p-5 sm:p-8 border transition-colors duration-300 cursor-pointer flex flex-col justify-between min-h-[148px] sm:min-h-[220px] ${
                      isSelected
                        ? 'border-[#E5A93C] bg-[#13141C] shadow-[0_12px_40px_rgba(229,169,60,0.08)]'
                        : 'border-white/[0.08] bg-[#0C0D12] hover:border-[#E5A93C]'
                    }`}
                  >
                    <div>
                      <span className="font-mono-tabular text-[11px] sm:text-xs text-zinc-500">
                        ROOM SCALE 0{idx + 1}
                      </span>
                      <div className="font-display text-3xl sm:text-5xl font-extrabold text-[#F5F3EF] mt-1.5 sm:mt-3 tabular-nums">
                        {crowd.label}
                      </div>
                      <p className="text-zinc-400 text-xs sm:text-base mt-1.5 sm:mt-3">
                        {crowd.description}
                      </p>
                    </div>

                    <div className="mt-4 sm:mt-8 pt-3.5 sm:pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#E5A93C] font-medium">
                      <span>Generate Tonight&apos;s Set</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.section>
        )}

        {/* -------------------------------------------------------------------
            STEP 5: TONIGHT'S SET — PLAYLIST APPROVAL, SHUFFLE, SKIP & LIVE HOOK DECK
        ------------------------------------------------------------------- */}
        {step === 'playlist' && (
          <motion.section
            key="step-playlist"
            initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
            transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-[1280px] mx-auto px-3.5 sm:px-10 py-4 sm:py-10 pb-24"
          >
            {/* Top Sub-bar showing all 4 Curation Choices (Languages · Music Styles · Party Phase · Crowd Size) */}
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 pb-3 sm:pb-6 border-b border-white/[0.07]">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] font-medium text-zinc-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Sliders className="w-3 h-3 text-[#E5A93C]" />
                  <span>01. {selectedLanguages.map((l) => l.toUpperCase()).join(' + ')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] font-medium text-zinc-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>
                    02. {selectedGenres.length > 0 ? `${selectedGenres.length} Styles` : 'All Styles'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] font-medium text-[#E5A93C] inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>03. {activePhaseLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] font-medium text-zinc-300 inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>04. {activeCrowdLabel} Guests</span>
                </button>
              </div>
            </div>

            {/* Top Primary Slot: "Start Playing Mix" CTA OR Clean Live Player Console */}
            {!isApprovedAndPlaying ? (
              <div className="mt-4 sm:mt-6">
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={handleApproveAndPlay}
                  className="w-full min-h-[52px] py-3.5 sm:py-4.5 px-6 sm:px-8 rounded-2xl bg-[#E5A93C] text-[#070709] font-display text-base sm:text-xl font-extrabold uppercase tracking-wider hover:brightness-110 transition-all duration-150 cursor-pointer shadow-[0_15px_50px_rgba(229,169,60,0.35)] flex items-center justify-center gap-3"
                >
                  <Play className="w-5 h-5 fill-[#070709]" />
                  <span>Start Playing Mix</span>
                </motion.button>
              </div>
            ) : (
              currentTrack && (
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  onTouchStart={handleDeckTouchStart}
                  onTouchEnd={handleDeckTouchEnd}
                  className="mt-4 sm:mt-6 rounded-[24px] border ios-material p-4 sm:p-7 relative overflow-hidden transition-all duration-700"
                  style={{
                    borderColor: `rgba(${chameleonTheme.primaryRgb}, 0.45)`,
                    boxShadow: isPlaying
                      ? `0 24px 80px -12px rgba(${chameleonTheme.primaryRgb}, 0.25), 0 20px 70px rgba(0,0,0,0.8)`
                      : '0 20px 70px rgba(0,0,0,0.75)',
                  }}
                >
                  {/* Persistent Chameleon Ambient Wash Across Master Console */}
                  <div
                    className="pointer-events-none absolute inset-0 transition-all duration-1000"
                    style={{
                      opacity: isPlaying ? 0.28 : 0.14,
                      background: `radial-gradient(65% 90% at 18% 50%, rgba(${chameleonTheme.primaryRgb}, 0.35) 0%, rgba(${chameleonTheme.secondaryRgb}, 0.14) 48%, rgba(14, 16, 22, 0) 100%)`,
                    }}
                  />

                  <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 items-stretch lg:items-center justify-between relative z-10">
                    {/* Left: Active Track Title, Apple Music Artwork Thumbnail, Scrubber & Controls */}
                    <div className="flex-1 min-w-0">
                      {/* Top Status Row (Simple & Friendly on iPhones, Detailed on Desktop) */}
                      <div
                        className="flex items-center justify-between gap-2 text-xs font-medium transition-colors duration-700"
                        style={{ color: chameleonTheme.primaryHex }}
                      >
                        <div className="flex items-center gap-2 min-w-0 truncate">
                          <Disc3
                            className={`w-4 h-4 shrink-0 ${isPlaying ? 'animate-spin' : ''}`}
                          />
                          <span className="sm:hidden truncate font-semibold">
                            {isPlaying ? 'Playing Chorus Hook' : 'Paused'} · Song{' '}
                            {currentTrackIndex + 1} of {playlist.length}
                          </span>
                          <span className="hidden sm:inline font-mono-tabular uppercase tracking-wider truncate">
                            {lastActionLabel} · #{String(currentTrackIndex + 1).padStart(2, '0')}/
                            {String(playlist.length).padStart(2, '0')} · {currentTrack.bpm} BPM
                          </span>
                        </div>

                        <div className="sm:hidden flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              hapticTap();
                              const opened = partySynth.triggerAirPlayPicker();
                              if (!opened) {
                                showToast(
                                  'AirPlay & Bluetooth: Use iPhone Control Center to switch speaker'
                                );
                              }
                            }}
                            aria-label="AirPlay & Bluetooth Audio"
                            className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-[#E5A93C] active:scale-95 transition-transform cursor-pointer"
                            title="AirPlay & Bluetooth Audio"
                          >
                            <Airplay className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              hapticTap();
                              setIsNowPlayingSheetOpen(true);
                            }}
                            className="min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/10 text-xs font-semibold text-zinc-100 inline-flex items-center gap-1 shrink-0 active:scale-95 transition-transform cursor-pointer"
                          >
                            <span>Full Player</span>
                            <ChevronUp className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Song Title, Artist & Apple Music-Style 56x56pt Rounded-Square Artwork Thumbnail */}
                      <div
                        onClick={() => {
                          if (window.innerWidth < 640) {
                            hapticTap();
                            setIsNowPlayingSheetOpen(true);
                          }
                        }}
                        className="mt-2 flex items-center gap-3.5 cursor-pointer sm:cursor-default"
                      >
                        {/* iPhone Apple Music 56x56pt Rounded-Square Artwork Thumbnail */}
                        <div
                          className="sm:hidden w-14 h-14 rounded-2xl overflow-hidden border border-white/15 bg-[#070709] shrink-0 relative flex items-center justify-center shadow-lg"
                          style={{
                            boxShadow: isPlaying
                              ? `0 8px 24px rgba(${chameleonTheme.primaryRgb}, 0.32)`
                              : undefined,
                          }}
                        >
                          {currentArtworkUrl ? (
                            <img
                              src={currentArtworkUrl}
                              alt={currentTrack.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div
                              className={`w-10 h-10 rounded-full border-2 border-[#E5A93C]/50 flex items-center justify-center ${
                                isPlaying ? 'vinyl-platter-spin' : ''
                              }`}
                            >
                              <div className="w-3.5 h-3.5 rounded-full bg-[#E5A93C]" />
                            </div>
                          )}
                        </div>

                        <div className="overflow-hidden min-w-0 flex-1">
                          <AnimatePresence mode="wait" custom={transitionDirection}>
                            <motion.div
                              key={currentTrack.id}
                              initial={{
                                opacity: 0,
                                x: transitionDirection * 28,
                                scale: 0.98,
                              }}
                              animate={{
                                opacity: 1,
                                x: 0,
                                scale: 1,
                              }}
                              exit={{
                                opacity: 0,
                                x: transitionDirection * -28,
                                scale: 0.98,
                              }}
                              transition={{
                                duration: 0.22,
                                ease: [0.16, 1, 0.3, 1],
                              }}
                            >
                              <h2 className="font-display text-lg sm:text-4xl font-extrabold text-[#F5F3EF] tracking-tight truncate">
                                {currentTrack.title}
                              </h2>
                              <p className="text-zinc-300 text-xs sm:text-base truncate mt-0.5">
                                {currentTrack.artists}
                              </p>
                            </motion.div>
                          </AnimatePresence>
                        </div>
                      </div>

                      {/* NATIVE iOS APPLE MUSIC-STYLE TOUCH SCRUBBER BAR (< 640px, 44pt Touch Target) */}
                      <div className="sm:hidden mt-2.5">
                        {(() => {
                          const hookDur = Math.max(
                            15,
                            currentTrack.hookEndSec - currentTrack.hookStartSec
                          );
                          const progressPct = Math.min(
                            100,
                            Math.max(0, (hookElapsedSec / hookDur) * 100)
                          );
                          return (
                            <div>
                              <div
                                role="slider"
                                aria-label="Seek within chorus hook"
                                aria-valuemin={0}
                                aria-valuemax={hookDur}
                                aria-valuenow={hookElapsedSec}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const ratio = Math.max(
                                    0,
                                    Math.min(1, (e.clientX - rect.left) / rect.width)
                                  );
                                  const nextSec = Math.round(ratio * hookDur);
                                  hapticTap();
                                  setHookElapsedSec(nextSec);
                                  partySynth.seekTo(nextSec);
                                }}
                                className="h-9 flex items-center cursor-pointer group touch-none"
                              >
                                <div className="w-full h-2 group-active:h-3 bg-white/15 rounded-full overflow-hidden relative transition-all">
                                  <div
                                    className="h-full rounded-full transition-all duration-200"
                                    style={{
                                      width: `${progressPct}%`,
                                      backgroundColor: chameleonTheme.primaryHex,
                                      boxShadow: `0 0 12px rgba(${chameleonTheme.primaryRgb}, 0.7)`,
                                    }}
                                  />
                                </div>
                              </div>
                              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-zinc-400 -mt-1">
                                <span>{formatSeconds(hookElapsedSec)}</span>
                                <span className="text-zinc-400">Best Chorus Part</span>
                                <span>{formatSeconds(hookDur)}</span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      {/* DESKTOP 60-Bar Studio Waveform Scrubber (>= 640px) */}
                      <div className="hidden sm:block">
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
                          onSeek={(targetSec) => {
                            setHookElapsedSec(targetSec);
                            partySynth.seekTo(targetSec);
                            setLastActionLabel(
                              targetSec === 0
                                ? 'REPLAYED CHORUS DROP'
                                : `SCRUBBED TO +${targetSec}S`
                            );
                            setTransitionCount((c) => c + 1);
                          }}
                        />
                      </div>

                      {/* Transport Buttons: 3 Clean Unmistakable Buttons on Phones, Full Deck on Desktop */}
                      <div className="mt-3.5 sm:mt-6 flex items-center gap-2 sm:gap-2.5">
                        <motion.button
                          whileTap={{ scale: 0.92 }}
                          type="button"
                          onClick={handleSkipPrev}
                          className="h-11 px-3.5 sm:w-10 sm:h-10 sm:px-0 rounded-xl border border-white/10 hover:border-white/30 bg-white/[0.03] flex items-center justify-center text-zinc-200 hover:text-white transition-colors cursor-pointer shrink-0"
                          aria-label="Previous song"
                        >
                          <SkipBack className="w-4 h-4" />
                        </motion.button>

                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          type="button"
                          onClick={handleTogglePlayPause}
                          style={{
                            backgroundColor: chameleonTheme.primaryHex,
                            boxShadow: isPlaying
                              ? `0 0 24px rgba(${chameleonTheme.primaryRgb}, 0.4)`
                              : 'none',
                          }}
                          className="flex-1 sm:flex-initial justify-center px-5 sm:px-6 h-11 sm:h-10 rounded-xl text-[#070709] text-xs sm:text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-2 hover:brightness-110 transition-all duration-500 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {isPlaying ? (
                            <>
                              <Pause className="w-4 h-4 fill-[#070709]" />
                              <span>Pause</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-4 h-4 fill-[#070709]" />
                              <span>Play</span>
                            </>
                          )}
                        </motion.button>

                        <motion.button
                          whileTap={{ scale: 0.93 }}
                          type="button"
                          onClick={handleSkipNext}
                          className="h-11 px-4 sm:h-10 rounded-xl border border-white/15 hover:border-[#E5A93C] bg-white/[0.03] text-xs font-semibold uppercase tracking-wider text-[#F5F3EF] hover:text-[#E5A93C] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <span>Next</span>
                          <SkipForward className="w-4 h-4" />
                        </motion.button>

                        {/* ❤️ 1-Tap Like Hook Button inside Live Player Console */}
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          type="button"
                          onClick={(e) => handleToggleLikeTrack(currentTrack, e)}
                          aria-label={
                            likedTrackIds.has(currentTrack.id)
                              ? 'Remove from Liked Hooks'
                              : 'Save to Liked Hooks'
                          }
                          title="Save to your Liked Hooks"
                          className={`w-11 h-11 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                            likedTrackIds.has(currentTrack.id)
                              ? 'border-rose-500/50 bg-rose-500/15 text-rose-400'
                              : 'border-white/10 hover:border-rose-400/40 bg-white/[0.03] text-zinc-300 hover:text-rose-400'
                          }`}
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              likedTrackIds.has(currentTrack.id) ? 'fill-rose-400 text-rose-400' : ''
                            }`}
                          />
                        </motion.button>

                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic(8);
                            setAudioMode((m) => (m === 'stream' ? 'synth' : 'stream'));
                          }}
                          className="hidden sm:flex px-3.5 h-10 rounded-xl border border-white/10 hover:border-white/25 text-xs font-mono-tabular uppercase tracking-wider text-zinc-300 items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                          title="Switch between Apple Music 256kbps AAC Hook Stream and Offline Club Synthesizer"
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

                        <button
                          type="button"
                          onClick={() => setIsMuted((m) => !m)}
                          className="hidden sm:flex w-10 h-10 rounded-xl border border-white/10 hover:border-white/25 items-center justify-center text-zinc-400 hover:text-white cursor-pointer shrink-0"
                          aria-label={isMuted ? 'Unmute' : 'Mute'}
                        >
                          {isMuted ? (
                            <VolumeX className="w-4 h-4 text-amber-400" />
                          ) : (
                            <Volume2 className="w-4 h-4 text-[#E5A93C]" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Right: Zero-Video Pure Audio Rotary Platter & 24-Band Spectrum Visualizer (Desktop/Tablet) */}
                    <div className="hidden sm:block shrink-0">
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
                    </div>
                  </div>
                </motion.div>
              )
            )}

            {/* ===============================================================
                SMARTPHONE 3-BUTTON ACTION BAR + COLLAPSIBLE "TUNE VIBE" DRAWER
                Replaces 11 crowded buttons on phones with 3 effortless buttons!
            =============================================================== */}
            <div className="sm:hidden mt-4">
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={handleEmergencyPeakDrop}
                  className="min-h-[42px] px-2.5 py-2 rounded-xl bg-[#E5A93C] text-[#070709] text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-1 shadow-[0_0_20px_rgba(229,169,60,0.3)] active:scale-95 transition-transform cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 fill-[#070709] shrink-0" />
                  <span>Banger</span>
                </button>

                <button
                  type="button"
                  onClick={handleFreshSet}
                  className="min-h-[42px] px-2.5 py-2 rounded-xl border border-[#E5A93C]/40 bg-[#E5A93C]/10 text-[11px] font-bold uppercase tracking-wider text-[#E5A93C] flex items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer"
                  title="Deal 20 fresh unplayed songs matching your vibe"
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                  <span>Fresh 20</span>
                </button>

                <button
                  type="button"
                  onClick={handleShufflePlaylist}
                  className="min-h-[42px] px-2.5 py-2 rounded-xl border border-white/15 bg-[#0E1016] text-[11px] font-semibold uppercase tracking-wider text-[#F5F3EF] flex items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
                  <span>Shuffle</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setIsMobileTuneOpen((v) => !v);
                  }}
                  className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-[11px] font-semibold uppercase tracking-wider flex items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer ${
                    isMobileTuneOpen
                      ? 'border-[#E5A93C] bg-[#E5A93C]/15 text-[#E5A93C]'
                      : 'border-white/15 bg-[#0E1016] text-zinc-300'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
                  <span>Tune</span>
                </button>
              </div>

              {/* Collapsible "Tune Vibe & Options" Drawer on Smartphones */}
              <AnimatePresence>
                {isMobileTuneOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2.5 p-3.5 rounded-2xl bg-[#0E1016] border border-white/10 space-y-3">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                          Switch Party Phase
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {NIGHT_PHASES.map((phase) => (
                            <button
                              key={phase.id}
                              type="button"
                              onClick={() => {
                                hapticTap();
                                setNightPhase(phase.id);
                                const nextGenres =
                                  phase.id === 'road_trip'
                                    ? ['hindi_roadtrip', 'punjabi_roadtrip', 'english_roadtrip']
                                    : selectedGenres;
                                const updated = generatePartySet(
                                  selectedLanguages,
                                  nextGenres,
                                  phase.id,
                                  crowdSize
                                );
                                setPlaylist(
                                  updated.tracks.filter((t) => !blockedIdSet.has(t.id))
                                );
                                setPoolStats({
                                  totalPoolSongs: updated.totalPoolSongs,
                                  totalPoolMinutes: updated.totalPoolMinutes,
                                });
                                setCurrentTrackIndex(0);
                              }}
                              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                                nightPhase === phase.id
                                  ? 'bg-[#E5A93C] text-[#070709] font-bold'
                                  : 'bg-white/[0.04] text-zinc-300'
                              }`}
                            >
                              {phase.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* ⏱️ Hook Cut Length Selector (30s Quick / 45s Standard / 60s Extended) */}
                      <div className="pt-2.5 border-t border-white/[0.07]">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                          Chorus Hook Cut Length
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { id: 'quick' as HookLengthMode, label: '30s Quick' },
                            { id: 'standard' as HookLengthMode, label: '45s Standard' },
                            { id: 'extended' as HookLengthMode, label: '60s Full Vibe' },
                          ].map((mode) => (
                            <button
                              key={mode.id}
                              type="button"
                              onClick={() => {
                                hapticTap();
                                setHookLengthMode(mode.id);
                                showToast(`Hook Cut Length: ${mode.label}`);
                              }}
                              className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                                hookLengthMode === mode.id
                                  ? 'border-[#E5A93C] bg-[#E5A93C] text-[#070709]'
                                  : 'border-white/10 bg-white/[0.03] text-zinc-300'
                              }`}
                            >
                              {mode.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-white/[0.07] flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleLaunchRoadTripMix}
                          className="px-3 py-1.5 rounded-xl border border-[#E5A93C]/40 bg-[#E5A93C]/10 text-xs font-semibold text-[#E5A93C] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Car className="w-3.5 h-3.5" />
                          <span>Car Road Trip Mix</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShareMix()}
                          className="px-3 py-1.5 rounded-xl border border-[#E5A93C]/40 bg-[#E5A93C]/10 text-xs font-semibold text-[#E5A93C] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share Mix (WhatsApp)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            hapticTap();
                            setIsSavedMixesOpen(true);
                          }}
                          className="px-3 py-1.5 rounded-xl border border-white/15 bg-white/[0.04] text-xs font-medium text-[#F5F3EF] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Bookmark className="w-3.5 h-3.5 text-[#E5A93C]" />
                          <span>Saved &amp; Stats ({savedMixes.length})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            hapticTap();
                            setKeepScreenAwake((v) => {
                              const next = !v;
                              showToast(
                                next
                                  ? 'Keep Screen Awake: ON (Car & Party Mode)'
                                  : 'Keep Screen Awake: OFF'
                              );
                              return next;
                            });
                          }}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                            keepScreenAwake
                              ? 'border-[#E5A93C]/40 bg-[#E5A93C]/10 text-[#E5A93C]'
                              : 'border-white/10 bg-white/[0.04] text-zinc-400'
                          }`}
                        >
                          <Sun className="w-3.5 h-3.5" />
                          <span>Screen Awake: {keepScreenAwake ? 'ON' : 'OFF'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleOptimizeBpmOrder}
                          className="px-3 py-1.5 rounded-xl border border-white/10 bg-white/[0.04] text-xs font-medium text-zinc-200 cursor-pointer"
                        >
                          Smooth BPM Order
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowTransitions((v) => !v)}
                          className="px-3 py-1.5 rounded-xl border border-white/10 bg-white/[0.04] text-xs font-medium text-zinc-200 cursor-pointer"
                        >
                          {showTransitions ? 'Hide DJ Transitions' : 'Show DJ Transitions'}
                        </button>

                        <PWAInstallButton
                          onOpenInstallGuide={() => setIsMobileModalOpen(true)}
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* DESKTOP Set Header, Action Toolbar & Night Phase Bar (Hidden on Smartphones to keep phones clean) */}
            <div className="hidden sm:flex mt-7 flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#E5A93C]">
                  {isApprovedAndPlaying
                    ? 'LIVE HOOK SEQUENCE · ACTIVE ROOM SET'
                    : 'CURATED HOOK SEQUENCE · READY FOR APPROVAL'}
                </p>
                <h1
                  className="font-display font-extrabold text-[#F5F3EF] tracking-tight mt-1"
                  style={{ fontSize: 'clamp(1.85rem, 4.5vw, 3.75rem)' }}
                >
                  Tonight&apos;s Set
                </h1>
                <p className="text-zinc-400 text-base mt-2 font-mono-tabular">
                  {poolStats.totalPoolSongs} songs · ~{poolStats.totalPoolMinutes} mins with hook cuts
                </p>
              </div>

              <div className="flex items-center gap-3 flex-wrap shrink-0 max-w-full">
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  type="button"
                  onClick={handleEmergencyPeakDrop}
                  className="min-h-[38px] px-4 py-2 rounded-xl bg-[#E5A93C] text-[#070709] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 shadow-[0_0_24px_rgba(229,169,60,0.35)] hover:brightness-110 transition-all cursor-pointer whitespace-nowrap shrink-0"
                  title="Emergency Banger: Immediately drop a 9–10/10 energy crowd-pleaser in your selected languages"
                >
                  <Zap className="w-3.5 h-3.5 fill-[#070709]" />
                  <span>Peak Drop</span>
                </motion.button>

                <button
                  type="button"
                  onClick={handleFreshSet}
                  className="min-h-[38px] px-4 py-2 rounded-xl border border-[#E5A93C]/50 hover:border-[#E5A93C] bg-[#E5A93C]/10 text-xs font-semibold uppercase tracking-wider text-[#E5A93C] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title="Deal 20 fresh unplayed songs matching your selected Languages, Styles, Phase & Crowd"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Fresh 20 Songs</span>
                </button>

                <button
                  type="button"
                  onClick={handleLaunchRoadTripMix}
                  className={`min-h-[38px] px-4 py-2 rounded-xl border text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    nightPhase === 'road_trip'
                      ? 'border-[#E5A93C] bg-[#E5A93C]/20 text-[#E5A93C]'
                      : 'border-white/15 hover:border-[#E5A93C] bg-[#0E1016] text-[#F5F3EF] hover:text-[#E5A93C]'
                  }`}
                  title="Load Hindi, Punjabi & English Car Road Trip Mix"
                >
                  <Car className="w-3.5 h-3.5 text-[#E5A93C]" />
                  <span>Road Trip Mix</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleShareMix()}
                  className="min-h-[38px] px-4 py-2 rounded-xl border border-[#E5A93C]/40 hover:border-[#E5A93C] bg-[#0E1016] text-xs font-semibold uppercase tracking-wider text-[#E5A93C] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title="Share this mix on WhatsApp or copy deep link"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share Mix</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsSavedMixesOpen(true)}
                  className="min-h-[38px] px-4 py-2 rounded-xl border border-white/15 hover:border-[#E5A93C] bg-[#0E1016] text-xs font-semibold uppercase tracking-wider text-[#F5F3EF] hover:text-[#E5A93C] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Bookmark className="w-3.5 h-3.5 text-[#E5A93C]" />
                  <span>Save Mix</span>
                </button>

                <button
                  type="button"
                  onClick={handleOptimizeBpmOrder}
                  className="min-h-[38px] px-4 py-2 rounded-xl border border-[#E5A93C]/40 hover:border-[#E5A93C] bg-[#12141E] text-xs font-semibold uppercase tracking-wider text-[#E5A93C] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>BPM Sort</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    setShowTransitions((v) => !v);
                  }}
                  className={`min-h-[38px] px-4 py-2 rounded-xl border text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    showTransitions
                      ? 'border-white/20 bg-white/[0.06] text-[#F5F3EF]'
                      : 'border-white/10 bg-[#0E1016] text-zinc-400 hover:text-white'
                  }`}
                >
                  <span>Mix Map: {showTransitions ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShufflePlaylist}
                  className="min-h-[38px] px-4 py-2 rounded-xl border border-white/10 hover:border-[#E5A93C] bg-[#0E1016] text-xs font-semibold uppercase tracking-wider text-[#F5F3EF] hover:text-[#E5A93C] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Shuffle className="w-4 h-4" />
                  <span>Shuffle</span>
                </button>

                <button
                  type="button"
                  onClick={handleSkipNext}
                  className="min-h-[38px] px-4 py-2 rounded-xl border border-white/10 hover:border-[#E5A93C] bg-[#0E1016] text-xs font-semibold uppercase tracking-wider text-[#F5F3EF] hover:text-[#E5A93C] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <SkipForward className="w-4 h-4" />
                  <span>Skip</span>
                </button>

                {skippedTracks.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRestoreSkipped}
                    className="min-h-[38px] px-4 py-2 rounded-xl border border-white/10 hover:border-white/30 bg-[#0E1016] text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Undo ({skippedTracks.length})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Desktop Night Phase Quick-Switch Bar */}
            <div className="hidden sm:flex mt-6 items-center gap-1.5 p-1.5 bg-[#0D0E13] border border-white/[0.06] rounded-xl w-fit max-w-full overflow-x-auto no-scrollbar">
              {NIGHT_PHASES.map((phase) => (
                <button
                  key={phase.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    setNightPhase(phase.id);
                    const updated = generatePartySet(
                      selectedLanguages,
                      selectedGenres,
                      phase.id,
                      crowdSize
                    );
                    setPlaylist(updated.tracks);
                    setPoolStats({
                      totalPoolSongs: updated.totalPoolSongs,
                      totalPoolMinutes: updated.totalPoolMinutes,
                    });
                    setCurrentTrackIndex(0);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    nightPhase === phase.id
                      ? 'bg-[#E5A93C] text-[#070709] font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {phase.label}
                </button>
              ))}
            </div>

            {/* Live Apple Music Search & Auto-Sync Trending Crate */}
            <LiveMusicCrateBar
              selectedLanguages={selectedLanguages}
              selectedGenres={selectedGenres}
              nightPhase={nightPhase}
              playlist={playlist}
              chameleonTheme={chameleonTheme}
              onAddTrackToSet={handleAddTrackToSet}
              onBlendTrendingBatch={handleBlendTrendingBatch}
            />

            {/* Simple Playlist Header on Smartphones */}
            <div className="sm:hidden mt-4 flex items-center justify-between px-1">
              <span className="font-display text-sm font-bold text-[#F5F3EF]">
                Up Next ({playlist.length} Songs)
              </span>
              <span className="text-[11px] text-zinc-400">
                Tap any song to play · Swipe to edit
              </span>
            </div>

            {/* Track List Table (Native 60fps Smartphone Touch Swipe Gestures + Desktop Drag) */}
            <div className="mt-2 sm:mt-8 rounded-2xl border border-white/[0.07] bg-[#0B0C10] divide-y divide-white/[0.05] overflow-hidden">
              {playlist.map((track, idx) => {
                const isCurrent = isApprovedAndPlaying && idx === currentTrackIndex;
                const nextTrack = idx < playlist.length - 1 ? playlist[idx + 1] : null;
                return (
                  <React.Fragment key={track.id}>
                    <SwipeableTrackRow
                      track={track}
                      idx={idx}
                      totalTracks={playlist.length}
                      isCurrent={isCurrent}
                      isPlaying={isPlaying}
                      isLiked={likedTrackIds.has(track.id)}
                      chameleonTheme={chameleonTheme}
                      onSelectTrack={(selectedIdx) => {
                        partySynth.unlockMobileAudio();
                        setTransitionDirection(selectedIdx >= currentTrackIndex ? 1 : -1);
                        setTransitionCount((c) => c + 1);
                        setLastActionLabel('TRACK SELECTED · HOOK DROPPED');
                        setCurrentTrackIndex(selectedIdx);
                        setIsApprovedAndPlaying(true);
                        setIsPlaying(true);
                      }}
                      onPlayNext={handlePlayNext}
                      onRemoveTrack={handleRemoveTrack}
                      onToggleLike={handleToggleLikeTrack}
                      onMoveTrack={moveTrack}
                      onDragStart={(dragIdx) => setDraggedIdx(dragIdx)}
                      onDropAt={(dropIdx) => {
                        if (draggedIdx === null || draggedIdx === dropIdx) return;
                        const copy = [...playlist];
                        const [moved] = copy.splice(draggedIdx, 1);
                        copy.splice(dropIdx, 0, moved);
                        setPlaylist(copy);
                        setDraggedIdx(null);
                      }}
                    />

                    {/* Visual Inter-Track Transition Preview Connector */}
                    {showTransitions && nextTrack && (
                      <TransitionPreviewConnector
                        outgoingTrack={track}
                        incomingTrack={nextTrack}
                        outgoingIndex={idx}
                        isActiveTransition={isCurrent}
                        isAuditioningThisTransition={auditioningTransitionIdx === idx}
                        chameleonTheme={chameleonTheme}
                        onAuditionTransition={handleAuditionTransition}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Floating 4-Second Undo / Block Action Toast Banner */}
            <AnimatePresence>
              {toastBanner && (
                <motion.div
                  key="undo-toast"
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 16, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="fixed bottom-20 sm:bottom-24 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-2xl bg-[#161822]/95 backdrop-blur-xl border border-white/15 shadow-[0_16px_40px_rgba(0,0,0,0.85)] flex items-center gap-2.5 max-w-[94vw]"
                >
                  <span className="text-xs font-medium text-[#F5F3EF] truncate">
                    {toastBanner.message}
                  </span>
                  {toastBanner.canUndo && skippedTracks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        handleRestoreSkipped();
                        setToastBanner(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#E5A93C] text-[#070709] text-[11px] font-mono-tabular font-bold uppercase tracking-wider shrink-0 cursor-pointer active:scale-95 transition-transform"
                    >
                      Undo
                    </button>
                  )}
                  {toastBanner.canBlock && skippedTracks.length > 0 && (
                    <button
                      type="button"
                      onClick={handleBlockLastSkipped}
                      className="px-2.5 py-1 rounded-lg border border-rose-500/40 bg-rose-500/15 text-rose-300 text-[11px] font-mono-tabular font-semibold uppercase tracking-wider inline-flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-transform"
                      title="Never suggest this song again"
                    >
                      <Ban className="w-3 h-3" />
                      <span>Never Play</span>
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Expandable Full-Screen Now Playing Bottom Sheet for Smartphones (< 640px) */}
            {currentTrack && (
              <NowPlayingSheet
                isOpen={isNowPlayingSheetOpen}
                onClose={() => setIsNowPlayingSheetOpen(false)}
                currentTrack={currentTrack}
                nextTrack={
                  playlist.length > 1
                    ? playlist[(currentTrackIndex + 1) % playlist.length]
                    : null
                }
                currentTrackIndex={currentTrackIndex}
                totalTracks={playlist.length}
                isPlaying={isPlaying}
                isMuted={isMuted}
                hookElapsedSec={hookElapsedSec}
                audioMode={audioMode}
                resolvedSource={resolvedSource}
                currentArtworkUrl={currentArtworkUrl}
                transitionCount={transitionCount}
                lastActionLabel={lastActionLabel}
                chameleonTheme={chameleonTheme}
                onTogglePlayPause={handleTogglePlayPause}
                onSkipNext={handleSkipNext}
                onSkipPrev={handleSkipPrev}
                onShuffle={handleShufflePlaylist}
                onToggleMute={() => setIsMuted((m) => !m)}
                onToggleAudioMode={() =>
                  setAudioMode((m) => (m === 'stream' ? 'synth' : 'stream'))
                }
                onSeek={(targetSec) => {
                  setHookElapsedSec(targetSec);
                  partySynth.seekTo(targetSec);
                  setLastActionLabel(
                    targetSec === 0
                      ? 'REPLAYED CHORUS DROP'
                      : `SCRUBBED TO +${targetSec}S`
                  );
                  setTransitionCount((c) => c + 1);
                }}
                onAuditionNextMix={() => {
                  if (currentTrackIndex < playlist.length - 1) {
                    handleAuditionTransition(currentTrackIndex, 3.5);
                  } else {
                    handleSkipNext();
                  }
                }}
                onEmergencyPeakDrop={handleEmergencyPeakDrop}
              />
            )}
          </motion.section>
        )}
        </AnimatePresence>
      </main>

      {/* =====================================================================
          CREATOR & CUSTOM APP DEVELOPMENT FOOTER (TANMAY AGARWAL)
      ===================================================================== */}
      <footer
        className={`relative z-10 border-t border-white/[0.07] bg-[#060608]/90 backdrop-blur-md transition-all duration-700 ${
          step === 'playlist' ? 'pb-28 sm:pb-32' : 'pb-safe'
        }`}
      >
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2.5 text-xs font-mono-tabular uppercase tracking-widest text-zinc-500">
              <span className="text-[#F5F3EF] font-semibold">NOCTURN</span>
              <span aria-hidden="true">·</span>
              <span>PRIVATE ROOM SOUND &amp; HOOK ENGINE</span>
            </div>
            <p className="text-sm sm:text-base text-zinc-300 mt-1.5">
              Made by{' '}
              <span className="font-display font-bold text-[#F5F3EF] tracking-tight">
                Tanmay Agarwal
              </span>{' '}
              <span className="text-zinc-500 font-mono-tabular text-xs ml-1.5">
                · Want a custom app built for you? Get in touch:
              </span>
            </p>
          </div>

          <motion.a
            whileHover={{ y: -2, scale: 1.01 }}
            whileTap={{ scale: 0.97 }}
            href="mailto:agarwaltanmay7@gmail.com?subject=Custom%20App%20Development%20Inquiry%20%E2%80%94%20Tanmay%20Agarwal&body=Hi%20Tanmay%2C%0A%0AI%20saw%20your%20work%20on%20NOCTURN%20and%20would%20love%20to%20discuss%20building%20an%20app%20together."
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#12141C] hover:bg-[#E5A93C] text-[#F5F3EF] hover:text-[#070709] border border-[#E5A93C]/45 hover:border-[#E5A93C] text-xs sm:text-sm font-mono-tabular font-semibold inline-flex items-center gap-2.5 transition-all duration-300 shadow-[0_8px_30px_rgba(229,169,60,0.12)] cursor-pointer shrink-0 group"
          >
            <Mail className="w-4 h-4 text-[#E5A93C] group-hover:text-[#070709] transition-colors" />
            <span>agarwaltanmay7@gmail.com</span>
            <ArrowUpRight className="w-4 h-4 text-zinc-400 group-hover:text-[#070709] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </motion.a>
        </div>
      </footer>

      {/* Modals */}
      <SongListsModal
        isOpen={isSongListsOpen}
        onClose={() => setIsSongListsOpen(false)}
        onSelectLanguageAndStart={(lang) => {
          setSelectedLanguages([lang]);
          setStep(2);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onAddTrackToSet={handleAddTrackToSet}
      />

      <SignInModal
        isOpen={isSignInOpen}
        onClose={() => setIsSignInOpen(false)}
        userEmail={userEmail}
        onSignIn={(email) => {
          setUserEmail(email);
          try {
            localStorage.setItem('nocturn_host_email', email);
          } catch {
            // ignore storage errors
          }
        }}
        onSignOut={() => {
          setUserEmail(null);
          try {
            localStorage.removeItem('nocturn_host_email');
          } catch {
            // ignore storage errors
          }
        }}
      />

      <MobileInstallModal
        isOpen={isMobileModalOpen}
        onClose={() => setIsMobileModalOpen(false)}
      />

      <SavedMixesModal
        isOpen={isSavedMixesOpen}
        onClose={() => setIsSavedMixesOpen(false)}
        savedMixes={savedMixes}
        currentPlaylist={playlist}
        currentLanguages={selectedLanguages}
        currentNightPhase={nightPhase}
        likedTracks={likedTracks}
        blockedCount={blockedTrackIds.length}
        hooksPlayedCount={hooksPlayedCount}
        onSaveCurrentMix={handleSaveCurrentMix}
        onLoadSavedMix={handleLoadSavedMix}
        onDeleteSavedMix={handleDeleteSavedMix}
        onShareMix={handleShareMix}
        onPlayLikedTracks={handlePlayLikedTracks}
        onClearBlockedTracks={handleClearBlockedTracks}
      />

      {/* =====================================================================
          NATIVE iOS TRANSLUCENT BOTTOM TAB BAR (< 640px)
          Replaces hard-to-reach top text links with 4 thumb-zone iOS tabs!
      ===================================================================== */}
      <nav
        aria-label="Mobile Primary Navigation"
        className="sm:hidden fixed bottom-0 inset-x-0 z-40 ios-material-bar border-t border-white/[0.1] pb-safe-bar"
      >
        <div className="grid grid-cols-4 h-14 px-2">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              setStep(1);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
              step !== 'playlist' ? 'text-[#E5A93C]' : 'text-zinc-400'
            }`}
          >
            <Sliders className="w-5 h-5" />
            <span className="text-[10px] font-semibold tracking-tight">Vibe</span>
          </button>

          <button
            type="button"
            onClick={() => {
              hapticTap();
              if (step !== 'playlist') {
                setStep('playlist');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
              step === 'playlist' ? 'text-[#E5A93C]' : 'text-zinc-400'
            }`}
          >
            <Disc3 className={`w-5 h-5 ${isPlaying ? 'animate-spin' : ''}`} />
            <span className="text-[10px] font-semibold tracking-tight">
              Playlist ({playlist.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              hapticTap();
              setIsSongListsOpen(true);
            }}
            className="flex flex-col items-center justify-center gap-0.5 text-zinc-400 active:text-[#E5A93C] cursor-pointer transition-colors"
          >
            <Search className="w-5 h-5" />
            <span className="text-[10px] font-semibold tracking-tight">All Songs</span>
          </button>

          <button
            type="button"
            onClick={() => {
              hapticTap();
              setIsSavedMixesOpen(true);
            }}
            className="flex flex-col items-center justify-center gap-0.5 text-zinc-400 active:text-[#E5A93C] cursor-pointer transition-colors"
          >
            <Bookmark className="w-5 h-5" />
            <span className="text-[10px] font-semibold tracking-tight">
              Saved ({savedMixes.length})
            </span>
          </button>
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
