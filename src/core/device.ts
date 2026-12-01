/** Bulletproof touch-primary device check (mobile browsers, tablets, Android APK WebViews — NEVER triggers on PC itch.io iframes!) */
export function isTouchPrimaryDevice(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile|wv\)/i.test(navigator.userAgent || '')) {
    return true;
  }
  if (typeof window.matchMedia === 'function') {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const noHover = window.matchMedia('(hover: none)').matches;
    if (coarse && !fine) return true;
    if (noHover && !fine) return true;
    if ((navigator.maxTouchPoints || 0) > 0 && !fine) return true;
  }
  return false;
}

/** Lightweight runtime mobile/touch detection (excludes desktop mouse users in small itch.io / windowed iframes!) */
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  if (isTouchPrimaryDevice()) return true;
  const hasFineMouse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches;
  return !hasFineMouse && Math.min(window.innerWidth || 1024, window.innerHeight || 768) <= 540;
}

/** Caps devicePixelRatio to 1 on mobile/touch (cuts GPU fill-rate by 2.25x-9x while pixel-art stays razor-sharp) and 2 on desktop */
export function getOptimalDpr(): number {
  if (typeof window === 'undefined') return 1;
  const raw = window.devicePixelRatio || 1;
  return isTouchPrimaryDevice() ? 1 : Math.min(raw, 2);
}
