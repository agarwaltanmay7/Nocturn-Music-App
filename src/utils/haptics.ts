/**
 * Subtle tactile haptic feedback utility for smartphones (Android Chrome & supported WebViews).
 * Silently no-ops on desktop or unsupported browsers.
 */

let lastTickTime = 0;

function safeVibrate(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on unsupported devices
  }
}

/** Crisp 8ms single tap for selections, toggles, and sheet open/close */
export function hapticTap(): void {
  safeVibrate(8);
}

/** Ultra-short 4ms rotary encoder tick (throttled) for waveform scrubbing & swipe thresholds */
export function hapticTick(): void {
  const now = performance.now();
  if (now - lastTickTime < 36) return;
  lastTickTime = now;
  safeVibrate(4);
}

/** Energetic double-pulse for major actions: Drop Next Hook, Play Next queue, Approve Set, Test Mix */
export function hapticAction(): void {
  safeVibrate([12, 28, 16]);
}

/** Distinct tactile pulse when swiping left to remove a track from the set */
export function hapticRemove(): void {
  safeVibrate([18, 36, 10]);
}
