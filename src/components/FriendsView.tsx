import { useMemo, useState } from 'react';
import {
  Users,
  Search,
  UserPlus,
  Check,
  X,
  MessageSquare,
  UserMinus,
  ShieldCheck,
} from 'lucide-react';
import { FriendEntry, FriendRequestItem, UserProfile } from '../lib/types';

interface FriendsViewProps {
  currentUser: UserProfile | null;
  allUsers: UserProfile[];
  friends: FriendEntry[];
  incomingRequests: FriendRequestItem[];
  outgoingRequests: FriendRequestItem[];
  onRequireAuth: () => void;
  onSendRequest: (target: UserProfile) => Promise<void>;
  onRespondRequest: (req: FriendRequestItem, accept: boolean) => Promise<void>;
  onRemoveFriend: (friendUid: string) => Promise<void>;
  onStartChat: (target: { uid: string; username: string; photoUrl?: string }) => void;
}

export function FriendsView({
  currentUser,
  allUsers,
  friends,
  incomingRequests,
  outgoingRequests,
  onRequireAuth,
  onSendRequest,
  onRespondRequest,
  onRemoveFriend,
  onStartChat,
}: FriendsViewProps) {
  const [subTab, setSubTab] = useState<'list' | 'requests' | 'find'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const onlineMap = useMemo(() => {
    const map = new Map<string, boolean>();
    allUsers.forEach((u) => map.set(u.uid, u.online));
    return map;
  }, [allUsers]);

  const friendIds = useMemo(() => new Set(friends.map((f) => f.friendUid)), [friends]);
  const outgoingIds = useMemo(
    () => new Set(outgoingRequests.filter((r) => r.status === 'pending').map((r) => r.toUid)),
    [outgoingRequests]
  );

  const searchResults = useMemo(() => {
    if (!currentUser) return [];
    const q = searchQuery.trim().toLowerCase();
    return allUsers.filter((u) => {
      if (u.uid === currentUser.uid) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.uniqueId.toLowerCase().includes(q)
      );
    });
  }, [allUsers, currentUser, searchQuery]);

  if (!currentUser) {
    return (
      <div className="neon-card rounded-2xl p-8 text-center space-y-4 mt-4 animate-fade-in">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#42BFF0]/15 border border-[#42BFF0]/40 flex items-center justify-center">
          <Users className="w-7 h-7 text-[#50D0E8]" />
        </div>
        <h2 className="font-display text-2xl font-bold text-white">FRIENDS & SQUAD</h2>
        <p className="text-sm text-sky-100/75 max-w-sm mx-auto">
          Sign in to search players by username or ID, send friend requests, see who is online, and jump straight into live chat.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="coral-cta-btn px-6 py-3 rounded-xl font-display font-bold text-sm tracking-wide cursor-pointer"
        >
          SIGN IN TO CONNECT
        </button>
      </div>
    );
  }

  const pendingIncoming = incomingRequests.filter((r) => r.status === 'pending');

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Users className="w-7 h-7 text-[#50D0E8]" />
          <div>
            <h1 className="font-display text-2xl font-bold text-white tracking-wide leading-none">
              FRIENDS
            </h1>
            <p className="text-xs text-sky-200/70 mt-1 tabular-nums">
              {friends.length} friends · {pendingIncoming.length} requests
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#031d36]/90 border border-[#42BFF0]/30">
        {(
          [
            { key: 'list', label: `Friends (${friends.length})` },
            { key: 'requests', label: `Requests (${pendingIncoming.length})` },
            { key: 'find', label: 'Find Players' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setSubTab(tab.key)}
            className={`flex-1 py-2 px-2 rounded-lg font-display font-bold text-xs whitespace-nowrap cursor-pointer transition-colors ${
              subTab === tab.key
                ? 'bg-[#42BFF0] text-[#03213b]'
                : 'text-sky-100/80 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'list' && (
        <div className="space-y-2.5">
          {friends.length === 0 ? (
            <div className="neon-card rounded-2xl p-8 text-center space-y-3">
              <Users className="w-8 h-8 text-[#50D0E8]/70 mx-auto" />
              <p className="font-display font-bold text-white">No friends yet</p>
              <p className="text-xs text-sky-200/70">
                Search players in Find Players to send your first squad request.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('find')}
                className="sky-pill-btn px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Find Players
              </button>
            </div>
          ) : (
            friends.map((friend) => {
              const isOnline = onlineMap.get(friend.friendUid) ?? false;
              return (
                <div
                  key={friend.friendUid}
                  className="neon-card rounded-2xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative w-11 h-11 rounded-full bg-gradient-to-br from-[#42BFF0] to-[#F778E8] flex items-center justify-center font-display font-bold text-[#031b31] shrink-0 overflow-hidden">
                      {friend.photoUrl ? (
                        <img
                          src={friend.photoUrl}
                          alt={friend.username}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        friend.username.slice(0, 1).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-white truncate">{friend.username}</p>
                      <p className="text-xs text-sky-200/70 truncate">
                        {friend.uniqueId || 'Player'} ·{' '}
                        <span className={isOnline ? 'text-[#50D0E8] font-medium' : 'text-sky-200/50'}>
                          {isOnline ? 'Online' : 'Offline'}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onStartChat({
                          uid: friend.friendUid,
                          username: friend.username,
                          photoUrl: friend.photoUrl,
                        })
                      }
                      aria-label={`Message ${friend.username}`}
                      className="sky-pill-btn w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setBusyId(friend.friendUid);
                        try {
                          await onRemoveFriend(friend.friendUid);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      disabled={busyId === friend.friendUid}
                      aria-label={`Remove ${friend.username}`}
                      className="w-10 h-10 rounded-xl bg-[#F4474B]/18 border border-[#F4474B]/45 text-[#F18473] flex items-center justify-center cursor-pointer hover:bg-[#F4474B]/30 disabled:opacity-50"
                    >
                      <UserMinus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {subTab === 'requests' && (
        <div className="space-y-4">
          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold text-[#50D0E8] tracking-wide">INCOMING REQUESTS</h2>
            {pendingIncoming.length === 0 ? (
              <div className="neon-card rounded-2xl p-6 text-center text-xs text-sky-200/70">
                No incoming friend requests right now.
              </div>
            ) : (
              pendingIncoming.map((req) => (
                <div
                  key={req.id}
                  className="neon-card rounded-2xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-white truncate">{req.fromName}</p>
                    <p className="text-xs text-sky-200/70 font-mono">{req.fromUniqueId || 'Player'}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={async () => {
                        setBusyId(req.id);
                        try {
                          await onRespondRequest(req, true);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="sky-pill-btn min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-4 h-4" />
                      Accept
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={async () => {
                        setBusyId(req.id);
                        try {
                          await onRespondRequest(req, false);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="w-10 h-10 rounded-xl bg-[#F4474B]/20 border border-[#F4474B]/45 text-[#F18473] flex items-center justify-center cursor-pointer disabled:opacity-50"
                      aria-label="Reject request"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {outgoingRequests.filter((r) => r.status === 'pending').length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold text-sky-200/70 tracking-wide">SENT REQUESTS</h2>
              {outgoingRequests
                .filter((r) => r.status === 'pending')
                .map((req) => (
                  <div
                    key={req.id}
                    className="neon-card rounded-2xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-white truncate">{req.toName}</p>
                      <p className="text-xs text-sky-200/70 font-mono">{req.toUniqueId || 'Player'}</p>
                    </div>
                    <span className="text-xs font-medium text-[#F778E8]">Pending</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'find' && (
        <div className="space-y-3">
          <div className="search-glow flex items-center gap-3 px-4 h-12 rounded-xl bg-[#031d36]/90 border border-[#42BFF0]/50">
            <Search className="w-5 h-5 text-[#50D0E8] shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search username or player ID (NX-...)..."
              className="bg-transparent text-sm text-white placeholder-sky-200/50 w-full outline-none"
            />
          </div>

          {searchResults.length === 0 ? (
            <div className="neon-card rounded-2xl p-6 text-center text-xs text-sky-200/70">
              No other players found yet. Invite friends to sign up and appear here!
            </div>
          ) : (
            searchResults.map((player) => {
              const alreadyFriend = friendIds.has(player.uid);
              const alreadySent = outgoingIds.has(player.uid);
              return (
                <div
                  key={player.uid}
                  className="neon-card rounded-2xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#42BFF0] to-[#063256] border border-[#50D0E8]/40 flex items-center justify-center font-display font-bold text-white shrink-0 overflow-hidden">
                      {player.photoUrl ? (
                        <img
                          src={player.photoUrl}
                          alt={player.username}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        player.username.slice(0, 1).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-white truncate">{player.username}</p>
                      <p className="text-xs text-sky-200/70 truncate">
                        <span className="font-mono">{player.uniqueId}</span> ·{' '}
                        <span className={player.online ? 'text-[#50D0E8]' : 'text-sky-200/50'}>
                          {player.online ? 'Online' : 'Offline'}
                        </span>
                      </p>
                    </div>
                  </div>

                  {alreadyFriend ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#50D0E8]">
                      <ShieldCheck className="w-4 h-4" />
                      Friend
                    </span>
                  ) : alreadySent ? (
                    <span className="text-xs font-semibold text-[#F778E8]">Sent</span>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === player.uid}
                      onClick={async () => {
                        setBusyId(player.uid);
                        try {
                          await onSendRequest(player);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="sky-pill-btn min-h-[40px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <UserPlus className="w-4 h-4" />
                      Add
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
