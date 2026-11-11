// Live Apple Music Discovery & Auto-Sync Trending Engine
// Powers:
// 1. On-Demand "Search & Drop Any Song" live search across Apple Music's 100M+ catalog
// 2. Automatic "Fresh Drops & Trending Releases" sync by Language, Genre, and Night Phase
// 3. Persistent Host Crate storage so custom added songs stay saved across sessions

import { LanguageId, NightPhaseId, SongTrack, SONG_CATALOG } from '../data/songs';
import { seedTrackAudioCache } from './audioSynth';

interface ITunesRawTrack {
  trackId: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  previewUrl?: string;
  artworkUrl100?: string;
  primaryGenreName?: string;
  releaseDate?: string;
  trackTimeMillis?: number;
}

const HOST_CRATE_STORAGE_KEY = 'nocturn_custom_host_crate_v1';

// Curated trending artist/release seed queries per language & style so Apple Music returns authentic party hits
const TRENDING_QUERY_SEEDS: Record<LanguageId, Record<string, string[]>> = {
  hindi: {
    default: [
      'Arijit Singh dance hit',
      'Sachin Jigar Stree 2',
      'Karan Aujla Tauba Tauba',
      'Vishal Mishra party song',
      'Diljit Dosanjh Bhool Bhulaiyaa',
      'Pritam party anthem',
    ],
    hindi_dance: [
      'Sachin Jigar Aayi Nai',
      'Pritam Arijit Singh dance',
      'Tanishk Bagchi party song',
      'Vishal Shekhar club hit',
    ],
    hindi_hiphop: [
      'DIVINE Gully Gang',
      'Seedhe Maut',
      'Kr$na Raftaar',
      'Yo Yo Honey Singh Millionaire',
      'Badshah hip hop',
    ],
    hindi_romantic: [
      'Arijit Singh romantic new',
      'Vishal Mishra Anuv Jain',
      'Mitraz Akhiyaan',
      'Sachet Tandon romantic',
    ],
    hindi_retro: [
      'Kishore Kumar remix party',
      'RD Burman classic hit',
      '90s Bollywood dance hit',
    ],
    hindi_sufi: [
      'Coke Studio Sufi',
      'A.R. Rahman Sufi',
      'Amit Trivedi Qala Sufi',
      'Javed Ali Sufi',
    ],
    hindi_roadtrip: [
      'Ilahi Arijit Singh',
      'Zindagi Na Milegi Dobara songs',
      'Dil Chahta Hai Shankar Ehsaan Loy',
      'Lucky Ali Hairat Safarnama',
      'Patakha Guddi Highway',
    ],
  },
  punjabi: {
    default: [
      'Karan Aujla Ikky',
      'Diljit Dosanjh new hit',
      'AP Dhillon Shinda Kahlon',
      'Shubh Punjabi hit',
      'Sidhu Moose Wala',
    ],
    punjabi_roadtrip: [
      'Sidhu Moose Wala 295',
      'AP Dhillon Excuses Brown Munde',
      'Shubh We Rollin Elevated',
      'Karan Aujla 52 Bars',
      'Diljit Dosanjh GOAT Born To Shine',
    ],
    punjabi_dance: [
      'Diljit Dosanjh dance party',
      'Karan Aujla Making Memories',
      'Harrdy Sandhu party',
      'Guru Randhawa dance',
    ],
    punjabi_hiphop: [
      'Shubh Still Rollin',
      'Karan Aujla street dreams DIVINE',
      'Sidhu Moose Wala hip hop',
      'AP Dhillon Gurinder Gill',
    ],
    punjabi_romantic: [
      'Diljit Dosanjh Lover Hass Hass',
      'PropheC Punjabi romantic',
      'Amrinder Gill',
    ],
    punjabi_retro: [
      'Gurdas Maan Malkit Singh',
      'Bally Sagoo Panjabi MC',
      'Jazzy B bhangra classic',
    ],
  },
  english: {
    default: [
      'The Weeknd Daft Punk',
      'Fred again club hit',
      'Dua Lipa Calvin Harris',
      'Travis Scott Drake hit',
      'Charli xcx Sabrina Carpenter',
    ],
    english_roadtrip: [
      'The Weeknd Blinding Lights Starboy',
      'Coldplay Adventure of a Lifetime',
      'M83 Midnight City',
      'Walk The Moon Shut Up and Dance',
      'Calvin Harris Summer Feel So Close',
    ],
    english_dance: [
      'Calvin Harris Dua Lipa',
      'Peggy Gou Fred again',
      'Disclosure Fisher house',
      'Rihanna David Guetta',
    ],
    english_hiphop: [
      'Kendrick Lamar Travis Scott',
      'Metro Boomin Future',
      'Hanumankind Big Dawgs',
      'Central Cee Dave',
    ],
    english_retro: [
      'Earth Wind Fire ABBA',
      'Michael Jackson Bee Gees',
      'Daft Punk Discovery',
    ],
  },
  tamil_telugu: {
    default: [
      'Anirudh Ravichander kuthu',
      'Devi Sri Prasad Pushpa',
      'Thaman S Telugu dance',
      'Santhosh Narayanan',
    ],
    south_dance: [
      'Anirudh Ravichander Jailer Leo',
      'Devi Sri Prasad Pushpa 2',
      'Yuvan Shankar Raja dance',
    ],
    south_romantic: [
      'Anirudh Ravichander melody',
      'Sid Sriram Tamil Telugu',
      'Hesham Abdul Wahab',
    ],
  },
  garba_gujarati: {
    default: [
      'Aditya Gadhvi Khalasi',
      'Falguni Pathak Garba',
      'Kinjal Dave Garba',
      'Darshan Raval Navratri',
      'Sachin Jigar Gujarati',
    ],
    garba_dance: [
      'Aditya Gadhvi Garba',
      'Darshan Raval Chogada Kamariya',
      'Osman Mir Garba',
    ],
    garba_retro: [
      'Falguni Pathak Dandiya',
      'Atul Purohit Tara Vina Shyam',
    ],
  },
};

function formatSec(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function inferLanguageFromTrack(
  raw: ITunesRawTrack,
  fallbackLang: LanguageId
): LanguageId {
  const combined = `${raw.trackName || ''} ${raw.artistName || ''} ${raw.collectionName || ''} ${raw.primaryGenreName || ''}`.toLowerCase();

  if (
    combined.includes('punjabi') ||
    combined.includes('aujla') ||
    combined.includes('diljit') ||
    combined.includes('dhillon') ||
    combined.includes('shubh') ||
    combined.includes('moose')
  ) {
    return 'punjabi';
  }
  if (
    combined.includes('tamil') ||
    combined.includes('telugu') ||
    combined.includes('anirudh') ||
    combined.includes('devi sri') ||
    combined.includes('kuthu')
  ) {
    return 'tamil_telugu';
  }
  if (
    combined.includes('gujarati') ||
    combined.includes('garba') ||
    combined.includes('falguni') ||
    combined.includes('gadhvi')
  ) {
    return 'garba_gujarati';
  }
  if (
    combined.includes('bollywood') ||
    combined.includes('hindi') ||
    combined.includes('arijit') ||
    combined.includes('pritam') ||
    combined.includes('vishal') ||
    combined.includes('sachin')
  ) {
    return 'hindi';
  }
  if (
    combined.includes('hip-hop/rap') ||
    combined.includes('pop') ||
    combined.includes('dance') ||
    combined.includes('electronic') ||
    combined.includes('r&b')
  ) {
    return fallbackLang;
  }
  return fallbackLang;
}

function inferGenreAndMetrics(
  raw: ITunesRawTrack,
  lang: LanguageId,
  nightPhase: NightPhaseId = 'peak'
): {
  genre: string;
  bpm: number;
  energy: number;
  hookStartSec: number;
  hookEndSec: number;
  nightPhases: NightPhaseId[];
} {
  const text = `${raw.trackName || ''} ${raw.artistName || ''} ${raw.primaryGenreName || ''}`.toLowerCase();
  const seed = Math.abs(raw.trackId || 101);

  let styleSuffix = 'dance';
  if (text.includes('hip-hop') || text.includes('rap') || text.includes('divine') || text.includes('shubh') || text.includes('travis') || text.includes('hanumankind')) {
    styleSuffix = 'hiphop';
  } else if (text.includes('sufi') || text.includes('qawwali') || text.includes('coke studio')) {
    styleSuffix = 'sufi';
  } else if (text.includes('love') || text.includes('acoustic') || text.includes('lofi') || text.includes('melody')) {
    styleSuffix = 'romantic';
  }

  const prefix =
    lang === 'tamil_telugu'
      ? 'south'
      : lang === 'garba_gujarati'
      ? 'garba'
      : lang;

  const genre = `${prefix}_${styleSuffix}`;

  // Calibrate BPM & Energy deterministically from trackId + style
  let baseBpm = 122;
  let baseEnergy = 8;

  if (styleSuffix === 'hiphop') {
    baseBpm = 102 + (seed % 26);
    baseEnergy = 8 + (seed % 2);
  } else if (styleSuffix === 'sufi') {
    baseBpm = 94 + (seed % 16);
    baseEnergy = 5 + (seed % 2);
  } else if (styleSuffix === 'romantic') {
    baseBpm = 104 + (seed % 18);
    baseEnergy = 6 + (seed % 2);
  } else {
    baseBpm = 118 + (seed % 18);
    baseEnergy = 8 + (seed % 3);
  }

  if (nightPhase === 'only_bangers') {
    baseEnergy = Math.max(8, baseEnergy);
  } else if (nightPhase === 'winding_down') {
    baseEnergy = Math.min(7, baseEnergy);
  }

  const totalSec = raw.trackTimeMillis
    ? Math.max(120, Math.round(raw.trackTimeMillis / 1000))
    : 210;
  const hookStartSec = Math.min(totalSec - 45, 38 + (seed % 32));
  const hookDuration = 30; // Matches Apple Music 30s 256kbps AAC chorus preview window
  const hookEndSec = hookStartSec + hookDuration;

  return {
    genre,
    bpm: baseBpm,
    energy: Math.min(10, Math.max(3, baseEnergy)),
    hookStartSec,
    hookEndSec,
    nightPhases: ['warming_up', 'peak', 'only_bangers', 'winding_down', 'road_trip'],
  };
}

function cleanTrackTitle(rawTitle: string): string {
  return rawTitle
    .replace(/\s*\(From\s+".*?"\)/gi, '')
    .replace(/\s*\[From\s+".*?"\]/gi, '')
    .replace(/\s*-\s*Single/gi, '')
    .trim()
    .toUpperCase();
}

export function convertITunesTrackToSongTrack(
  raw: ITunesRawTrack,
  fallbackLang: LanguageId = 'hindi',
  nightPhase: NightPhaseId = 'peak'
): SongTrack | null {
  if (!raw.trackName || !raw.artistName || !raw.previewUrl) {
    return null;
  }

  const title = cleanTrackTitle(raw.trackName);
  const artists = raw.artistName.trim();
  const language = inferLanguageFromTrack(raw, fallbackLang);
  const metrics = inferGenreAndMetrics(raw, language, nightPhase);
  const artworkUrl = raw.artworkUrl100
    ? raw.artworkUrl100.replace('100x100bb', '600x600bb')
    : undefined;
  const releaseYear = raw.releaseDate ? raw.releaseDate.slice(0, 4) : undefined;

  // Immediately pre-seed audioSynth's preview cache so playback is 0ms instant
  seedTrackAudioCache(
    title,
    artists,
    raw.previewUrl,
    artworkUrl || null,
    raw.collectionName
  );

  return {
    id: `apple-live-${raw.trackId}`,
    title,
    artists,
    language,
    genre: metrics.genre,
    energy: metrics.energy,
    hookStart: formatSec(metrics.hookStartSec),
    hookEnd: formatSec(metrics.hookEndSec),
    hookStartSec: metrics.hookStartSec,
    hookEndSec: metrics.hookEndSec,
    youtubeId: '',
    bpm: metrics.bpm,
    nightPhases: metrics.nightPhases,
    previewUrl: raw.previewUrl,
    artworkUrl,
    releaseYear,
    isLiveDrop: true,
  };
}

/**
 * 1. Live On-Demand Search across Apple Music's 100M+ catalog
 */
export async function searchLiveAppleMusic(
  query: string,
  preferredLang: LanguageId = 'hindi',
  limit = 10
): Promise<SongTrack[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const encoded = encodeURIComponent(trimmed);
  const storefront = preferredLang === 'english' ? 'US' : 'IN';
  const urls = [
    `https://itunes.apple.com/search?term=${encoded}&country=${storefront}&media=music&entity=song&limit=${limit}`,
    `https://itunes.apple.com/search?term=${encoded}&country=${storefront === 'IN' ? 'US' : 'IN'}&media=music&entity=song&limit=${limit}`,
  ];

  const seenTitles = new Set<string>();
  const results: SongTrack[] = [];

  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      const items: ITunesRawTrack[] = data?.results || [];

      for (const item of items) {
        const converted = convertITunesTrackToSongTrack(item, preferredLang);
        if (!converted) continue;
        const dedupeKey = `${converted.title.toLowerCase()}__${converted.artists.toLowerCase()}`;
        if (!seenTitles.has(dedupeKey)) {
          seenTitles.add(dedupeKey);
          results.push(converted);
        }
        if (results.length >= limit) {
          return results;
        }
      }
      if (results.length > 0) break;
    } catch {
      // try fallback storefront
    }
  }

  return results;
}

/**
 * 2. Auto-Sync Trending & New Releases tailored to the Room's Languages, Genres & Night Phase
 */
export async function fetchTrendingDropsForRoom(
  selectedLanguages: LanguageId[],
  selectedGenres: string[],
  nightPhase: NightPhaseId,
  existingTracks: SongTrack[] = []
): Promise<SongTrack[]> {
  const langs: LanguageId[] =
    selectedLanguages.length > 0 ? selectedLanguages : ['hindi', 'punjabi'];

  const existingTitleSet = new Set<string>(
    [...SONG_CATALOG, ...existingTracks].map((t) =>
      t.title.replace(/\(NEW\)|\(OG\)|2\.0/gi, '').trim().toLowerCase()
    )
  );

  // Pick 2-3 targeted seed queries across the chosen languages & genres
  const queryTasks: Array<{ query: string; lang: LanguageId }> = [];

  for (const lang of langs) {
    const langSeeds = TRENDING_QUERY_SEEDS[lang] || TRENDING_QUERY_SEEDS.hindi;
    const matchingGenres = selectedGenres.filter((g) => langSeeds[g]);

    if (matchingGenres.length > 0) {
      for (const gId of matchingGenres.slice(0, 2)) {
        const candidates = langSeeds[gId];
        const randomPick = candidates[Math.floor(Math.random() * candidates.length)];
        queryTasks.push({ query: randomPick, lang });
      }
    } else {
      const defaults = langSeeds.default;
      // Pick 2 distinct queries from default list
      const shuffled = [...defaults].sort(() => Math.random() - 0.5);
      shuffled.slice(0, 2).forEach((q) => queryTasks.push({ query: q, lang }));
    }
  }

  const fetchedPromises = queryTasks.slice(0, 4).map(async ({ query, lang }) => {
    const encoded = encodeURIComponent(query);
    const country = lang === 'english' ? 'US' : 'IN';
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encoded}&country=${country}&media=music&entity=song&limit=6`
      );
      if (!res.ok) return [];
      const data = await res.json();
      const rawItems: ITunesRawTrack[] = data?.results || [];
      return rawItems
        .map((item) => convertITunesTrackToSongTrack(item, lang, nightPhase))
        .filter((t): t is SongTrack => Boolean(t));
    } catch {
      return [];
    }
  });

  const batches = await Promise.all(fetchedPromises);
  const freshDrops: SongTrack[] = [];

  for (const batch of batches) {
    for (const track of batch) {
      const normTitle = track.title.toLowerCase();
      if (!existingTitleSet.has(normTitle)) {
        existingTitleSet.add(normTitle);
        freshDrops.push(track);
      }
    }
  }

  // Sort newer releases first while preserving high party energy
  freshDrops.sort((a, b) => {
    const yearA = Number(a.releaseYear || '2020');
    const yearB = Number(b.releaseYear || '2020');
    if (yearB !== yearA) return yearB - yearA;
    return b.energy - a.energy;
  });

  return freshDrops.slice(0, 8);
}

/**
 * 3. Persistent Custom Host Crate (localStorage)
 */
export function loadHostCrateTracks(): SongTrack[] {
  try {
    const raw = localStorage.getItem(HOST_CRATE_STORAGE_KEY);
    if (!raw) return [];
    const parsed: SongTrack[] = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    parsed.forEach((t) => {
      if (t.previewUrl) {
        seedTrackAudioCache(t.title, t.artists, t.previewUrl, t.artworkUrl || null);
      }
    });
    return parsed;
  } catch {
    return [];
  }
}

export function saveTrackToHostCrate(track: SongTrack): SongTrack[] {
  const current = loadHostCrateTracks();
  const exists = current.some(
    (t) => t.id === track.id || t.title.toLowerCase() === track.title.toLowerCase()
  );
  const updated = exists ? current : [track, ...current].slice(0, 50);
  try {
    localStorage.setItem(HOST_CRATE_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
  return updated;
}
