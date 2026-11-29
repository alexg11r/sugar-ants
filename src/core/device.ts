/** Lightweight runtime mobile/touch detection for FPS, DPR, bloom & touch UI optimizations */
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const narrow = Math.min(window.innerWidth || 1024, window.innerHeight || 768) <= 768;
  return coarse || narrow;
}

/** Bulletproof touch-primary device check (mobile browsers, tablets, Android APK WebViews) */
export function isTouchPrimaryDevice(): boolean {
  if (typeof window === 'undefined') return false;
  if (isMobileDevice()) return true;
  if (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile|wv\)/i.test(navigator.userAgent || '')) {
    return true;
  }
  if (typeof window.matchMedia === 'function') {
    if (window.matchMedia('(hover: none)').matches) return true;
    if ((navigator.maxTouchPoints || 0) > 0 && !window.matchMedia('(pointer: fine)').matches) return true;
  }
  return false;
}

/** Caps devicePixelRatio to 1 on mobile/touch (cuts GPU fill-rate by 2.25x-9x while pixel-art stays razor-sharp) and 2 on desktop */
export function getOptimalDpr(): number {
  if (typeof window === 'undefined') return 1;
  const raw = window.devicePixelRatio || 1;
  return isTouchPrimaryDevice() ? 1 : Math.min(raw, 2);
}
