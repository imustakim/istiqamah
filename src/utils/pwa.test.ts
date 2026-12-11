import { describe, expect, it } from 'vitest';
import {
  detectInstallPlatform,
  isIOSSafari,
  isStandaloneMode,
  requestPersistentStorage
} from './pwa';

describe('PWA platform helpers', () => {
  it('identifies iPhone and iPadOS Safari while excluding third-party iOS browsers and macOS desktop', () => {
    const iphoneSafari =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
    const ipadDesktopMode =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
    const iosChrome =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0.0.0 Mobile/15E148 Safari/604.1';
    const androidChrome =
      'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

    expect(isIOSSafari(iphoneSafari, 5)).toBe(true);
    expect(isIOSSafari(ipadDesktopMode, 5)).toBe(true);
    expect(isIOSSafari(ipadDesktopMode, 0)).toBe(false);
    expect(isIOSSafari(iosChrome, 5)).toBe(false);
    expect(isIOSSafari(androidChrome, 5)).toBe(false);
  });

  it('detects standalone mode from display-mode media query or navigator.standalone', () => {
    const iosStandaloneWin = {
      matchMedia: () => ({ matches: false }) as MediaQueryList,
      navigator: { standalone: true, userAgent: 'iPhone Safari' }
    } as unknown as Window;

    const desktopStandaloneWin = {
      matchMedia: (q: string) => ({ matches: q === '(display-mode: standalone)' }) as MediaQueryList,
      navigator: { userAgent: 'Chrome' }
    } as unknown as Window;

    const browserWin = {
      matchMedia: () => ({ matches: false }) as MediaQueryList,
      navigator: {
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
        maxTouchPoints: 5
      }
    } as unknown as Window;

    expect(isStandaloneMode(iosStandaloneWin)).toBe(true);
    expect(detectInstallPlatform(iosStandaloneWin)).toBe('standalone');
    expect(isStandaloneMode(desktopStandaloneWin)).toBe(true);
    expect(isStandaloneMode(browserWin)).toBe(false);
    expect(detectInstallPlatform(browserWin)).toBe('ios-safari');
  });

  it('safely handles requestPersistentStorage with and without storage.persist()', async () => {
    expect(await requestPersistentStorage({} as Navigator)).toBe(false);

    const grantedNav = {
      storage: {
        persist: async () => true
      }
    } as unknown as Navigator;
    expect(await requestPersistentStorage(grantedNav)).toBe(true);
  });
});
