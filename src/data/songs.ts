export type LanguageId = 'hindi' | 'punjabi' | 'english' | 'tamil_telugu' | 'garba_gujarati';

export type NightPhaseId = 'warming_up' | 'peak' | 'winding_down' | 'only_bangers';

export type CrowdSizeId = '4-6' | '10-20' | '20+';

export interface GenreOption {
  id: string;
  label: string;
  readyCount: number;
}

export interface LanguageConfig {
  id: LanguageId;
  label: string;
  readyCount: number;
  genres: GenreOption[];
}

export interface NightPhaseOption {
  id: NightPhaseId;
  label: string;
  description: string;
  minEnergy: number;
  maxEnergy: number;
}

export interface CrowdSizeOption {
  id: CrowdSizeId;
  label: string;
  description: string;
  energyBoost: number;
}

export interface SongTrack {
  id: string;
  title: string;
  artists: string;
  language: LanguageId;
  genre: string;
  energy: number; // 1 to 10 (number of neon bars lit out of 10)
  hookStart: string; // e.g., "2:27"
  hookEnd: string;   // e.g., "2:59"
  hookStartSec: number;
  hookEndSec: number;
  youtubeId: string;
  bpm: number;
  nightPhases: NightPhaseId[];
  previewUrl?: string;
  artworkUrl?: string;
  releaseYear?: string;
  isLiveDrop?: boolean;
}

export const LANGUAGES: LanguageConfig[] = [
  {
    id: 'hindi',
    label: 'HINDI',
    readyCount: 718,
    genres: [
      { id: 'hindi_dance', label: 'DANCE', readyCount: 308 },
      { id: 'hindi_retro', label: 'RETRO', readyCount: 147 },
      { id: 'hindi_romantic', label: 'ROMANTIC', readyCount: 238 },
      { id: 'hindi_sufi', label: 'SUFI', readyCount: 71 },
      { id: 'hindi_hiphop', label: 'DESI HIP-HOP', readyCount: 40 },
    ],
  },
  {
    id: 'punjabi',
    label: 'PUNJABI',
    readyCount: 515,
    genres: [
      { id: 'punjabi_dance', label: 'DANCE', readyCount: 242 },
      { id: 'punjabi_hiphop', label: 'DESI HIP-HOP', readyCount: 134 },
      { id: 'punjabi_romantic', label: 'ROMANTIC', readyCount: 88 },
      { id: 'punjabi_retro', label: 'RETRO', readyCount: 51 },
    ],
  },
  {
    id: 'english',
    label: 'ENGLISH',
    readyCount: 127,
    genres: [
      { id: 'english_dance', label: 'DANCE', readyCount: 58 },
      { id: 'english_retro', label: 'RETRO', readyCount: 39 },
      { id: 'english_hiphop', label: 'HIP-HOP / R&B', readyCount: 30 },
    ],
  },
  {
    id: 'tamil_telugu',
    label: 'TAMIL / TELUGU',
    readyCount: 11,
    genres: [
      { id: 'south_dance', label: 'DANCE', readyCount: 8 },
      { id: 'south_romantic', label: 'ROMANTIC', readyCount: 3 },
    ],
  },
  {
    id: 'garba_gujarati',
    label: 'GARBA / GUJARATI',
    readyCount: 25,
    genres: [
      { id: 'garba_dance', label: 'DANCE', readyCount: 16 },
      { id: 'garba_retro', label: 'RETRO', readyCount: 9 },
    ],
  },
];

export const NIGHT_PHASES: NightPhaseOption[] = [
  {
    id: 'warming_up',
    label: 'WARMING UP',
    description: 'People arriving, building slowly',
    minEnergy: 4,
    maxEnergy: 8,
  },
  {
    id: 'peak',
    label: 'PEAK',
    description: 'Full room, dancefloor energy',
    minEnergy: 6,
    maxEnergy: 10,
  },
  {
    id: 'winding_down',
    label: 'WINDING DOWN',
    description: 'Late, easing off',
    minEnergy: 2,
    maxEnergy: 6,
  },
  {
    id: 'only_bangers',
    label: 'ONLY BANGERS',
    description: 'High energy only, no slow songs',
    minEnergy: 7,
    maxEnergy: 10,
  },
];

export const CROWD_SIZES: CrowdSizeOption[] = [
  {
    id: '4-6',
    label: '4-6',
    description: 'Music you can talk over',
    energyBoost: 0,
  },
  {
    id: '10-20',
    label: '10-20',
    description: 'A proper party',
    energyBoost: 1,
  },
  {
    id: '20+',
    label: '20+',
    description: 'A dancefloor',
    energyBoost: 2,
  },
];

export const SONG_CATALOG: SongTrack[] = [
  // Exact tracks from screenshots 6 & 7 in sequence
  {
    id: 'trk-1',
    title: 'LUTT PUTT GAYA',
    artists: 'Arijit Singh, Swanand Kirkire & IP Singh',
    language: 'hindi',
    genre: 'hindi_dance',
    energy: 6,
    hookStart: '2:27',
    hookEnd: '2:59',
    hookStartSec: 147,
    hookEndSec: 179,
    youtubeId: '9Z8X2yH43mY',
    bpm: 118,
    nightPhases: ['warming_up', 'peak'],
  },
  {
    id: 'trk-2',
    title: 'AKHIYAAN GULAAB',
    artists: 'Mitraz',
    language: 'hindi',
    genre: 'hindi_romantic',
    energy: 5,
    hookStart: '0:35',
    hookEnd: '1:12',
    hookStartSec: 35,
    hookEndSec: 72,
    youtubeId: 'GvXDq-P1NB8',
    bpm: 110,
    nightPhases: ['warming_up', 'winding_down', 'peak'],
  },
  {
    id: 'trk-3',
    title: 'PRADA',
    artists: 'Jass Manak',
    language: 'punjabi',
    genre: 'punjabi_romantic',
    energy: 7,
    hookStart: '1:37',
    hookEnd: '2:24',
    hookStartSec: 97,
    hookEndSec: 144,
    youtubeId: '2ll4ia1467Y',
    bpm: 104,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-4',
    title: 'ACHHA SILA DIYA',
    artists: 'Jaani, B. Praak & Yogesh',
    language: 'hindi',
    genre: 'hindi_romantic',
    energy: 2,
    hookStart: '2:06',
    hookEnd: '3:04',
    hookStartSec: 126,
    hookEndSec: 184,
    youtubeId: 'CaQ3cX35p28',
    bpm: 92,
    nightPhases: ['winding_down', 'warming_up'],
  },
  {
    id: 'trk-5',
    title: 'TAUBA TAUBA',
    artists: 'Karan Aujla',
    language: 'punjabi',
    genre: 'punjabi_dance',
    energy: 8,
    hookStart: '0:44',
    hookEnd: '1:36',
    hookStartSec: 44,
    hookEndSec: 96,
    youtubeId: 'LK7-_dgAVQE',
    bpm: 122,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-6',
    title: 'GHUNGROO',
    artists: 'Arijit Singh & Shilpa Rao',
    language: 'hindi',
    genre: 'hindi_dance',
    energy: 8,
    hookStart: '1:14',
    hookEnd: '2:02',
    hookStartSec: 74,
    hookEndSec: 122,
    youtubeId: 'qFkNATtc3mc',
    bpm: 124,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-7',
    title: 'SOFTLY',
    artists: 'Karan Aujla & Ikky',
    language: 'punjabi',
    genre: 'punjabi_hiphop',
    energy: 7,
    hookStart: '0:28',
    hookEnd: '1:18',
    hookStartSec: 28,
    hookEndSec: 78,
    youtubeId: 'cWMxCE2HTag',
    bpm: 98,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-8',
    title: 'KALA CHASHMA',
    artists: 'Amar Arshi, Badshah & Neha Kakkar',
    language: 'hindi',
    genre: 'hindi_dance',
    energy: 9,
    hookStart: '0:52',
    hookEnd: '1:45',
    hookStartSec: 52,
    hookEndSec: 105,
    youtubeId: 'k4yXQkG2s1E',
    bpm: 126,
    nightPhases: ['peak', 'only_bangers'],
  },
  {
    id: 'trk-9',
    title: 'KAJRA RE',
    artists: 'Alisha Chinai, Shankar Mahadevan & Javed Ali',
    language: 'hindi',
    genre: 'hindi_retro',
    energy: 8,
    hookStart: '1:32',
    hookEnd: '2:28',
    hookStartSec: 92,
    hookEndSec: 148,
    youtubeId: '4dsFQFCvVGU',
    bpm: 116,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-10',
    title: 'BROWN MUNDE',
    artists: 'AP Dhillon, Gurinder Gill & Shinda Kahlon',
    language: 'punjabi',
    genre: 'punjabi_hiphop',
    energy: 8,
    hookStart: '0:38',
    hookEnd: '1:29',
    hookStartSec: 38,
    hookEndSec: 89,
    youtubeId: 'VNs_cCtdbPc',
    bpm: 105,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-11',
    title: 'CHAIYYA CHAIYYA',
    artists: 'Sukhwinder Singh & Sapna Awasthi',
    language: 'hindi',
    genre: 'hindi_retro',
    energy: 9,
    hookStart: '1:05',
    hookEnd: '2:04',
    hookStartSec: 65,
    hookEndSec: 124,
    youtubeId: 'PQmrmVs10X8',
    bpm: 120,
    nightPhases: ['peak', 'only_bangers'],
  },
  {
    id: 'trk-12',
    title: 'NA JA (OG)',
    artists: 'Pav Dharia',
    language: 'punjabi',
    genre: 'punjabi_dance',
    energy: 7,
    hookStart: '0:30',
    hookEnd: '1:04',
    hookStartSec: 30,
    hookEndSec: 64,
    youtubeId: 'Q-GOFPM01d0',
    bpm: 106,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-13',
    title: 'HAAN MAIN GALAT (NEW)',
    artists: 'Pritam, Arijit Singh & Shashwat Singh',
    language: 'hindi',
    genre: 'hindi_dance',
    energy: 7,
    hookStart: '2:13',
    hookEnd: '3:14',
    hookStartSec: 133,
    hookEndSec: 194,
    youtubeId: 'cPh_525-k34',
    bpm: 125,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-14',
    title: 'O SAJNA (NEW)',
    artists: 'Neha Kakkar, Tanishk Bagchi',
    language: 'hindi',
    genre: 'hindi_romantic',
    energy: 6,
    hookStart: '0:42',
    hookEnd: '1:21',
    hookStartSec: 42,
    hookEndSec: 81,
    youtubeId: '3u6lLWGjFLY',
    bpm: 112,
    nightPhases: ['warming_up', 'peak'],
  },
  {
    id: 'trk-15',
    title: 'LOVER',
    artists: 'Diljit Dosanjh',
    language: 'punjabi',
    genre: 'punjabi_dance',
    energy: 7,
    hookStart: '0:15',
    hookEnd: '1:03',
    hookStartSec: 15,
    hookEndSec: 63,
    youtubeId: 'mH_LFkWxpI0',
    bpm: 114,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-16',
    title: 'HAWA HAWAI 2.0 (NEW)',
    artists: 'Kavita Krishnamurthy & Shashaa Tirupati',
    language: 'hindi',
    genre: 'hindi_retro',
    energy: 7,
    hookStart: '0:42',
    hookEnd: '1:32',
    hookStartSec: 42,
    hookEndSec: 92,
    youtubeId: 'kw4tT7SCmaY',
    bpm: 128,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-17',
    title: 'CHAAR BOTAL VODKA',
    artists: 'Yo Yo Honey Singh',
    language: 'hindi',
    genre: 'hindi_hiphop',
    energy: 7,
    hookStart: '0:55',
    hookEnd: '2:05',
    hookStartSec: 55,
    hookEndSec: 125,
    youtubeId: 'x8F5dz8kv1w',
    bpm: 126,
    nightPhases: ['peak', 'only_bangers'],
  },
  {
    id: 'trk-18',
    title: 'LAMBORGHINI (NEW)',
    artists: 'Meet Bros, Neha Kakkar & Jassie Gill',
    language: 'punjabi',
    genre: 'punjabi_dance',
    energy: 7,
    hookStart: '2:32',
    hookEnd: '3:41',
    hookStartSec: 152,
    hookEndSec: 221,
    youtubeId: 'w4ClQO0FFQg',
    bpm: 118,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-19',
    title: 'BADTAMEEZ DIL',
    artists: 'Pritam, Benny Dayal & Shefali Alvares',
    language: 'hindi',
    genre: 'hindi_dance',
    energy: 9,
    hookStart: '0:48',
    hookEnd: '1:42',
    hookStartSec: 48,
    hookEndSec: 102,
    youtubeId: 'II2EO3Nw4m0',
    bpm: 132,
    nightPhases: ['peak', 'only_bangers'],
  },
  {
    id: 'trk-20',
    title: 'GALLAN GOODIYAAN',
    artists: 'Yashita Sharma, Manish Kumar Tipu & Farhan Akhtar',
    language: 'hindi',
    genre: 'hindi_dance',
    energy: 9,
    hookStart: '1:10',
    hookEnd: '2:08',
    hookStartSec: 70,
    hookEndSec: 128,
    youtubeId: 'jCEdTq3j-0U',
    bpm: 136,
    nightPhases: ['peak', 'only_bangers'],
  },
  {
    id: 'trk-21',
    title: 'KUN FAYA KUN',
    artists: 'A.R. Rahman, Javed Ali & Mohit Chauhan',
    language: 'hindi',
    genre: 'hindi_sufi',
    energy: 4,
    hookStart: '2:18',
    hookEnd: '3:25',
    hookStartSec: 138,
    hookEndSec: 205,
    youtubeId: 'T94PHkuydcw',
    bpm: 94,
    nightPhases: ['winding_down', 'warming_up'],
  },
  {
    id: 'trk-22',
    title: 'AFREEN AFREEN',
    artists: 'Rahat Fateh Ali Khan & Momina Mustehsan',
    language: 'hindi',
    genre: 'hindi_sufi',
    energy: 4,
    hookStart: '1:45',
    hookEnd: '2:48',
    hookStartSec: 105,
    hookEndSec: 168,
    youtubeId: 'kw4tT7SCmaY',
    bpm: 96,
    nightPhases: ['winding_down', 'warming_up'],
  },
  {
    id: 'trk-23',
    title: 'TERI DEEWANI',
    artists: 'Kailash Kher',
    language: 'hindi',
    genre: 'hindi_sufi',
    energy: 5,
    hookStart: '1:12',
    hookEnd: '2:09',
    hookStartSec: 72,
    hookEndSec: 129,
    youtubeId: 'zZasH6qkn8M',
    bpm: 102,
    nightPhases: ['warming_up', 'winding_down'],
  },
  {
    id: 'trk-24',
    title: 'BAZIGAR',
    artists: 'DIVINE & Armani White',
    language: 'hindi',
    genre: 'hindi_hiphop',
    energy: 8,
    hookStart: '0:33',
    hookEnd: '1:24',
    hookStartSec: 33,
    hookEndSec: 84,
    youtubeId: '5X7WWVTrBvM',
    bpm: 108,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-25',
    title: '3:59 AM',
    artists: 'DIVINE',
    language: 'hindi',
    genre: 'hindi_hiphop',
    energy: 8,
    hookStart: '0:45',
    hookEnd: '1:38',
    hookStartSec: 45,
    hookEndSec: 98,
    youtubeId: 'dAr1s12X3yU',
    bpm: 112,
    nightPhases: ['peak', 'only_bangers'],
  },
  {
    id: 'trk-26',
    title: 'GOAT',
    artists: 'Diljit Dosanjh',
    language: 'punjabi',
    genre: 'punjabi_hiphop',
    energy: 8,
    hookStart: '0:36',
    hookEnd: '1:28',
    hookStartSec: 36,
    hookEndSec: 88,
    youtubeId: 'cl0a3i2wFcc',
    bpm: 104,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-27',
    title: 'EXCUSES',
    artists: 'AP Dhillon, Gurinder Gill & Intense',
    language: 'punjabi',
    genre: 'punjabi_romantic',
    energy: 6,
    hookStart: '0:24',
    hookEnd: '1:12',
    hookStartSec: 24,
    hookEndSec: 72,
    youtubeId: 'vX2cDW8LUWk',
    bpm: 98,
    nightPhases: ['warming_up', 'winding_down', 'peak'],
  },
  {
    id: 'trk-28',
    title: 'TUNAK TUNAK TUN',
    artists: 'Daler Mehndi',
    language: 'punjabi',
    genre: 'punjabi_retro',
    energy: 9,
    hookStart: '0:42',
    hookEnd: '1:35',
    hookStartSec: 42,
    hookEndSec: 95,
    youtubeId: 'vTIIMJ9tUc8',
    bpm: 140,
    nightPhases: ['peak', 'only_bangers'],
  },
  {
    id: 'trk-29',
    title: 'MUNDIAN TO BACH KE',
    artists: 'Panjabi MC',
    language: 'punjabi',
    genre: 'punjabi_retro',
    energy: 9,
    hookStart: '0:30',
    hookEnd: '1:25',
    hookStartSec: 30,
    hookEndSec: 85,
    youtubeId: 'wke0-lj2wzw',
    bpm: 98,
    nightPhases: ['peak', 'only_bangers'],
  },
  {
    id: 'trk-30',
    title: 'STARBOY',
    artists: 'The Weeknd & Daft Punk',
    language: 'english',
    genre: 'english_dance',
    energy: 7,
    hookStart: '0:43',
    hookEnd: '1:32',
    hookStartSec: 43,
    hookEndSec: 92,
    youtubeId: '34Na4j8AVgA',
    bpm: 108,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-31',
    title: 'ONE KISS',
    artists: 'Calvin Harris & Dua Lipa',
    language: 'english',
    genre: 'english_dance',
    energy: 8,
    hookStart: '0:52',
    hookEnd: '1:44',
    hookStartSec: 52,
    hookEndSec: 104,
    youtubeId: 'DkeiKbqa02g',
    bpm: 124,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-32',
    title: 'FE!N',
    artists: 'Travis Scott & Playboi Carti',
    language: 'english',
    genre: 'english_hiphop',
    energy: 9,
    hookStart: '0:56',
    hookEnd: '1:48',
    hookStartSec: 56,
    hookEndSec: 108,
    youtubeId: 'B9synWjqBn8',
    bpm: 148,
    nightPhases: ['peak', 'only_bangers'],
  },
  {
    id: 'trk-33',
    title: 'GIMME! GIMME! GIMME!',
    artists: 'ABBA',
    language: 'english',
    genre: 'english_retro',
    energy: 8,
    hookStart: '0:35',
    hookEnd: '1:28',
    hookStartSec: 35,
    hookEndSec: 88,
    youtubeId: 'XEjLoHdbVeE',
    bpm: 120,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-34',
    title: 'OO ANTAVA OO OO ANTAVA',
    artists: 'Indravathi Chauhan & Devi Sri Prasad',
    language: 'tamil_telugu',
    genre: 'south_dance',
    energy: 9,
    hookStart: '0:54',
    hookEnd: '1:46',
    hookStartSec: 54,
    hookEndSec: 106,
    youtubeId: 'u_wB6byrl5k',
    bpm: 122,
    nightPhases: ['peak', 'only_bangers'],
  },
  {
    id: 'trk-35',
    title: 'NAATU NAATU',
    artists: 'Rahul Sipligunj, Kaala Bhairava & M.M. Keeravani',
    language: 'tamil_telugu',
    genre: 'south_dance',
    energy: 10,
    hookStart: '0:48',
    hookEnd: '1:44',
    hookStartSec: 48,
    hookEndSec: 104,
    youtubeId: 'OsU0CGZoV8E',
    bpm: 136,
    nightPhases: ['peak', 'only_bangers'],
  },
  {
    id: 'trk-36',
    title: 'ARABIC KUTHU (HALAMITHI HABIBO)',
    artists: 'Anirudh Ravichander & Jonita Gandhi',
    language: 'tamil_telugu',
    genre: 'south_dance',
    energy: 9,
    hookStart: '0:38',
    hookEnd: '1:30',
    hookStartSec: 38,
    hookEndSec: 90,
    youtubeId: 'KUN5Uf9mObQ',
    bpm: 124,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-37',
    title: 'CHOGADA',
    artists: 'Darshan Raval & Asees Kaur',
    language: 'garba_gujarati',
    genre: 'garba_dance',
    energy: 9,
    hookStart: '0:46',
    hookEnd: '1:42',
    hookStartSec: 46,
    hookEndSec: 102,
    youtubeId: 'asYxxtiWUyw',
    bpm: 128,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-38',
    title: 'KHALASI',
    artists: 'Aditya Gadhvi & Achint',
    language: 'garba_gujarati',
    genre: 'garba_dance',
    energy: 8,
    hookStart: '1:02',
    hookEnd: '1:58',
    hookStartSec: 62,
    hookEndSec: 118,
    youtubeId: 't7wSjy9Lv-o',
    bpm: 118,
    nightPhases: ['warming_up', 'peak', 'only_bangers'],
  },
  {
    id: 'trk-39',
    title: 'DHOLIDA',
    artists: 'Janhvi Shrimankar, Shail Hada & Sanjay Leela Bhansali',
    language: 'garba_gujarati',
    genre: 'garba_retro',
    energy: 9,
    hookStart: '0:50',
    hookEnd: '1:48',
    hookStartSec: 50,
    hookEndSec: 108,
    youtubeId: '6ZfuNTqbHE8',
    bpm: 132,
    nightPhases: ['peak', 'only_bangers'],
  },
  {
    id: 'trk-40',
    title: 'CHALEYA',
    artists: 'Arijit Singh & Shilpa Rao',
    language: 'hindi',
    genre: 'hindi_romantic',
    energy: 6,
    hookStart: '0:42',
    hookEnd: '1:34',
    hookStartSec: 42,
    hookEndSec: 94,
    youtubeId: 'VAdGW7QDJiU',
    bpm: 112,
    nightPhases: ['warming_up', 'peak', 'winding_down'],
  },
];

export function generatePartySet(
  selectedLanguages: LanguageId[],
  selectedGenres: string[],
  nightPhase: NightPhaseId,
  crowdSize: CrowdSizeId
): {
  tracks: SongTrack[];
  totalPoolSongs: number;
  totalPoolMinutes: number;
} {
  const langs: LanguageId[] = selectedLanguages.length > 0 ? selectedLanguages : ['hindi', 'punjabi'];

  // Filter tracks by selected languages
  let filtered = SONG_CATALOG.filter((song) => langs.includes(song.language));

  // For each language, check if any specific genres were chosen for that language
  filtered = filtered.filter((song) => {
    const langConfig = LANGUAGES.find((l) => l.id === song.language);
    if (!langConfig) return true;
    const langGenreIds = langConfig.genres.map((g) => g.id);
    const chosenForThisLang = selectedGenres.filter((g) => langGenreIds.includes(g));
    // "Optional. Skip a language to take anything in it."
    if (chosenForThisLang.length === 0) return true;
    return chosenForThisLang.includes(song.genre);
  });

  // Sort or prioritize by night phase while keeping screenshot tracks at the top when matching
  const phaseMatches = filtered.filter((song) => song.nightPhases.includes(nightPhase));
  const otherMatches = filtered.filter((song) => !song.nightPhases.includes(nightPhase));

  const combined = [...phaseMatches, ...otherMatches];
  const finalTracks = combined.length > 0 ? combined : SONG_CATALOG.slice(0, 18);

  // Calculate realistic pool count matching the screenshots (e.g., 292 songs · about 336 minutes with the cuts)
  let rawPoolCount = 0;
  langs.forEach((langId) => {
    const langCfg = LANGUAGES.find((l) => l.id === langId);
    if (!langCfg) return;
    const langGenreIds = langCfg.genres.map((g) => g.id);
    const chosenForThisLang = selectedGenres.filter((g) => langGenreIds.includes(g));
    if (chosenForThisLang.length === 0) {
      rawPoolCount += Math.round(langCfg.readyCount * 0.42);
    } else {
      chosenForThisLang.forEach((gId) => {
        const gObj = langCfg.genres.find((g) => g.id === gId);
        if (gObj) rawPoolCount += Math.round(gObj.readyCount * 0.72);
      });
    }
  });

  if (nightPhase === 'only_bangers') {
    rawPoolCount = Math.max(24, Math.round(rawPoolCount * 0.65));
  } else if (nightPhase === 'winding_down') {
    rawPoolCount = Math.max(18, Math.round(rawPoolCount * 0.55));
  }

  if (crowdSize === '20+') {
    rawPoolCount = Math.round(rawPoolCount * 1.05);
  }

  const totalPoolSongs = Math.max(finalTracks.length, rawPoolCount || 292);
  const totalPoolMinutes = Math.round(totalPoolSongs * 1.15);

  return {
    tracks: finalTracks,
    totalPoolSongs,
    totalPoolMinutes,
  };
}
