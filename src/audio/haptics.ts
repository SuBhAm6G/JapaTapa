export function triggerBeadHaptic(enabled: boolean): void {
  if (!enabled) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(15);
  } catch {
    // Graceful no-op on restricted browsers
  }
}

export function triggerMilestoneHaptic(enabled: boolean): void {
  if (!enabled) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate([30, 60, 40]);
  } catch {
    // Graceful no-op on restricted browsers
  }
}
