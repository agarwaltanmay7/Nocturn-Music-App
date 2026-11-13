// Apple Music / iTunes 256kbps AAC Hook Streaming Engine
// Optimized for iPhones (iOS Safari) and Androids (Chrome / WebAPK):
// - Automatic iOS Safari & Android touch-gesture AudioContext + HTMLAudioElement unlock
// - Full Lock-Screen, Dynamic Island, CarPlay & Android Auto controls + live scrubber position via navigator.mediaSession
// - Persistent Screen Wake Lock API with automatic visibility re-acquisition for Car Dashboards & Party Tables
// - Dual-storefront (IN + US) Apple Music 256kbps AAC preview lookup with next-track pre-fetching

export type PlaybackSource = 'stream' | 'synth';

export interface CachedTrackPreview {
  previewUrl: string | null;
  artworkUrl: string | null;
  appleTrackName?: string;
  appleCollectionName?: string;
}

const previewCache = new Map<string, CachedTrackPreview>();
const inflightRequests = new Map<string, Promise<CachedTrackPreview>>();

export function triggerHaptic(durationMs = 10) {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(durationMs);
    }
  } catch {
    // ignore on devices without vibration API
  }
}

function buildSearchQuery(title: string, artists: string): string {
  const cleanTitle = title
    .replace(/\(NEW\)|\(OG\)|2\.0|\(.*?\)/gi, '')
    .replace(/[^\w\s]/g, ' ')
    .trim();
  const primaryArtist = artists
    .split(/[,&]/)[0]
    .replace(/[^\w\s]/g, ' ')
    .trim();
  return `${cleanTitle} ${primaryArtist}`.trim();
}

export async function fetchTrackAudioPreview(
  title: string,
  artists: string
): Promise<CachedTrackPreview> {
  const cacheKey = `${title}__${artists}`;
  if (previewCache.has(cacheKey)) {
    return previewCache.get(cacheKey)!;
  }
  if (inflightRequests.has(cacheKey)) {
    return inflightRequests.get(cacheKey)!;
  }

  const requestPromise = (async (): Promise<CachedTrackPreview> => {
    const queryStr = buildSearchQuery(title, artists);
    const encoded = encodeURIComponent(queryStr);

    const urls = [
      `https://itunes.apple.com/search?term=${encoded}&country=IN&media=music&entity=song&limit=5`,
      `https://itunes.apple.com/search?term=${encoded}&country=US&media=music&entity=song&limit=5`,
    ];

    for (const url of urls) {
      try {
        const response = await fetch(url);
        if (!response.ok) continue;
        const data = await response.json();
        const results: Array<{
          previewUrl?: string;
          artworkUrl100?: string;
          trackName?: string;
          collectionName?: string;
        }> = data?.results || [];

        const validMatch = results.find((item) => Boolean(item.previewUrl));
        if (validMatch && validMatch.previewUrl) {
          const resolved: CachedTrackPreview = {
            previewUrl: validMatch.previewUrl,
            artworkUrl: validMatch.artworkUrl100
              ? validMatch.artworkUrl100.replace('100x100bb', '600x600bb')
              : null,
            appleTrackName: validMatch.trackName,
            appleCollectionName: validMatch.collectionName,
          };
          previewCache.set(cacheKey, resolved);
          return resolved;
        }
      } catch {
        // try next storefront
      }
    }

    const fallback: CachedTrackPreview = { previewUrl: null, artworkUrl: null };
    previewCache.set(cacheKey, fallback);
    return fallback;
  })();

  inflightRequests.set(cacheKey, requestPromise);
  try {
    return await requestPromise;
  } finally {
    inflightRequests.delete(cacheKey);
  }
}

export function seedTrackAudioCache(
  title: string,
  artists: string,
  previewUrl: string | null,
  artworkUrl: string | null,
  collectionName?: string
): void {
  if (!previewUrl) return;
  const cacheKey = `${title}__${artists}`;
  previewCache.set(cacheKey, {
    previewUrl,
    artworkUrl,
    appleTrackName: title,
    appleCollectionName: collectionName,
  });
}

export function prefetchTrackAudio(title: string, artists: string): void {
  fetchTrackAudioPreview(title, artists).catch(() => {
    // ignore background prefetch errors
  });
}

// 44-byte silent mono PCM WAV for synchronous iOS Safari & Android HTMLAudioElement gesture unlock
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

class AppleMusicHookEngine {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private intervalId: number | null = null;
  private fadeIntervalId: number | null = null;
  private wakeLockSentinel: { release: () => Promise<void> } | null = null;
  private keepScreenAwakeEnabled = true;
  private isPlaying = false;
  private isUnlocked = false;
  private step = 0;
  private volume = 0.9;
  private isMuted = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.audioEl = new Audio();
      this.audioEl.preload = 'auto';
      // Mandatory for iOS Safari so .m4a streams play inline without full-screen hijack
      this.audioEl.setAttribute('playsinline', 'true');
      this.audioEl.setAttribute('webkit-playsinline', 'true');

      // Unlock iOS Safari & Android Chrome audio pipeline on first user tap
      const unlockHandler = () => {
        this.unlockMobileAudio();
        window.removeEventListener('touchstart', unlockHandler);
        window.removeEventListener('touchend', unlockHandler);
        window.removeEventListener('click', unlockHandler);
      };
      window.addEventListener('touchstart', unlockHandler, { passive: true });
      window.addEventListener('touchend', unlockHandler, { passive: true });
      window.addEventListener('click', unlockHandler, { passive: true });

      // Automatically re-acquire Wake Lock when returning to the browser tab on a phone
      document.addEventListener('visibilitychange', () => {
        if (
          document.visibilityState === 'visible' &&
          (this.isPlaying || this.keepScreenAwakeEnabled)
        ) {
          this.requestWakeLock();
        }
      });
    }
  }

  public unlockMobileAudio() {
    try {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      // Synchronously bless HTMLAudioElement on iOS Safari & Android Chrome
      if (!this.isUnlocked && this.audioEl && !this.isPlaying) {
        this.isUnlocked = true;
        const el = this.audioEl;
        if (!el.src) {
          el.src = SILENT_WAV_DATA_URI;
          const p = el.play();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              if (!this.isPlaying) {
                el.pause();
                el.currentTime = 0;
              }
            }).catch(() => {
              this.isUnlocked = false;
            });
          }
        }
      }
    } catch {
      // ignore
    }
  }

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public async setKeepScreenAwake(enabled: boolean): Promise<boolean> {
    this.keepScreenAwakeEnabled = enabled;
    if (enabled) {
      return await this.requestWakeLock();
    } else {
      await this.releaseWakeLock();
      return false;
    }
  }

  public isKeepScreenAwakeEnabled(): boolean {
    return this.keepScreenAwakeEnabled;
  }

  public async requestWakeLock(): Promise<boolean> {
    if (!this.keepScreenAwakeEnabled) return false;
    try {
      if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
        if (this.wakeLockSentinel) return true;
        const nav = navigator as unknown as {
          wakeLock: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        };
        this.wakeLockSentinel = await nav.wakeLock.request('screen');
        return true;
      }
    } catch {
      // Wake Lock not supported or declined in low power mode
    }
    return false;
  }

  private async releaseWakeLock() {
    try {
      if (this.wakeLockSentinel) {
        await this.wakeLockSentinel.release();
        this.wakeLockSentinel = null;
      }
    } catch {
      this.wakeLockSentinel = null;
    }
  }

  public updateMediaSession(options: {
    title: string;
    artists: string;
    artworkUrl: string | null;
    isPlaying: boolean;
    durationSec?: number;
    positionSec?: number;
    onPlay: () => void;
    onPause: () => void;
    onNext: () => void;
    onPrev: () => void;
    onSeekTo?: (sec: number) => void;
  }) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: options.title,
        artist: options.artists,
        album: 'NOCTURN · Chorus Hook Mix',
        artwork: options.artworkUrl
          ? [
              { src: options.artworkUrl, sizes: '300x300', type: 'image/jpeg' },
              { src: options.artworkUrl, sizes: '600x600', type: 'image/jpeg' },
            ]
          : [
              { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
              { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            ],
      });
      navigator.mediaSession.playbackState = options.isPlaying ? 'playing' : 'paused';

      // Set live lock-screen / CarPlay / Android Auto progress bar position
      if (
        typeof navigator.mediaSession.setPositionState === 'function' &&
        typeof options.durationSec === 'number' &&
        options.durationSec > 0
      ) {
        const safeDur = Math.max(1, options.durationSec);
        const safePos = Math.max(0, Math.min(safeDur, options.positionSec ?? 0));
        navigator.mediaSession.setPositionState({
          duration: safeDur,
          playbackRate: 1,
          position: safePos,
        });
      }

      navigator.mediaSession.setActionHandler('play', options.onPlay);
      navigator.mediaSession.setActionHandler('pause', options.onPause);
      navigator.mediaSession.setActionHandler('nexttrack', options.onNext);
      navigator.mediaSession.setActionHandler('previoustrack', options.onPrev);

      if (options.onSeekTo) {
        const handleSeek = options.onSeekTo;
        navigator.mediaSession.setActionHandler('seekto', (details) => {
          if (typeof details.seekTime === 'number') {
            handleSeek(Math.max(0, Math.floor(details.seekTime)));
          }
        });
        navigator.mediaSession.setActionHandler('seekforward', (details) => {
          const offset = details.seekOffset || 10;
          const cur = options.positionSec ?? 0;
          handleSeek(cur + offset);
        });
        navigator.mediaSession.setActionHandler('seekbackward', (details) => {
          const offset = details.seekOffset || 10;
          const cur = options.positionSec ?? 0;
          handleSeek(Math.max(0, cur - offset));
        });
      }
    } catch {
      // ignore unsupported MediaSession actions
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.audioEl && !this.isMuted) {
      this.audioEl.volume = this.volume;
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.audioEl) {
      this.audioEl.muted = muted;
      this.audioEl.volume = muted ? 0 : this.volume;
    }
  }

  public seekTo(seconds: number) {
    if (!this.audioEl) return;
    try {
      const dur =
        Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0
          ? this.audioEl.duration
          : 30;
      const clamped = Math.max(0, Math.min(dur - 0.4, seconds));
      this.audioEl.currentTime = clamped;
    } catch {
      // ignore if audio stream is not yet seekable
    }
  }

  public triggerAirPlayPicker(): boolean {
    if (!this.audioEl) return false;
    const webkitAudio = this.audioEl as HTMLAudioElement & {
      webkitShowPlaybackTargetPicker?: () => void;
    };
    if (typeof webkitAudio.webkitShowPlaybackTargetPicker === 'function') {
      try {
        webkitAudio.webkitShowPlaybackTargetPicker();
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  private clearFade() {
    if (this.fadeIntervalId !== null) {
      clearInterval(this.fadeIntervalId);
      this.fadeIntervalId = null;
    }
  }

  public async playStreamOrSynth(options: {
    title: string;
    artists: string;
    bpm: number;
    energy: number;
    genre: string;
    preferredMode: PlaybackSource;
    onSourceResolved?: (
      activeSource: PlaybackSource,
      artworkUrl: string | null,
      albumName?: string
    ) => void;
    onProgress?: (currentSec: number, durationSec: number) => void;
    onStreamEnded?: () => void;
  }) {
    this.stop();
    this.isPlaying = true;
    this.requestWakeLock();

    if (options.preferredMode === 'stream' && this.audioEl) {
      const preview = await fetchTrackAudioPreview(options.title, options.artists);
      if (!this.isPlaying) return;

      if (preview.previewUrl) {
        try {
          const el = this.audioEl;
          el.src = preview.previewUrl;
          el.currentTime = 0;
          el.muted = this.isMuted;
          el.volume = this.isMuted ? 0 : Math.min(0.25, this.volume);

          el.ontimeupdate = () => {
            if (!this.isPlaying) return;
            const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 30;
            options.onProgress?.(el.currentTime, dur);
          };

          el.onended = () => {
            options.onStreamEnded?.();
          };

          await el.play();

          if (!this.isMuted) {
            this.clearFade();
            let currentVol = el.volume;
            this.fadeIntervalId = window.setInterval(() => {
              currentVol = Math.min(this.volume, currentVol + 0.12);
              if (this.audioEl && !this.isMuted) {
                this.audioEl.volume = currentVol;
              }
              if (currentVol >= this.volume) {
                this.clearFade();
              }
            }, 45);
          }

          options.onSourceResolved?.(
            'stream',
            preview.artworkUrl,
            preview.appleCollectionName
          );
          return;
        } catch {
          // Fallback to Web Audio synth if stream playback is blocked or offline
        }
      }
    }

    // Offline or explicit synth mode
    options.onSourceResolved?.('synth', null);
    this.startSynth(options.bpm, options.energy, options.genre);
  }

  public startSynth(bpm = 120, energy = 7, genre = 'hindi_dance') {
    this.stopSynthOnly();
    this.ensureContext();
    this.isPlaying = true;
    this.step = 0;

    const sixteenthMs = ((60 / bpm) / 4) * 1000;

    this.intervalId = window.setInterval(() => {
      if (!this.isPlaying || !this.ctx || this.isMuted) return;
      this.triggerStep(this.step, energy, genre);
      this.step = (this.step + 1) % 16;
    }, sixteenthMs);
  }

  private stopSynthOnly() {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public stop() {
    this.isPlaying = false;
    this.clearFade();
    this.stopSynthOnly();
    if (!this.keepScreenAwakeEnabled) {
      this.releaseWakeLock();
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.ontimeupdate = null;
      this.audioEl.onended = null;
    }
  }

  private triggerStep(step: number, energy: number, genre: string) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const masterVol = this.volume * 0.85;

    const isKick =
      step % 4 === 0 ||
      (energy >= 6 && (step === 3 || step === 10)) ||
      (energy >= 8 && step === 14);

    if (isKick) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.15);

      gain.gain.setValueAtTime(0.32 * masterVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    }

    if (step === 4 || step === 12) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.085);

      gain.gain.setValueAtTime(0.16 * masterVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    if (step % 2 === 1) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(3200, now);

      gain.gain.setValueAtTime(0.018 * masterVol, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.04);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    }

    const scales: Record<string, number[]> = {
      sufi: [110, 123.47, 138.59, 146.83, 164.81, 185.0],
      hiphop: [98, 116.54, 130.81, 146.83, 174.61, 196.0],
      default: [110, 130.81, 146.83, 164.81, 196.0, 220.0],
    };

    const chosenScale = genre.includes('sufi')
      ? scales.sufi
      : genre.includes('hiphop')
      ? scales.hiphop
      : scales.default;

    if (step % 2 === 0) {
      const noteFreq = chosenScale[(step / 2 + energy) % chosenScale.length];
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(noteFreq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(650 + energy * 90, now);

      gain.gain.setValueAtTime(0.08 * masterVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    }
  }
}

export const partySynth = new AppleMusicHookEngine();
