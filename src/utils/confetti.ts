import confetti from 'canvas-confetti';

const BRASS_PALETTE = ['#8A6427', '#C29B52', '#8C8C86', '#E4E4DF', '#141413'];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Restrained celebratory shimmer reserved strictly for completing all 5 daily prayers
 * or finishing a 100% habit day. Honors prefers-reduced-motion.
 */
export function fireMilestoneCelebration() {
  if (prefersReducedMotion()) return;
  try {
    confetti({
      particleCount: 24,
      spread: 48,
      startVelocity: 24,
      gravity: 0.92,
      scalar: 0.78,
      ticks: 130,
      origin: { y: 0.8 },
      colors: BRASS_PALETTE
    });
  } catch {
    // Ignore in environments without canvas
  }
}
