import { FormEvent, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  User,
  Coins,
  Copy,
  Check,
  Shield,
  LogOut,
  Trophy,
  Gamepad2,
  Users,
  Edit3,
  MailCheck,
  Plus,
} from 'lucide-react';
import { CollectionEntry, LIMITS, sanitizeUrl, UserProfile } from '../lib/types';
import { ACHIEVEMENT_LIST, PRESET_ART_OPTIONS } from '../lib/catalog';
import { GameArtwork } from './GameArtwork';

interface ProfileViewProps {
  authUser: FirebaseUser | null;
  profile: UserProfile | null;
  collection: CollectionEntry[];
  friendsCount: number;
  isAdmin: boolean;
  onRequireAuth: () => void;
  onSignOut: () => void;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<void>;
  onSaveProfile: (updates: { username: string; bio: string; photoUrl: string }) => Promise<void>;
  onClaimCoins: () => void;
  onOpenAdmin: () => void;
}

export function ProfileView({
  authUser,
  profile,
  collection,
  friendsCount,
  isAdmin,
  onRequireAuth,
  onSignOut,
  onResendVerification,
  onRefreshVerification,
  onSaveProfile,
  onClaimCoins,
  onOpenAdmin,
}: ProfileViewProps) {
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(profile?.username || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [photoUrl, setPhotoUrl] = useState(profile?.photoUrl || '');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!authUser) {
    return (
      <div className="neon-card rounded-2xl p-8 text-center space-y-4 mt-4 animate-fade-in">
        <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[#42BFF0] to-[#F778E8] flex items-center justify-center">
          <User className="w-8 h-8 text-[#031b31]" />
        </div>
        <h2 className="font-display text-2xl font-bold text-white">YOUR PLAYER PROFILE</h2>
        <p className="text-sm text-sky-100/75 max-w-sm mx-auto">
          Sign in or create an account to get your unique player ID, track your installed games, collect coins, and unlock achievements.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="coral-cta-btn px-6 py-3 rounded-xl font-display font-bold text-sm tracking-wide cursor-pointer"
        >
          SIGN IN / SIGN UP
        </button>
      </div>
    );
  }

  if (!authUser.emailVerified) {
    return (
      <div className="neon-card rounded-2xl p-6 text-center space-y-4 mt-4 animate-fade-in">
        <MailCheck className="w-10 h-10 text-[#50D0E8] mx-auto" />
        <h2 className="font-display text-xl font-bold text-white">Verify Your Email</h2>
        <p className="text-sm text-sky-100/80">
          We sent a verification link to <strong>{authUser.email}</strong>. Click it to activate your gamer profile, chat, and friend features.
        </p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={onRefreshVerification}
            className="sky-pill-btn px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            I Have Verified
          </button>
          <button
            type="button"
            onClick={onResendVerification}
            className="px-4 py-2.5 rounded-xl bg-[#063256] border border-[#42BFF0]/40 text-xs font-semibold text-white cursor-pointer"
          >
            Resend Email
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="px-4 py-2.5 rounded-xl bg-[#F4474B]/20 border border-[#F4474B]/50 text-xs font-semibold text-[#F18473] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="neon-card rounded-2xl p-8 text-center text-sm text-sky-100/75">
        Loading your profile...
      </div>
    );
  }

  function startEdit() {
    if (!profile) return;
    setUsername(profile.username);
    setBio(profile.bio || '');
    setPhotoUrl(profile.photoUrl || '');
    setEditing(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        username: username.trim().slice(0, LIMITS.USERNAME_MAX),
        bio: bio.trim().slice(0, LIMITS.BIO_MAX),
        photoUrl: sanitizeUrl(photoUrl),
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  const unlockedSet = new Set(profile.achievements || ['first_login']);

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Profile Hero Card */}
      <section className="neon-card rounded-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#42BFF0] via-[#50D0E8] to-[#F778E8] p-[2px] shrink-0">
              <div className="w-full h-full rounded-[14px] overflow-hidden bg-[#031b31] flex items-center justify-center">
                {profile.photoUrl ? (
                  <img
                    src={profile.photoUrl}
                    alt={profile.username}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-display text-2xl font-bold text-[#50D0E8]">
                    {profile.username.slice(0, 1).toUpperCase()}
                  </span>
                )}
              </div>
            </div>

            <div className="min-w-0">
              <h1 className="font-display text-xl font-bold text-white truncate">
                {profile.username}
              </h1>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(profile.uniqueId);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-mono text-[#50D0E8] hover:text-white mt-0.5 cursor-pointer"
              >
                {profile.uniqueId}
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <p className="text-xs text-sky-100/75 mt-1 line-clamp-2">
                {profile.bio || 'Ready for the next squad match.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={startEdit}
            aria-label="Edit profile"
            className="w-10 h-10 rounded-xl bg-[#031b31] border border-[#42BFF0]/40 text-[#50D0E8] flex items-center justify-center cursor-pointer shrink-0"
          >
            <Edit3 className="w-4 h-4" />
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl bg-[#031b31]/80 border border-[#42BFF0]/25 p-3">
            <Users className="w-4 h-4 text-[#50D0E8] mx-auto mb-1" />
            <div className="font-display text-lg font-bold text-white tabular-nums">{friendsCount}</div>
            <div className="text-[11px] text-sky-200/65">Friends</div>
          </div>
          <div className="rounded-xl bg-[#031b31]/80 border border-[#42BFF0]/25 p-3">
            <Gamepad2 className="w-4 h-4 text-[#F778E8] mx-auto mb-1" />
            <div className="font-display text-lg font-bold text-white tabular-nums">{collection.length}</div>
            <div className="text-[11px] text-sky-200/65">Games</div>
          </div>
          <div className="rounded-xl bg-[#031b31]/80 border border-[#F778E8]/35 p-3">
            <Coins className="w-4 h-4 text-[#F18473] mx-auto mb-1" />
            <div className="font-display text-lg font-bold text-white tabular-nums">
              {profile.coins.toLocaleString()}
            </div>
            <div className="text-[11px] text-sky-200/65">Coins</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onClaimCoins}
            className="sky-pill-btn flex-1 min-h-[44px] px-4 rounded-xl text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Claim +100 Coins
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="coral-cta-btn flex-1 min-h-[44px] px-4 rounded-xl text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Shield className="w-4 h-4" />
              Admin Panel
            </button>
          )}
        </div>
      </section>

      {/* Edit Form */}
      {editing && (
        <form onSubmit={handleSave} className="neon-card rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-bold text-white">Edit Profile</h2>
          <label className="block">
            <span className="text-xs text-sky-200/75 mb-1 block">Username</span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={LIMITS.USERNAME_MAX}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#031b31] border border-[#42BFF0]/40 text-sm text-white outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs text-sky-200/75 mb-1 block">Bio</span>
            <textarea
              rows={2}
              maxLength={LIMITS.BIO_MAX}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full p-3 rounded-xl bg-[#031b31] border border-[#42BFF0]/40 text-sm text-white outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs text-sky-200/75 mb-1 block">Avatar Image URL</span>
            <input
              type="text"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://... or choose a preset below"
              className="w-full h-11 px-3.5 rounded-xl bg-[#031b31] border border-[#42BFF0]/40 text-sm text-white outline-none"
            />
          </label>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {PRESET_ART_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setPhotoUrl(opt.url)}
                className={`w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                  photoUrl === opt.url ? 'border-[#F778E8]' : 'border-transparent'
                }`}
                aria-label={`Use ${opt.label} avatar`}
              >
                <GameArtwork src={opt.url} alt={opt.label} />
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="coral-cta-btn flex-1 py-2.5 rounded-xl font-display font-bold text-xs cursor-pointer"
            >
              {saving ? 'SAVING...' : 'SAVE CHANGES'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2.5 rounded-xl bg-[#031b31] border border-[#42BFF0]/35 text-xs font-semibold text-sky-100 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Achievements */}
      <section className="neon-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-[#F778E8]" />
          <h2 className="font-display font-bold text-white tracking-wide">ACHIEVEMENTS</h2>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {ACHIEVEMENT_LIST.map((ach) => {
            const unlocked = unlockedSet.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-xl p-3 border ${
                  unlocked
                    ? 'bg-[#0a416e]/65 border-[#50D0E8]/55'
                    : 'bg-[#031b31]/60 border-[#42BFF0]/15 opacity-55'
                }`}
              >
                <p className="font-display font-bold text-xs text-white">{ach.label}</p>
                <p className="text-[11px] text-sky-200/70 mt-0.5">{ach.detail}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Saved Games Collection */}
      <section className="neon-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Gamepad2 className="w-5 h-5 text-[#50D0E8]" />
          <h2 className="font-display font-bold text-white tracking-wide">GAME COLLECTION</h2>
        </div>
        {collection.length === 0 ? (
          <p className="text-xs text-sky-200/70">
            No games saved yet. Tap Install on any game to build your library.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {collection.map((item) => (
              <div key={item.gameId} className="rounded-xl overflow-hidden bg-[#031b31] border border-[#42BFF0]/25">
                <div className="aspect-[16/10]">
                  <GameArtwork src={item.imageUrl} alt={item.title} />
                </div>
                <div className="p-2">
                  <p className="font-display font-bold text-xs text-white truncate">{item.title}</p>
                  <p className="text-[10px] text-sky-200/65 truncate">{item.genre || 'Game'}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={onSignOut}
        className="w-full min-h-[46px] rounded-xl bg-[#F4474B]/16 border border-[#F4474B]/45 text-[#F18473] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer hover:bg-[#F4474B]/28"
      >
        <LogOut className="w-4 h-4" />
        SIGN OUT
      </button>
    </div>
  );
}
