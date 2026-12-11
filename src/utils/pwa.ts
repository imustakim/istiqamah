export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const INSTALL_DISMISSED_KEY = 'istiqamah_install_dismissed_v1';
const BACKUP_SNOOZE_UNTIL_KEY = 'istiqamah_backup_snooze_until_v1';

/**
 * Returns true when running as an installed Home Screen / standalone web app.
 */
export function isStandaloneMode(win: Window | undefined = typeof window !== 'undefined' ? window : undefined): boolean {
  if (!win) return false;
  try {
    const displayStandalone = win.matchMedia?.('(display-mode: standalone)')?.matches ?? false;
    const iosStandalone =
      (win.navigator as Navigator & { standalone?: boolean })?.standalone === true;
    return displayStandalone || iosStandalone;
  } catch {
    return false;
  }
}

/**
 * Detects iOS / iPadOS Safari (excluding third-party iOS browsers like Chrome/Firefox/Edge).
 */
export function isIOSSafari(
  userAgent: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
  maxTouchPoints: number = typeof navigator !== 'undefined' ? navigator.maxTouchPoints ?? 0 : 0
): boolean {
  if (!userAgent) return false;
  const isIOSDevice =
    /iPad|iPhone|iPod/i.test(userAgent) ||
    (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);
  if (!isIOSDevice) return false;
  const isSafari = /Safari/i.test(userAgent);
  const isThirdPartyIOSBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(userAgent);
  return isSafari && !isThirdPartyIOSBrowser;
}

export function detectInstallPlatform(
  win: Window | undefined = typeof window !== 'undefined' ? window : undefined
): 'standalone' | 'ios-safari' | 'other' {
  if (isStandaloneMode(win)) return 'standalone';
  const ua = win?.navigator?.userAgent ?? '';
  const touchPoints = win?.navigator?.maxTouchPoints ?? 0;
  if (isIOSSafari(ua, touchPoints)) return 'ios-safari';
  return 'other';
}

/**
 * Silently requests persistent storage so mobile browsers avoid evicting localStorage.
 */
export async function requestPersistentStorage(
  nav: Navigator | undefined = typeof navigator !== 'undefined' ? navigator : undefined
): Promise<boolean> {
  try {
    if (!nav?.storage?.persist) return false;
    return await nav.storage.persist();
  } catch {
    return false;
  }
}

export function isInstallBannerDismissed(): boolean {
  try {
    return localStorage.getItem(INSTALL_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissInstallBanner(): void {
  try {
    localStorage.setItem(INSTALL_DISMISSED_KEY, '1');
  } catch {
    // Ignore storage failures
  }
}

export function isBackupReminderSnoozed(now: Date = new Date()): boolean {
  try {
    const raw = localStorage.getItem(BACKUP_SNOOZE_UNTIL_KEY);
    if (!raw) return false;
    const until = Date.parse(raw);
    return Number.isFinite(until) && now.getTime() < until;
  } catch {
    return false;
  }
}

export function snoozeBackupReminder(days: number = 7, now: Date = new Date()): void {
  try {
    const until = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    localStorage.setItem(BACKUP_SNOOZE_UNTIL_KEY, until.toISOString());
  } catch {
    // Ignore storage failures
  }
}
