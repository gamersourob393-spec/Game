import { useMemo, useRef, useState } from 'react';
import {
  Menu,
  Plus,
  Gamepad2,
  Search,
  LayoutGrid,
  Grid3x3,
  Star,
  Bell,
  Coins,
  Download,
} from 'lucide-react';
import {
  AppNotification,
  BannerSetting,
  GameItem,
  UpdateNoticeSetting,
} from '../lib/types';
import { GameArtwork } from './GameArtwork';
import { PWAInstallBanner } from './PWAInstallButton';

interface HomeViewProps {
  games: GameItem[];
  banner: BannerSetting;
  updateNotice: UpdateNoticeSetting;
  notifications: AppNotification[];
  coins: number;
  installedIds: Set<string>;
  onOpenMenu: () => void;
  onClaimCoins: () => void;
  onSelectGame: (game: GameItem) => void;
  onBannerAction: () => void;
  onQuickAction: (action: 'shop' | 'history' | 'setting' | 'search') => void;
  onOpenNotifications: () => void;
}

export function HomeView({
  games,
  banner,
  updateNotice,
  notifications,
  coins,
  installedIds,
  onOpenMenu,
  onClaimCoins,
  onSelectGame,
  onBannerAction,
  onQuickAction,
  onOpenNotifications,
}: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [releaseFilter, setReleaseFilter] = useState<'new' | 'old'>('new');
  const [columns, setColumns] = useState<2 | 3>(2);
  const searchRef = useRef<HTMLInputElement>(null);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return games.filter((g) => {
      const matchesRelease = q ? true : g.releaseType === releaseFilter;
      const matchesQuery =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.genre.toLowerCase().includes(q) ||
        (g.subtitle || '').toLowerCase().includes(q);
      return matchesRelease && matchesQuery;
    });
  }, [games, releaseFilter, searchQuery]);

  const handleQuickClick = (action: 'shop' | 'history' | 'setting' | 'search') => {
    if (action === 'search') {
      searchRef.current?.focus();
      searchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    onQuickAction(action);
  };

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-in">
      {/* Compact Mobile/Desktop Top Bar */}
      <header className="flex items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            className="w-11 h-11 rounded-xl bg-[#063256]/85 border border-[#42BFF0]/35 flex items-center justify-center text-white hover:border-[#50D0E8] transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Open notifications"
            className="relative w-11 h-11 rounded-xl bg-[#063256]/85 border border-[#42BFF0]/35 flex items-center justify-center text-sky-100 hover:border-[#50D0E8] transition-colors cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F4474B] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {notifications.length > 9 ? '9+' : notifications.length}
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={onClaimCoins}
          className="h-11 pl-2 pr-1.5 rounded-full bg-[#063256]/95 border border-[#F778E8]/55 shadow-[0_0_16px_rgba(247,120,232,0.22)] flex items-center gap-2.5 cursor-pointer hover:border-[#F778E8] transition-colors"
          aria-label="Claim daily coins"
        >
          <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#ffd966] via-[#F18473] to-[#F4474B] flex items-center justify-center shadow-inner">
            <Coins className="w-4 h-4 text-[#031b31]" strokeWidth={2.5} />
          </span>
          <span className="font-display font-bold text-base text-white tabular-nums">
            {coins.toLocaleString()}
          </span>
          <span className="w-7 h-7 rounded-full bg-[#F778E8] text-[#031b31] flex items-center justify-center font-bold">
            <Plus className="w-4 h-4" strokeWidth={3} />
          </span>
        </button>
      </header>

      {/* Hero Title matching reference */}
      <div className="flex items-center gap-2.5 pt-1">
        <Gamepad2 className="w-7 h-7 sm:w-8 sm:h-8 text-[#50D0E8] shrink-0" strokeWidth={2.2} />
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white leading-none">
          EXPLORE GAMES
        </h1>
      </div>

      {/* 4 Sky-Blue Action Buttons */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {(
          [
            { key: 'shop', label: 'Shop' },
            { key: 'history', label: 'History' },
            { key: 'setting', label: 'Setting' },
            { key: 'search', label: 'Search' },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => handleQuickClick(item.key)}
            className="sky-pill-btn min-h-[40px] px-2 rounded-full font-display font-bold text-xs sm:text-sm whitespace-nowrap cursor-pointer"
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Add to Home Screen Banner */}
      <PWAInstallBanner />

      {/* Live App Update Notice (when enabled from Admin Panel) */}
      {updateNotice.enabled && (
        <div className="rounded-xl bg-[#F4474B]/18 border border-[#F18473]/60 px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-white truncate">
              {updateNotice.title} · v{updateNotice.version}
            </p>
            <p className="text-xs text-rose-100/85 truncate">{updateNotice.message}</p>
          </div>
          <a
            href={updateNotice.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="coral-cta-btn px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Update
          </a>
        </div>
      )}

      {/* Featured Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-[#42BFF0]/50 shadow-[0_12px_32px_rgba(2,16,30,0.65)] aspect-[16/9] sm:aspect-[21/9]">
        <GameArtwork
          src={banner.imageUrl}
          alt={banner.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#03192e]/95 via-[#063256]/72 to-[#063256]/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#03192e]/85 via-transparent to-transparent" />

        <div className="relative h-full p-4 sm:p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F778E8] text-[#031b31] font-display text-[11px] font-bold tracking-wider uppercase shadow-[0_0_12px_rgba(247,120,232,0.55)]">
              {banner.badgeText}
            </span>
          </div>

          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0 max-w-[70%]">
              <h2 className="font-display text-lg sm:text-2xl lg:text-3xl font-bold text-white leading-tight tracking-wide text-balance drop-shadow">
                {banner.title}
              </h2>
              <p className="text-xs sm:text-sm text-sky-100/90 mt-1 line-clamp-1 sm:line-clamp-2">
                {banner.subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={onBannerAction}
              className="coral-cta-btn min-h-[42px] px-4 sm:px-6 rounded-xl font-display font-bold text-xs sm:text-sm tracking-wider uppercase whitespace-nowrap shrink-0 cursor-pointer"
            >
              {banner.ctaLabel}
            </button>
          </div>
        </div>
      </section>

      {/* Cyan-Bordered Search Input */}
      <div className="search-glow flex items-center gap-3 px-4 h-12 rounded-xl bg-[#031d36]/90 border border-[#42BFF0]/55 transition-shadow">
        <Search className="w-5 h-5 text-[#50D0E8] shrink-0" />
        <input
          ref={searchRef}
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search games, genres, or titles..."
          aria-label="Search games"
          className="bg-transparent text-sm text-white placeholder-sky-200/50 w-full outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-xs font-semibold text-[#50D0E8] hover:text-white whitespace-nowrap cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {/* Filter Segmented Controls + Column Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex items-center p-1 rounded-xl bg-[#031d36]/90 border border-[#42BFF0]/35">
          <button
            type="button"
            onClick={() => setReleaseFilter('new')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold font-display tracking-wide whitespace-nowrap cursor-pointer transition-colors ${
              releaseFilter === 'new'
                ? 'bg-[#42BFF0] text-[#03213b]'
                : 'text-sky-100/80 hover:text-white'
            }`}
          >
            New Games
          </button>
          <button
            type="button"
            onClick={() => setReleaseFilter('old')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold font-display tracking-wide whitespace-nowrap cursor-pointer transition-colors ${
              releaseFilter === 'old'
                ? 'bg-[#42BFF0] text-[#03213b]'
                : 'text-sky-100/80 hover:text-white'
            }`}
          >
            Old Games
          </button>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-[#031d36]/90 border border-[#42BFF0]/35">
          <button
            type="button"
            onClick={() => setColumns(2)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold font-display whitespace-nowrap cursor-pointer transition-colors ${
              columns === 2
                ? 'bg-[#42BFF0] text-[#03213b]'
                : 'text-sky-100/80 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            2 Col
          </button>
          <button
            type="button"
            onClick={() => setColumns(3)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold font-display whitespace-nowrap cursor-pointer transition-colors ${
              columns === 3
                ? 'bg-[#42BFF0] text-[#03213b]'
                : 'text-sky-100/80 hover:text-white'
            }`}
          >
            <Grid3x3 className="w-3.5 h-3.5" />
            3 Col
          </button>
        </div>
      </div>

      {/* Game Card Grid */}
      {filteredGames.length === 0 ? (
        <div className="neon-card rounded-2xl p-8 text-center space-y-2">
          <Gamepad2 className="w-8 h-8 text-[#50D0E8]/70 mx-auto" />
          <p className="font-display font-bold text-white">No games matched your filter</p>
          <p className="text-xs text-sky-200/70">
            Try switching between New Games and Old Games, or clear your search.
          </p>
        </div>
      ) : (
        <div
          className={`grid gap-3 sm:gap-4 ${
            columns === 3 ? 'grid-cols-3' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
          }`}
        >
          {filteredGames.map((game) => {
            const isInstalled = installedIds.has(game.id);
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => onSelectGame(game)}
                className="neon-card neon-card-hover rounded-2xl overflow-hidden text-left flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-[#50D0E8]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#031b31]">
                  <GameArtwork
                    src={game.imageUrl}
                    alt={game.title}
                    className="w-full h-full object-cover"
                  />
                  {isInstalled && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-[#031b31]/90 text-[#50D0E8] text-[10px] font-bold">
                      Saved
                    </span>
                  )}
                </div>
                <div className={columns === 3 ? 'p-2 sm:p-2.5' : 'p-2.5 sm:p-3.5'}>
                  <h3
                    className={`font-display font-bold text-white truncate tracking-wide ${
                      columns === 3 ? 'text-[11px] sm:text-sm' : 'text-sm sm:text-base'
                    }`}
                  >
                    {game.title}
                  </h3>
                  <div
                    className={`flex items-center gap-1 text-sky-100/75 mt-0.5 truncate ${
                      columns === 3 ? 'text-[10px] sm:text-xs' : 'text-[11px] sm:text-xs'
                    }`}
                  >
                    <span className="truncate">{game.subtitle || game.genre}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-0.5 text-[#F778E8] font-semibold tabular-nums shrink-0">
                      {game.rating.toFixed(1)}
                      <Star className="w-3 h-3 fill-current" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
