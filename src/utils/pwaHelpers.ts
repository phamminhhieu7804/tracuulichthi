/**
 * Detects whether the current browser is iOS/iPadOS Safari (which lacks beforeinstallprompt).
 */
export function isIosSafari(userAgent: string, maxTouchPoints = 0): boolean {
  const isIosDevice =
    /iPad|iPhone|iPod/i.test(userAgent) ||
    (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);
  if (!isIosDevice) {
    return false;
  }
  const isOtherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(userAgent);
  return !isOtherBrowser && /Safari/i.test(userAgent);
}

/**
 * Checks whether the web app is running as an installed standalone PWA.
 */
export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    nav.standalone === true
  );
}

/**
 * Displays a notification via active Service Worker registration on mobile, falling back to Notification API.
 */
export async function showExamNotification(title: string, body: string): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return;
  }
  if (Notification.permission !== 'granted') {
    return;
  }

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, {
        body,
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
      });
      return;
    }
  } catch {
    // Fall back to standard Notification constructor if Service Worker is unavailable.
  }

  new Notification(title, { body });
}
