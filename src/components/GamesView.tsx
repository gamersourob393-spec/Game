import { useMemo, useState } from 'react';
import { Gamepad2, Search, Star, LayoutGrid, Grid3x3, CheckCircle2 } from 'lucide-react';
import { GameItem } from '../lib/types';
import { GameArtwork } from './GameArtwork';

interface GamesViewProps {
  games: GameItem[];
  installedIds: Set<string>;
  onSelectGame: (game: GameItem) => void;
}

export function GamesView({ games, installedIds, onSelectGame }: GamesViewProps) {
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('All');
  const [scope, setScope] = useState<'all' | 'new' | 'old' | 'installed'>('all');
  const [columns, setColumns] = useState<2 | 3>(2);

  const genres = useMemo(() => {
    const unique = Array.from(new Set(games.map((g) => g.genre))).sort();
    return ['All', ...unique];
  }, [games]);

  const visibleGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return games.filter((g) => {
      if (scope === 'new' && g.releaseType !== 'new') return false;
      if (scope === 'old' && g.releaseType !== 'old') return false;
      if (scope === 'installed' && !installedIds.has(g.id)) return false;
      if (genre !== 'All' && g.genre !== genre) return false;
      if (
        q &&
        !g.title.toLowerCase().includes(q) &&
        !g.genre.toLowerCase().includes(q) &&
        !(g.subtitle || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [games, genre, installedIds, query, scope]);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Gamepad2 className="w-7 h-7 text-[#50D0E8]" />
          <div>
            <h1 className="font-display text-2xl font-bold text-white tracking-wide leading-none">
              GAME LIBRARY
            </h1>
            <p className="text-xs text-sky-200/70 mt-1 tabular-nums">
              {games.length} titles · {installedIds.size} in your collection
            </p>
          </div>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-[#031d36]/90 border border-[#42BFF0]/35">
          <button
            type="button"
            onClick={() => setColumns(2)}
            aria-label="Two column view"
            className={`p-2 rounded-lg cursor-pointer ${
              columns === 2 ? 'bg-[#42BFF0] text-[#03213b]' : 'text-sky-100/75'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setColumns(3)}
            aria-label="Three column view"
            className={`p-2 rounded-lg cursor-pointer ${
              columns === 3 ? 'bg-[#42BFF0] text-[#03213b]' : 'text-sky-100/75'
            }`}
          >
            <Grid3x3 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="search-glow flex items-center gap-3 px-4 h-12 rounded-xl bg-[#031d36]/90 border border-[#42BFF0]/50">
        <Search className="w-5 h-5 text-[#50D0E8] shrink-0" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search library by name or genre..."
          className="bg-transparent text-sm text-white placeholder-sky-200/50 w-full outline-none"
        />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            { key: 'all', label: 'All' },
            { key: 'new', label: 'New Games' },
            { key: 'old', label: 'Old Games' },
            { key: 'installed', label: 'My Collection' },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setScope(item.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-display font-bold whitespace-nowrap cursor-pointer transition-colors ${
              scope === item.key
                ? 'bg-[#42BFF0] text-[#03213b]'
                : 'bg-[#063256]/70 border border-[#42BFF0]/25 text-sky-100/80 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {genres.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGenre(g)}
            className={`text-xs font-medium pb-1 border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
              genre === g
                ? 'border-[#F778E8] text-white'
                : 'border-transparent text-sky-200/65 hover:text-white'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {visibleGames.length === 0 ? (
        <div className="neon-card rounded-2xl p-8 text-center space-y-2">
          <Gamepad2 className="w-8 h-8 text-[#50D0E8]/70 mx-auto" />
          <p className="font-display font-bold text-white">No games found</p>
          <p className="text-xs text-sky-200/70">
            {scope === 'installed'
              ? 'Tap Install on any game to save it to your collection.'
              : 'Adjust your genre or search filter.'}
          </p>
        </div>
      ) : (
        <div
          className={`grid gap-3 sm:gap-4 ${
            columns === 3 ? 'grid-cols-3' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
          }`}
        >
          {visibleGames.map((game) => {
            const installed = installedIds.has(game.id);
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => onSelectGame(game)}
                className="neon-card neon-card-hover rounded-2xl overflow-hidden text-left flex flex-col cursor-pointer"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <GameArtwork src={game.imageUrl} alt={game.title} />
                  {installed && (
                    <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#031b31]/90 text-[#50D0E8] flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                  )}
                </div>
                <div className={columns === 3 ? 'p-2' : 'p-3'}>
                  <h3 className={`font-display font-bold text-white truncate ${columns === 3 ? 'text-[11px] sm:text-sm' : 'text-sm'}`}>
                    {game.title}
                  </h3>
                  <div className="flex items-center gap-1 text-[11px] text-sky-100/75 mt-0.5 truncate">
                    <span className="truncate">{game.genre}</span>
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
