import { SongTrack } from '../data/songs';

export interface ChameleonTheme {
  primaryHex: string;
  secondaryHex: string;
  primaryRgb: string; // e.g. "229, 169, 60"
  secondaryRgb: string; // e.g. "244, 63, 94"
  moodLabel: string;
  source: 'artwork' | 'signature';
}

export const DEFAULT_CHAMELEON_THEME: ChameleonTheme = {
  primaryHex: '#E5A93C',
  secondaryHex: '#D97706',
  primaryRgb: '229, 169, 60',
  secondaryRgb: '217, 119, 6',
  moodLabel: 'BRUSHED GOLD · STUDIO DEFAULT',
  source: 'signature',
};

const themeCache = new Map<string, ChameleonTheme>();

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h >= 0 && h < 60) {
    r = c;
    g = x;
    b = 0;
  } else if (h >= 60 && h < 120) {
    r = x;
    g = c;
    b = 0;
  } else if (h >= 120 && h < 180) {
    r = 0;
    g = c;
    b = x;
  } else if (h >= 180 && h < 240) {
    r = 0;
    g = x;
    b = c;
  } else if (h >= 240 && h < 300) {
    r = x;
    g = 0;
    b = c;
  } else {
    r = c;
    g = 0;
    b = x;
  }

  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;

  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rNorm:
        h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0);
        break;
      case gNorm:
        h = (bNorm - rNorm) / d + 2;
        break;
      case bNorm:
        h = (rNorm - gNorm) / d + 4;
        break;
    }
    h *= 60;
  }

  return [h, s, l];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function getHueMoodName(hue: number): string {
  if (hue < 22 || hue >= 342) return 'CRIMSON PULSE · ARTWORK SYNC';
  if (hue < 52) return 'MOLTEN AMBER · ARTWORK SYNC';
  if (hue < 75) return 'SOLAR GOLD · ARTWORK SYNC';
  if (hue < 160) return 'EMERALD NEON · ARTWORK SYNC';
  if (hue < 210) return 'CYBER CYAN · ARTWORK SYNC';
  if (hue < 260) return 'ELECTRIC COBALT · ARTWORK SYNC';
  if (hue < 305) return 'ULTRAVIOLET · ARTWORK SYNC';
  return 'VELVET MAGENTA · ARTWORK SYNC';
}

/**
 * Provides an instant, deterministic luxury color palette tuned to the track's genre and language
 * before artwork loads or when playing in Offline Synth mode.
 */
export function getSignatureThemeForTrack(track?: SongTrack | null): ChameleonTheme {
  if (!track) return DEFAULT_CHAMELEON_THEME;

  const genre = track.genre.toLowerCase();
  const lang = track.language;

  if (genre.includes('sufi') || genre.includes('romantic')) {
    return {
      primaryHex: '#F43F5E',
      secondaryHex: '#E5A93C',
      primaryRgb: '244, 63, 94',
      secondaryRgb: '229, 169, 60',
      moodLabel: 'VELVET CRIMSON · LATE-NIGHT WARMTH',
      source: 'signature',
    };
  }

  if (genre.includes('hip-hop') || genre.includes('rap')) {
    return {
      primaryHex: '#A855F7',
      secondaryHex: '#38BDF8',
      primaryRgb: '168, 85, 247',
      secondaryRgb: '56, 189, 248',
      moodLabel: 'ULTRAVIOLET BASS · DESI HIP-HOP',
      source: 'signature',
    };
  }

  if (genre.includes('retro') || genre.includes('disco') || genre.includes('throwback')) {
    return {
      primaryHex: '#FB923C',
      secondaryHex: '#F43F5E',
      primaryRgb: '251, 146, 60',
      secondaryRgb: '244, 63, 94',
      moodLabel: 'ANALOG COPPER · RETRO DISCO',
      source: 'signature',
    };
  }

  if (lang === 'english' || genre.includes('house') || genre.includes('electronic')) {
    return {
      primaryHex: '#38BDF8',
      secondaryHex: '#818CF8',
      primaryRgb: '56, 189, 248',
      secondaryRgb: '129, 140, 248',
      moodLabel: 'ELECTRIC COBALT · MAINFLOOR CLUB',
      source: 'signature',
    };
  }

  if (lang === 'tamil_telugu' || genre.includes('kuthu')) {
    return {
      primaryHex: '#2DD4BF',
      secondaryHex: '#E5A93C',
      primaryRgb: '45, 212, 191',
      secondaryRgb: '229, 169, 60',
      moodLabel: 'EMERALD KUTHU · PERCUSSION PEAK',
      source: 'signature',
    };
  }

  if (lang === 'garba_gujarati' || genre.includes('garba')) {
    return {
      primaryHex: '#F97316',
      secondaryHex: '#FACC15',
      primaryRgb: '249, 115, 22',
      secondaryRgb: '250, 204, 21',
      moodLabel: 'FESTIVAL VERMILION · DHOL PEAK',
      source: 'signature',
    };
  }

  if (lang === 'punjabi') {
    return {
      primaryHex: '#F59E0B',
      secondaryHex: '#EF4444',
      primaryRgb: '245, 158, 11',
      secondaryRgb: '239, 68, 68',
      moodLabel: 'MOLTEN AMBER · PUNJABI ANTHEM',
      source: 'signature',
    };
  }

  return {
    primaryHex: '#E5A93C',
    secondaryHex: '#F97316',
    primaryRgb: '229, 169, 60',
    secondaryRgb: '249, 115, 22',
    moodLabel: 'CHAMBER GOLD · BOLLYWOOD PEAK',
    source: 'signature',
  };
}

/**
 * Extracts the dominant vibrant studio lighting palette directly from an Apple Music album cover URL
 * using an offscreen HTML5 Canvas, normalizing saturation & lightness for dark-luxury contrast.
 */
export async function extractChameleonTheme(
  artworkUrl: string | null,
  track?: SongTrack | null
): Promise<ChameleonTheme> {
  const fallback = getSignatureThemeForTrack(track);
  if (!artworkUrl) return fallback;

  const cacheKey = `${artworkUrl}-${track?.id || ''}`;
  const cached = themeCache.get(cacheKey);
  if (cached) return cached;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';

    const timeoutId = window.setTimeout(() => {
      resolve(fallback);
    }, 2500);

    img.onload = () => {
      window.clearTimeout(timeoutId);
      try {
        const canvas = document.createElement('canvas');
        const size = 36;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(fallback);
          return;
        }

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        // 12 hue buckets (30deg each)
        const buckets = Array.from({ length: 12 }, () => ({
          weight: 0,
          hueSum: 0,
          satSum: 0,
          count: 0,
        }));

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 180) continue;

          const [h, s, l] = rgbToHsl(r, g, b);
          // Skip near-black, near-white, or desaturated gray pixels
          if (l < 0.16 || l > 0.86 || s < 0.22) continue;

          const bucketIndex = Math.min(11, Math.floor(h / 30));
          // Favor high-saturation, mid-luminance vibrant pixels
          const vibranceWeight = s * s * (1 - Math.abs(l - 0.52));
          buckets[bucketIndex].weight += vibranceWeight;
          buckets[bucketIndex].hueSum += h * vibranceWeight;
          buckets[bucketIndex].satSum += s * vibranceWeight;
          buckets[bucketIndex].count += 1;
        }

        const sorted = [...buckets]
          .map((b, idx) => ({ ...b, idx }))
          .sort((a, b) => b.weight - a.weight);

        if (sorted[0].weight <= 0.05) {
          // Monochrome cover art -> use signature track theme
          themeCache.set(cacheKey, fallback);
          resolve(fallback);
          return;
        }

        const primaryHue = sorted[0].hueSum / sorted[0].weight;
        const rawSat = sorted[0].satSum / sorted[0].weight;
        // Clamp into a rich, luminous studio lighting range so it always pops on #070709
        const finalSat = Math.min(0.92, Math.max(0.74, rawSat * 1.15));
        const finalLight = primaryHue > 200 && primaryHue < 285 ? 0.66 : 0.60;

        const [pR, pG, pB] = hslToRgb(primaryHue, finalSat, finalLight);

        // Pick secondary hue either from 2nd distinct bucket or +38deg analogous shift
        let secondaryHue = (primaryHue + 38) % 360;
        if (sorted[1] && sorted[1].weight > sorted[0].weight * 0.28) {
          secondaryHue = sorted[1].hueSum / sorted[1].weight;
        }
        const [sR, sG, sB] = hslToRgb(secondaryHue, Math.max(0.7, finalSat - 0.06), 0.56);

        const theme: ChameleonTheme = {
          primaryHex: rgbToHex(pR, pG, pB),
          secondaryHex: rgbToHex(sR, sG, sB),
          primaryRgb: `${pR}, ${pG}, ${pB}`,
          secondaryRgb: `${sR}, ${sG}, ${sB}`,
          moodLabel: getHueMoodName(primaryHue),
          source: 'artwork',
        };

        themeCache.set(cacheKey, theme);
        resolve(theme);
      } catch {
        resolve(fallback);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timeoutId);
      resolve(fallback);
    };

    img.src = artworkUrl;
  });
}
