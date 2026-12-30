/**
 * Lightweight browser-native security helpers.
 * Uses Web Crypto SHA-256 with per-user random salt so passwords are never stored in plaintext.
 */

export function randomSalt(length = 16): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic digest only if SubtleCrypto is unavailable
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const SAFE_RASTER_DATA_IMAGE_RE =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i;

export function isSafeUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  // Allow relative local assets (e.g. /src/assets/... or /assets/...)
  if (trimmed.startsWith('/')) return true;
  // Allow safe raster data URIs for uploaded software icons (no SVG scripts)
  if (SAFE_RASTER_DATA_IMAGE_RE.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function fileToResizedLogoDataUrl(file: File, maxSize = 128): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not supported.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function sanitizeExternalUrl(url?: string): string {
  if (!url) return '#';
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '#';
  }
  return '#';
}

export function formatCount(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}k`;
  return String(count);
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string, lang: 'en' | 'bn' = 'en'): string {
  try {
    return new Date(iso).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  } catch {
    return iso;
  }
}

export interface PasswordStrengthResult {
  hasMinLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  passedCount: number;
  segments: 0 | 1 | 2 | 3;
  level: 'empty' | 'weak' | 'medium' | 'strong';
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9\s]/.test(password);

  const passedCount = [hasMinLength, hasUpper, hasLower, hasNumber, hasSymbol].filter(Boolean).length;

  if (!password) {
    return {
      hasMinLength,
      hasUpper,
      hasLower,
      hasNumber,
      hasSymbol,
      passedCount: 0,
      segments: 0,
      level: 'empty',
    };
  }

  if (passedCount === 5) {
    return {
      hasMinLength,
      hasUpper,
      hasLower,
      hasNumber,
      hasSymbol,
      passedCount,
      segments: 3,
      level: 'strong',
    };
  }

  if (passedCount >= 3 && password.length >= 6) {
    return {
      hasMinLength,
      hasUpper,
      hasLower,
      hasNumber,
      hasSymbol,
      passedCount,
      segments: 2,
      level: 'medium',
    };
  }

  return {
    hasMinLength,
    hasUpper,
    hasLower,
    hasNumber,
    hasSymbol,
    passedCount,
    segments: 1,
    level: 'weak',
  };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export type DetectedDevice = 'Windows' | 'Android' | 'Mac' | 'Linux' | 'iOS' | 'Unknown';

export function detectVisitorDevice(): DetectedDevice {
  if (typeof navigator === 'undefined') return 'Unknown';
  const ua = `${navigator.userAgent || ''} ${navigator.platform || ''}`.toLowerCase();
  if (/android/.test(ua)) return 'Android';
  if (/iphone|ipad|ipod/.test(ua)) return 'iOS';
  if (/win/.test(ua)) return 'Windows';
  if (/mac/.test(ua)) return 'Mac';
  if (/linux|x11/.test(ua)) return 'Linux';
  return 'Unknown';
}

export function getDownloadUrlForPlatform(
  item: {
    platforms: string[];
    directDownloadUrl?: string;
    platformDownloadUrls?: Record<string, string | undefined>;
  },
  platform: string
): string {
  const perPlat = item.platformDownloadUrls?.[platform]?.trim();
  if (perPlat) return perPlat;

  const hasAnyPerPlatform = Boolean(
    item.platformDownloadUrls &&
      Object.values(item.platformDownloadUrls).some((v) => Boolean(v && v.trim()))
  );
  if (!hasAnyPerPlatform && item.platforms.includes(platform) && item.directDownloadUrl?.trim()) {
    return item.directDownloadUrl.trim();
  }
  return '';
}

export function getAvailableDownloadPlatforms(item: {
  platforms: string[];
  directDownloadUrl?: string;
  platformDownloadUrls?: Record<string, string | undefined>;
}): string[] {
  const hasAnyPerPlatform = Boolean(
    item.platformDownloadUrls &&
      Object.values(item.platformDownloadUrls).some((v) => Boolean(v && v.trim()))
  );
  if (hasAnyPerPlatform && item.platformDownloadUrls) {
    return item.platforms.filter((p) => Boolean(item.platformDownloadUrls?.[p]?.trim()));
  }
  return item.directDownloadUrl?.trim() ? [...item.platforms] : [];
}

/**
 * Returns true for app store / web landing pages (such as Google Play Store)
 * that block hidden iframe downloads via X-Frame-Options and must be opened directly.
 */
export function isStoreLandingPageUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    if (
      host === 'play.google.com' ||
      host.endsWith('.play.google.com') ||
      host === 'apps.apple.com' ||
      host === 'apps.microsoft.com' ||
      host === 'snapcraft.io' ||
      host === 'flathub.org'
    ) {
      return true;
    }
    if (host === 'f-droid.org' && !path.endsWith('.apk')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

