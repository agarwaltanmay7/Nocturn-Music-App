import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Smartphone, Share, PlusSquare, CheckCircle2, Download, WifiOff } from 'lucide-react';
import { hapticTap } from '../utils/haptics';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function useMobileInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const triggerInstall = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    canPromptAndroidInstall: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    triggerInstall,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-16 sm:bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-amber-500/95 px-3.5 py-1.5 text-xs font-semibold text-[#070709] shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Synth Engine &amp; Saved Mixes Active</span>
    </div>
  );
};

interface PWAInstallButtonProps {
  onOpenInstallGuide: () => void;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  onOpenInstallGuide,
  compact = false,
}) => {
  const { canPromptAndroidInstall, isInstalled, triggerInstall } = useMobileInstall();

  if (isInstalled) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={async () => {
        hapticTap();
        if (canPromptAndroidInstall) {
          await triggerInstall();
        } else {
          onOpenInstallGuide();
        }
      }}
      className={
        compact
          ? 'min-h-[36px] px-2.5 py-1.5 rounded-lg border border-white/15 hover:border-[#E5A93C] bg-white/[0.04] text-[11px] font-semibold text-zinc-200 hover:text-[#E5A93C] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0'
          : 'px-3 py-1.5 rounded-xl border border-[#E5A93C]/40 bg-[#E5A93C]/10 hover:bg-[#E5A93C]/20 text-xs font-semibold text-[#E5A93C] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0'
      }
      title="Install NOCTURN to your Phone Home Screen for full-screen standalone mode"
    >
      <Download className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
      <span>Install App</span>
    </button>
  );
};

interface MobileInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileInstallModal: React.FC<MobileInstallModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { canPromptAndroidInstall, isInstalled, isIOS, triggerInstall } = useMobileInstall();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 330, damping: 29, mass: 0.8 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-[#0E1016] border-t sm:border border-white/[0.1] rounded-t-3xl sm:rounded-2xl p-6 sm:p-7 pb-safe relative shadow-[0_-20px_80px_rgba(0,0,0,0.85)]"
          >
            {/* Mobile Bottom Sheet Grab Handle */}
            <div className="w-10 h-1.5 bg-white/15 rounded-full mx-auto mb-5 sm:hidden" />

            <button
              onClick={onClose}
              className="absolute top-5 right-5 w-11 h-11 rounded-full border border-white/10 hover:border-white/30 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Close mobile guide"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-widest text-[#E5A93C]">
              <Smartphone className="w-4 h-4" />
              <span>INSTALL AS PHONE APP</span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F3EF] mt-2">
              Full-Screen Phone App
            </h2>
            <p className="text-zinc-400 text-sm mt-2 leading-relaxed">
              Install NOCTURN onto your iPhone or Android home screen for full-screen standalone playback, Car Bluetooth &amp; Lock-Screen controls, and Screen Wake Lock.
            </p>

            {/* Built-in Mobile Capabilities */}
            <div className="mt-5 space-y-2.5 bg-[#070709] border border-white/[0.06] rounded-xl p-4 text-xs text-zinc-300">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#E5A93C] shrink-0" />
                <span>
                  <strong>Lock Screen &amp; Car Bluetooth Controls:</strong> Skip songs and pause from your phone lock screen, AirPods, or CarPlay / Android Auto.
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#E5A93C] shrink-0" />
                <span>
                  <strong>Keep Screen Awake Mode:</strong> Keeps your phone display awake on a car dashboard or party table while music plays.
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#E5A93C] shrink-0" />
                <span>
                  <strong>Auto-Save &amp; Offline Synth Fallback:</strong> Automatically saves your active playlist and custom mixes on your phone.
                </span>
              </div>
            </div>

            {isInstalled ? (
              <div className="mt-6 p-4 rounded-xl bg-[#E5A93C]/10 border border-[#E5A93C]/30 text-xs text-[#E5A93C] text-center font-medium">
                NOCTURN is installed on your Home Screen.
              </div>
            ) : canPromptAndroidInstall ? (
              <button
                type="button"
                onClick={async () => {
                  await triggerInstall();
                  onClose();
                }}
                className="mt-6 w-full min-h-[48px] rounded-xl bg-[#E5A93C] text-[#070709] text-sm font-bold uppercase tracking-wider hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Install App to Home Screen</span>
              </button>
            ) : (
              <div className="mt-5 p-4 rounded-xl bg-[#13151E] border border-white/[0.07]">
                <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#E5A93C] mb-2">
                  {isIOS ? 'ADD TO IPHONE HOME SCREEN' : 'ADD TO MOBILE HOME SCREEN'}
                </div>
                <ol className="text-xs text-zinc-300 space-y-2">
                  <li className="flex items-center gap-2">
                    <Share className="w-4 h-4 text-[#E5A93C] shrink-0" />
                    <span>
                      1. Tap the <strong>Share</strong> (iOS Safari) or <strong>Menu ⋮</strong> (Android Chrome) button.
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <PlusSquare className="w-4 h-4 text-[#E5A93C] shrink-0" />
                    <span>
                      2. Select <strong>Add to Home Screen</strong> for full-screen standalone app mode.
                    </span>
                  </li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full min-h-[46px] rounded-xl border border-white/15 text-zinc-300 hover:text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Got It
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
