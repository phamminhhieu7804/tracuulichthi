import { useCallback, useEffect, useState } from 'react';
import { isIosSafari, isRunningStandalone } from '../utils/pwaHelpers';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface UsePwaInstallResult {
  canInstall: boolean;
  isStandalone: boolean;
  isOffline: boolean;
  showIosGuide: boolean;
  triggerInstall: () => Promise<void>;
  closeIosGuide: () => void;
}

/**
 * Manages PWA home-screen install state across Android/Chrome and iOS Safari plus offline detection.
 */
export function usePwaInstall(): UsePwaInstallResult {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  );
  const [isStandalone, setIsStandalone] = useState<boolean>(() => isRunningStandalone());
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [showIosGuide, setShowIosGuide] = useState(false);

  const iosSafari =
    typeof navigator !== 'undefined' &&
    isIosSafari(navigator.userAgent, navigator.maxTouchPoints);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setShowIosGuide(false);
    };
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const triggerInstall = useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }
    if (iosSafari) {
      setShowIosGuide(true);
    }
  }, [deferredPrompt, iosSafari]);

  return {
    canInstall: !isStandalone && (Boolean(deferredPrompt) || iosSafari),
    isStandalone,
    isOffline,
    showIosGuide,
    triggerInstall,
    closeIosGuide: () => setShowIosGuide(false),
  };
}
