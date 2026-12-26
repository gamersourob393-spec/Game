import { useState } from 'react';
import { X, Star, Download, Check, HardDrive, Code2, ShieldCheck, ExternalLink } from 'lucide-react';
import { GameItem } from '../lib/types';
import { GameArtwork } from './GameArtwork';

interface GameDetailModalProps {
  game: GameItem | null;
  installed: boolean;
  onClose: () => void;
  onInstall: (game: GameItem) => Promise<void>;
}

export function GameDetailModal({ game, installed, onClose, onInstall }: GameDetailModalProps) {
  const [installing, setInstalling] = useState(false);
  const [downloadStarted, setDownloadStarted] = useState(false);

  if (!game) return null;

  async function handleInstallClick() {
    if (!game) return;
    setInstalling(true);
    try {
      await onInstall(game);
      setDownloadStarted(true);
    } finally {
      setInstalling(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#021222]/80 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-detail-title"
    >
      <div className="neon-card rounded-t-3xl sm:rounded-2xl w-full max-w-lg max-h-[88dvh] overflow-y-auto no-scrollbar relative">
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          <GameArtwork src={game.imageUrl} alt={game.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#052440] via-[#052440]/25 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close game details"
            className="absolute top-3.5 right-3.5 w-10 h-10 rounded-full bg-[#031b31]/80 backdrop-blur border border-[#42BFF0]/40 text-white flex items-center justify-center cursor-pointer hover:bg-[#063256]"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-3 left-4 right-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#50D0E8]">
              <span>{game.genre}</span>
              <span aria-hidden="true">·</span>
              <span>{game.releaseType === 'new' ? 'New Release' : 'Classic'}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#F778E8] tabular-nums">
                {game.rating.toFixed(1)}
                <Star className="w-3.5 h-3.5 fill-current" />
              </span>
            </div>
            <h2 id="game-detail-title" className="font-display text-2xl font-bold text-white tracking-wide mt-0.5">
              {game.title}
            </h2>
          </div>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl bg-[#031b31]/80 border border-[#42BFF0]/25 p-3">
              <HardDrive className="w-4 h-4 text-[#50D0E8] mx-auto mb-1" />
              <div className="text-xs font-semibold text-white tabular-nums">{game.sizeLabel || '1.4 GB'}</div>
              <div className="text-[11px] text-sky-200/60">Size</div>
            </div>
            <div className="rounded-xl bg-[#031b31]/80 border border-[#42BFF0]/25 p-3">
              <Code2 className="w-4 h-4 text-[#42BFF0] mx-auto mb-1" />
              <div className="text-xs font-semibold text-white tabular-nums">{game.version || '1.0.0'}</div>
              <div className="text-[11px] text-sky-200/60">Version</div>
            </div>
            <div className="rounded-xl bg-[#031b31]/80 border border-[#42BFF0]/25 p-3">
              <Download className="w-4 h-4 text-[#F18473] mx-auto mb-1" />
              <div className="text-xs font-semibold text-white tabular-nums">
                {(game.downloads ?? 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-sky-200/60">Installs</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-[#50D0E8] tracking-wide">ABOUT THIS GAME</h3>
            <p className="text-sm text-sky-50/85 leading-relaxed">
              {game.description || game.subtitle || 'Action-packed mobile title curated for Nexus Play.'}
            </p>
            <div className="flex items-center gap-2 text-xs text-sky-200/65 pt-1">
              <ShieldCheck className="w-4 h-4 text-[#50D0E8]" />
              <span>Developer: {game.developer || 'Nexus Studio'}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleInstallClick}
              disabled={installing}
              className="coral-cta-btn flex-1 min-h-[48px] px-5 rounded-xl font-display font-bold tracking-wide text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65"
            >
              {installed ? (
                <>
                  <Check className="w-4 h-4" />
                  IN COLLECTION
                </>
              ) : installing ? (
                'SAVING...'
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  INSTALL GAME
                </>
              )}
            </button>

            <a
              href={game.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sky-pill-btn min-h-[48px] px-5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4" />
              Download APK
            </a>
          </div>

          {downloadStarted && (
            <p className="text-xs text-[#50D0E8] text-center">
              Saved to your Game Collection. Use Download APK to fetch the installer file.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
