/**
 * Ultra-lightweight, zero-cookie, 100% invisible visit & traffic-source beacon for GitHub Pages.
 * - Strictly runs ONLY on alexg11r.github.io (zero network requests in Desktop .exe, Android APK, localhost, Y8, or Yandex).
 * - Uses LibreCounter's open /count endpoint (no cookies, no IP storage, zero UI, zero console errors if blocked).
 * - Encodes edition + traffic source (UTM / Referrer / direct) into the virtual page path so the dashboard at
 *   https://librecounter.org/alexg11r.github.io/show shows visits by day, edition, source, country, OS & browser.
 */

const SESSION_KEY = 'sa_visit_logged_v1';
const TRACKED_HOST = 'alexg11r.github.io';

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^www\./, '')
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
}

function normalizeSourceHost(host: string): string {
  const h = host.toLowerCase().replace(/^(www\.|m\.|l\.|lm\.)/, '');
  if (h === 't.me' || h.endsWith('.telegram.org') || h === 'telegram.me') return 'telegram';
  if (h === 'youtu.be' || h === 'youtube.com' || h.endsWith('.youtube.com')) return 'youtube';
  if (h === 'boosty.to' || h.endsWith('.boosty.to')) return 'boosty';
  if (h === 'vk.com' || h === 'vk.ru' || h.endsWith('.vk.com')) return 'vk';
  if (h === 'itch.io' || h.endsWith('.itch.io')) return 'itch-io';
  if (h === 'x.com' || h === 't.co' || h === 'twitter.com') return 'x-twitter';
  if (h === 'reddit.com' || h.endsWith('.reddit.com')) return 'reddit';
  if (h === 'pikabu.ru') return 'pikabu';
  if (h === 'dtf.ru') return 'dtf';
  if (h === 'habr.com') return 'habr';
  if (h === 'ya.ru' || h.includes('yandex.')) return 'yandex';
  if (h.startsWith('google.') || h.includes('.google.')) return 'google';
  if (h === 'github.com' || h === 'alexg11r.github.io') return 'github';
  return sanitizeSlug(h) || 'other';
}

function detectTrafficSource(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const utm = params.get('utm_source') || params.get('ref') || params.get('from');
    if (utm && utm.trim()) {
      const clean = sanitizeSlug(utm.trim());
      if (clean) return `utm-${clean}`;
    }
    if (document.referrer) {
      const refUrl = new URL(document.referrer);
      if (refUrl.hostname) {
        return normalizeSourceHost(refUrl.hostname);
      }
    }
  } catch {
    // Ignore malformed URLs or referrer restrictions
  }
  return 'direct';
}

function detectEditionSlug(): string {
  const firstSeg = window.location.pathname
    .split('/')
    .map((s) => s.trim())
    .find((s) => s.length > 0);
  return sanitizeSlug(firstSeg || 'sugar-ants') || 'sugar-ants';
}

export function trackSilentVisit() {
  try {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    if (window.location.hostname.toLowerCase() !== TRACKED_HOST) return;

    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') return;
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Proceed even if sessionStorage is unavailable
    }

    const edition = detectEditionSlug();
    const source = detectTrafficSource();
    const virtualUrl = `https://${TRACKED_HOST}/${edition}/from/${source}`;
    const endpoint = `https://librecounter.org/count?url=${encodeURIComponent(virtualUrl)}`;

    window.setTimeout(() => {
      try {
        void fetch(endpoint, {
          method: 'GET',
          mode: 'no-cors',
          keepalive: true,
          cache: 'no-store',
          credentials: 'omit'
        }).catch(() => {});
      } catch {
        // Silent fail — never disturb the player
      }
    }, 450);
  } catch {
    // Silent fail
  }
}
