import { FormEvent, useState } from 'react';
import {
  X,
  Shield,
  Plus,
  Pencil,
  Trash2,
  Image as ImageIcon,
  Users,
  Bell,
  Flag,
  Ban,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import {
  BannerSetting,
  GameItem,
  LIMITS,
  ReportItem,
  sanitizeUrl,
  UpdateNoticeSetting,
  UserProfile,
} from '../lib/types';
import { PRESET_ART_OPTIONS } from '../lib/catalog';
import { GameArtwork } from './GameArtwork';

interface AdminPanelProps {
  open: boolean;
  games: GameItem[];
  users: UserProfile[];
  reports: ReportItem[];
  banner: BannerSetting;
  updateNotice: UpdateNoticeSetting;
  onClose: () => void;
  onSaveGame: (id: string | null, data: Omit<GameItem, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>) => Promise<void>;
  onDeleteGame: (id: string) => Promise<void>;
  onSeedStarterGames: () => Promise<void>;
  onSaveBanner: (data: BannerSetting) => Promise<void>;
  onSaveNotice: (data: UpdateNoticeSetting) => Promise<void>;
  onPostNotification: (data: { title: string; message: string; type: 'new_game' | 'update' | 'event' }) => Promise<void>;
  onToggleBlockUser: (user: UserProfile) => Promise<void>;
  onResolveReport: (reportId: string, status: 'reviewed' | 'resolved') => Promise<void>;
}

type AdminTab = 'games' | 'banner' | 'users' | 'notices' | 'reports';

export function AdminPanel({
  open,
  games,
  users,
  reports,
  banner,
  updateNotice,
  onClose,
  onSaveGame,
  onDeleteGame,
  onSeedStarterGames,
  onSaveBanner,
  onSaveNotice,
  onPostNotification,
  onToggleBlockUser,
  onResolveReport,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('games');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Game form state
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [genre, setGenre] = useState('Action');
  const [releaseType, setReleaseType] = useState<'new' | 'old'>('new');
  const [rating, setRating] = useState('4.8');
  const [sizeLabel, setSizeLabel] = useState('1.5 GB');
  const [version, setVersion] = useState('1.0.0');
  const [developer, setDeveloper] = useState('Nexus Studio');
  const [imageUrl, setImageUrl] = useState<string>(PRESET_ART_OPTIONS[0].url);
  const [downloadUrl, setDownloadUrl] = useState('https://example.com/game.apk');
  const [description, setDescription] = useState('');

  // Banner form state
  const [bBadge, setBBadge] = useState(banner.badgeText);
  const [bTitle, setBTitle] = useState(banner.title);
  const [bSubtitle, setBSubtitle] = useState(banner.subtitle);
  const [bCta, setBCta] = useState(banner.ctaLabel);
  const [bImage, setBImage] = useState(banner.imageUrl);

  // Notice form state
  const [nEnabled, setNEnabled] = useState(updateNotice.enabled);
  const [nVersion, setNVersion] = useState(updateNotice.version);
  const [nTitle, setNTitle] = useState(updateNotice.title);
  const [nMessage, setNMessage] = useState(updateNotice.message);
  const [nUrl, setNUrl] = useState(updateNotice.downloadUrl);

  // Notification broadcast state
  const [pTitle, setPTitle] = useState('');
  const [pMsg, setPMsg] = useState('');
  const [pType, setPType] = useState<'new_game' | 'update' | 'event'>('new_game');

  if (!open) return null;

  function resetGameForm() {
    setEditingId(null);
    setTitle('');
    setSubtitle('');
    setGenre('Action');
    setReleaseType('new');
    setRating('4.8');
    setSizeLabel('1.5 GB');
    setVersion('1.0.0');
    setDeveloper('Nexus Studio');
    setImageUrl(PRESET_ART_OPTIONS[0].url);
    setDownloadUrl('https://example.com/game.apk');
    setDescription('');
  }

  function loadGameIntoForm(game: GameItem) {
    setEditingId(game.isPreviewOnly ? null : game.id);
    setTitle(game.title);
    setSubtitle(game.subtitle || '');
    setGenre(game.genre);
    setReleaseType(game.releaseType);
    setRating(String(game.rating));
    setSizeLabel(game.sizeLabel || '1.5 GB');
    setVersion(game.version || '1.0.0');
    setDeveloper(game.developer || 'Nexus Studio');
    setImageUrl(game.imageUrl);
    setDownloadUrl(game.downloadUrl);
    setDescription(game.description || '');
  }

  async function submitGame(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await onSaveGame(editingId, {
        title: title.trim().slice(0, LIMITS.TITLE_MAX),
        subtitle: subtitle.trim().slice(0, LIMITS.SUBTITLE_MAX),
        genre: genre.trim().slice(0, LIMITS.GENRE_MAX) || 'Action',
        releaseType,
        rating: Math.min(5, Math.max(0, Number(rating) || 4.5)),
        sizeLabel: sizeLabel.trim().slice(0, 32) || '1.0 GB',
        version: version.trim().slice(0, 32) || '1.0.0',
        developer: developer.trim().slice(0, 80) || 'Nexus Studio',
        downloads: 0,
        imageUrl: sanitizeUrl(imageUrl) || PRESET_ART_OPTIONS[0].url,
        downloadUrl: sanitizeUrl(downloadUrl) || 'https://example.com/game.apk',
        description: description.trim().slice(0, LIMITS.DESC_MAX),
        featured: false,
      });
      resetGameForm();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#021222]/85 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Admin Console"
    >
      <div className="neon-card rounded-2xl w-full max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="p-4 border-b border-[#42BFF0]/25 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-[#F778E8]" />
            <div>
              <h2 className="font-display text-lg font-bold text-white leading-none">
                ADMIN CONTROL PANEL
              </h2>
              <p className="text-[11px] text-sky-200/70 mt-1">
                Live updates sync immediately to every player
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin panel"
            className="w-10 h-10 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-1 p-2 bg-[#031b31]/75 border-b border-[#42BFF0]/20 overflow-x-auto no-scrollbar shrink-0">
          {(
            [
              { key: 'games', label: 'Games', icon: Plus },
              { key: 'banner', label: 'Banner', icon: ImageIcon },
              { key: 'users', label: 'Users', icon: Users },
              { key: 'notices', label: 'Updates', icon: Bell },
              { key: 'reports', label: `Reports (${reports.filter((r) => r.status === 'open').length})`, icon: Flag },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-display font-bold whitespace-nowrap cursor-pointer ${
                  tab === t.key
                    ? 'bg-[#42BFF0] text-[#03213b]'
                    : 'text-sky-100/80 hover:bg-[#063256]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-5">
          {tab === 'games' && (
            <>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="font-display font-bold text-white">
                  {editingId ? 'Edit Game' : 'Add New Game'}
                </h3>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await onSeedStarterGames();
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="sky-pill-btn px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Seed 6 Starter Games
                </button>
              </div>

              <form onSubmit={submitGame} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  maxLength={LIMITS.TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Game Title"
                  className="h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
                />
                <input
                  maxLength={LIMITS.SUBTITLE_MAX}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Short Subtitle (e.g. Squad shooter action)"
                  className="h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
                />
                <input
                  required
                  maxLength={LIMITS.GENRE_MAX}
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  placeholder="Genre (Action, RPG, FPS)"
                  className="h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
                />
                <select
                  value={releaseType}
                  onChange={(e) => setReleaseType(e.target.value as 'new' | 'old')}
                  className="h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
                >
                  <option value="new">New Game</option>
                  <option value="old">Old Game</option>
                </select>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="5"
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  placeholder="Rating (0–5)"
                  className="h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={sizeLabel}
                    onChange={(e) => setSizeLabel(e.target.value)}
                    placeholder="Size (1.5 GB)"
                    className="h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
                  />
                  <input
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="Version"
                    className="h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
                  />
                </div>
                <input
                  required
                  value={downloadUrl}
                  onChange={(e) => setDownloadUrl(e.target.value)}
                  placeholder="Download / APK Link (https://...)"
                  className="h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none sm:col-span-2"
                />
                <input
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Cover Image URL (https://... or /src/assets/...)"
                  className="h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none sm:col-span-2"
                />
                <div className="sm:col-span-2 flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                  {PRESET_ART_OPTIONS.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setImageUrl(opt.url)}
                      className={`w-16 aspect-[16/10] rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                        imageUrl === opt.url ? 'border-[#F778E8]' : 'border-transparent'
                      }`}
                    >
                      <GameArtwork src={opt.url} alt={opt.label} />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  maxLength={LIMITS.DESC_MAX}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Full game description..."
                  className="p-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none sm:col-span-2"
                />
                <div className="sm:col-span-2 flex gap-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="coral-cta-btn flex-1 py-2.5 rounded-xl font-display font-bold text-xs cursor-pointer"
                  >
                    {editingId ? 'UPDATE GAME' : 'PUBLISH GAME'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetGameForm}
                      className="px-4 py-2.5 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-xs text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="space-y-2 pt-2 border-t border-[#42BFF0]/20">
                <h4 className="text-xs font-semibold text-[#50D0E8]">CATALOG ({games.length})</h4>
                {games.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#031b31]/75 border border-[#42BFF0]/20"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-14 aspect-[16/10] rounded-lg overflow-hidden shrink-0">
                        <GameArtwork src={g.imageUrl} alt={g.title} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display font-bold text-sm text-white truncate">{g.title}</p>
                        <p className="text-[11px] text-sky-200/65 truncate">
                          {g.genre} · {g.releaseType} · {g.rating.toFixed(1)}★
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => loadGameIntoForm(g)}
                        aria-label={`Edit ${g.title}`}
                        className="w-9 h-9 rounded-lg bg-[#42BFF0]/20 text-[#50D0E8] flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {!g.isPreviewOnly && (
                        <button
                          type="button"
                          onClick={() => onDeleteGame(g.id)}
                          aria-label={`Delete ${g.title}`}
                          className="w-9 h-9 rounded-lg bg-[#F4474B]/20 text-[#F18473] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'banner' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  await onSaveBanner({
                    badgeText: bBadge.trim(),
                    title: bTitle.trim(),
                    subtitle: bSubtitle.trim(),
                    ctaLabel: bCta.trim() || 'INSTALL',
                    imageUrl: sanitizeUrl(bImage) || PRESET_ART_OPTIONS[0].url,
                    targetGameId: banner.targetGameId || '',
                  });
                } finally {
                  setBusy(false);
                }
              }}
              className="space-y-3"
            >
              <h3 className="font-display font-bold text-white">Featured Hero Banner</h3>
              <input
                value={bBadge}
                onChange={(e) => setBBadge(e.target.value)}
                placeholder="Badge (e.g. NEW SEASON)"
                className="w-full h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
              />
              <input
                value={bTitle}
                onChange={(e) => setBTitle(e.target.value)}
                placeholder="Banner Title"
                className="w-full h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
              />
              <input
                value={bSubtitle}
                onChange={(e) => setBSubtitle(e.target.value)}
                placeholder="Subtitle"
                className="w-full h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
              />
              <input
                value={bCta}
                onChange={(e) => setBCta(e.target.value)}
                placeholder="Button Label (e.g. INSTALL)"
                className="w-full h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
              />
              <input
                value={bImage}
                onChange={(e) => setBImage(e.target.value)}
                placeholder="Banner Image URL"
                className="w-full h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="coral-cta-btn w-full py-2.5 rounded-xl font-display font-bold text-xs cursor-pointer"
              >
                SAVE BANNER
              </button>
            </form>
          )}

          {tab === 'users' && (
            <div className="space-y-2.5">
              <h3 className="font-display font-bold text-white">Players ({users.length})</h3>
              {users.length === 0 ? (
                <p className="text-xs text-sky-200/70">No registered players loaded yet.</p>
              ) : (
                users.map((u) => (
                  <div
                    key={u.uid}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#031b31]/75 border border-[#42BFF0]/20"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-white truncate">
                        {u.username}{' '}
                        {u.blocked && <span className="text-xs text-[#F4474B]">(Blocked)</span>}
                      </p>
                      <p className="text-[11px] text-sky-200/65 font-mono">
                        {u.uniqueId} · {u.coins} coins
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleBlockUser(u)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        u.blocked
                          ? 'bg-[#50D0E8]/20 text-[#50D0E8]'
                          : 'bg-[#F4474B]/20 text-[#F18473]'
                      }`}
                    >
                      <Ban className="w-3.5 h-3.5" />
                      {u.blocked ? 'Unblock' : 'Block'}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'notices' && (
            <div className="space-y-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  try {
                    await onSaveNotice({
                      enabled: nEnabled,
                      version: nVersion.trim(),
                      title: nTitle.trim(),
                      message: nMessage.trim(),
                      downloadUrl: sanitizeUrl(nUrl) || 'https://example.com/latest.apk',
                    });
                  } finally {
                    setBusy(false);
                  }
                }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-white">App Update Notice</h3>
                  <label className="flex items-center gap-2 text-xs text-sky-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={nEnabled}
                      onChange={(e) => setNEnabled(e.target.checked)}
                    />
                    Enabled
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    value={nVersion}
                    onChange={(e) => setNVersion(e.target.value)}
                    placeholder="Version (e.g. 2.1.0)"
                    className="h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
                  />
                  <input
                    value={nTitle}
                    onChange={(e) => setNTitle(e.target.value)}
                    placeholder="Notice Title"
                    className="h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
                  />
                </div>
                <input
                  value={nMessage}
                  onChange={(e) => setNMessage(e.target.value)}
                  placeholder="Message shown to players"
                  className="w-full h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
                />
                <input
                  value={nUrl}
                  onChange={(e) => setNUrl(e.target.value)}
                  placeholder="Update APK URL"
                  className="w-full h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="sky-pill-btn w-full py-2.5 rounded-xl font-display font-bold text-xs cursor-pointer"
                >
                  SAVE UPDATE NOTICE
                </button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!pTitle.trim() || !pMsg.trim()) return;
                  setBusy(true);
                  try {
                    await onPostNotification({
                      title: pTitle.trim().slice(0, LIMITS.NOTIF_TITLE_MAX),
                      message: pMsg.trim().slice(0, LIMITS.NOTIF_MSG_MAX),
                      type: pType,
                    });
                    setPTitle('');
                    setPMsg('');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="space-y-3 pt-4 border-t border-[#42BFF0]/20"
              >
                <h3 className="font-display font-bold text-white">Send New Game Notification</h3>
                <select
                  value={pType}
                  onChange={(e) => setPType(e.target.value as 'new_game' | 'update' | 'event')}
                  className="w-full h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
                >
                  <option value="new_game">New Game</option>
                  <option value="update">App Update</option>
                  <option value="event">Event</option>
                </select>
                <input
                  required
                  value={pTitle}
                  onChange={(e) => setPTitle(e.target.value)}
                  placeholder="Notification Title"
                  className="w-full h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
                />
                <input
                  required
                  value={pMsg}
                  onChange={(e) => setPMsg(e.target.value)}
                  placeholder="Notification Message"
                  className="w-full h-10 px-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-sm text-white outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="coral-cta-btn w-full py-2.5 rounded-xl font-display font-bold text-xs cursor-pointer"
                >
                  PUBLISH NOTIFICATION
                </button>
              </form>
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-2.5">
              <h3 className="font-display font-bold text-white">Moderation Reports</h3>
              {reports.length === 0 ? (
                <p className="text-xs text-sky-200/70">No reports submitted.</p>
              ) : (
                reports.map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-xl bg-[#031b31]/75 border border-[#42BFF0]/20 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{r.reason}</p>
                      <p className="text-[11px] text-sky-200/65">
                        Reported: {r.reportedUid.slice(0, 8)} · Status: {r.status}
                      </p>
                    </div>
                    {r.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => onResolveReport(r.id, 'resolved')}
                        className="sky-pill-btn px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Resolve
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
