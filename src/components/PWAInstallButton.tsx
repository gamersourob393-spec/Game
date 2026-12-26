import { useState } from 'react';
import { Copy, Check, Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({
  fullWidth = false,
  label = 'Add to Home Screen',
}: {
  fullWidth?: boolean;
  label?: string;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`sky-pill-btn min-h-[42px] px-4 rounded-xl font-display font-bold text-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
          fullWidth ? 'w-full' : ''
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        {label}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#021222]/85 backdrop-blur-sm animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="neon-card rounded-2xl w-full max-w-sm p-5 space-y-4 relative">
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Close install guide"
              className="absolute top-3.5 right-3.5 text-sky-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5">
              <img
                src="/pwa-192x192.png"
                alt="Nexus Play"
                className="w-10 h-10 rounded-xl border border-[#42BFF0]/40 shrink-0"
              />
              <div>
                <h3 className="font-display font-bold text-base text-white leading-tight">
                  Add to Home Screen
                </h3>
                <p className="text-[11px] text-[#50D0E8]">Install Nexus Play like an app</p>
              </div>
            </div>

            {isIOS ? (
              <ol className="text-xs text-sky-100/90 space-y-2 list-decimal list-inside leading-relaxed">
                <li>
                  <strong>Safari</strong> ব্রাউজারে এই লিংকটি খুলুন।
                </li>
                <li>
                  নিচের <strong>Share (↑)</strong> বাটনে চাপুন।
                </li>
                <li>
                  <strong>Add to Home Screen</strong> সিলেক্ট করে <strong>Add</strong> চাপুন।
                </li>
              </ol>
            ) : (
              <ol className="text-xs text-sky-100/90 space-y-2 list-decimal list-inside leading-relaxed">
                <li>
                  নিচের <strong>Copy Link</strong> চেপে <strong>Chrome</strong> ব্রাউজারে পেস্ট করে খুলুন।
                </li>
                <li>
                  উপরে ডানপাশের <strong>⋮ (তিন ডট মেনু)</strong> চাপুন।
                </li>
                <li>
                  <strong>Add to Home screen</strong> বা <strong>Install app</strong> সিলেক্ট করে <strong>Install</strong> চাপুন।
                </li>
              </ol>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/45 text-xs font-semibold text-[#50D0E8] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Link Copied' : 'Copy Link'}
              </button>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="coral-cta-btn flex-1 min-h-[42px] px-3 rounded-xl font-display font-bold text-xs cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function PWAInstallBanner() {
  const { isInstalled } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);

  if (isInstalled || dismissed) return null;

  return (
    <div className="neon-card rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <Smartphone className="w-5 h-5 text-[#50D0E8] shrink-0" />
        <div className="min-w-0">
          <p className="font-display font-bold text-xs sm:text-sm text-white truncate">
            Add Nexus Play to Home Screen
          </p>
          <p className="text-[11px] text-sky-200/70 truncate">
            Instant full-screen launch on your phone
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <PWAInstallButton label="Add" />
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss install banner"
          className="w-8 h-8 rounded-lg text-sky-200/60 hover:text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[60] px-3.5 py-2 rounded-xl bg-[#F4474B] text-white text-xs font-semibold flex items-center gap-2 shadow-lg whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5" />
      Offline Mode — Cached data active
    </div>
  );
}
