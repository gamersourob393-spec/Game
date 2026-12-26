import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  MessageSquare,
  Send,
  Smile,
  Image as ImageIcon,
  Trash2,
  ArrowLeft,
  ShieldBan,
  Flag,
  X,
  Search,
  Settings,
  Bell,
  Plus,
  Check,
  ChevronLeft,
  Users,
  Megaphone,
  UserPlus,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AppNotification,
  ChatMessageItem,
  ChatThreadItem,
  FriendEntry,
  LIMITS,
  sanitizeUrl,
  sortedPairId,
  UserProfile,
} from '../lib/types';
import { EMOJI_PACK } from '../lib/catalog';

interface ChatViewProps {
  currentUser: UserProfile | null;
  allUsers: UserProfile[];
  friends: FriendEntry[];
  threads: ChatThreadItem[];
  notifications: AppNotification[];
  blockedIds: Set<string>;
  activePeer: { uid: string; username: string; photoUrl?: string } | null;
  isAdmin: boolean;
  onSelectPeer: (peer: { uid: string; username: string; photoUrl?: string } | null) => void;
  onRequireAuth: () => void;
  onBlockUser: (targetUid: string, username: string) => Promise<void>;
  onReportUser: (targetUid: string, chatId: string, reason: string) => Promise<void>;
  onBackHome: () => void;
  onOpenSettings: () => void;
  onOpenNotifications: () => void;
  onOpenFriends: () => void;
  onUpdateNote: (note: string) => Promise<void>;
}

type InboxTab = 'chats' | 'online' | 'people';

function formatCompactAge(ts?: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts.toDate().getTime()) / 1000));
  if (diffSec < 60) return 'now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return `${Math.floor(days / 7)}w`;
}

function AvatarCircle({
  name,
  photoUrl,
  size = 'md',
}: {
  name: string;
  photoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dim = size === 'sm' ? 'w-10 h-10 text-xs' : size === 'lg' ? 'w-14 h-14 text-base' : 'w-12 h-12 text-sm';
  return (
    <div
      className={`${dim} rounded-full bg-gradient-to-br from-[#0a416e] to-[#063256] flex items-center justify-center font-display font-bold text-white overflow-hidden shrink-0`}
    >
      {photoUrl ? (
        <img
          src={photoUrl}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : (
        name.slice(0, 1).toUpperCase()
      )}
    </div>
  );
}

export function ChatView({
  currentUser,
  allUsers,
  friends,
  threads,
  notifications,
  blockedIds,
  activePeer,
  isAdmin,
  onSelectPeer,
  onRequireAuth,
  onBlockUser,
  onReportUser,
  onBackHome,
  onOpenSettings,
  onOpenNotifications,
  onOpenFriends,
  onUpdateNote,
}: ChatViewProps) {
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showImageBar, setShowImageBar] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [sending, setSending] = useState(false);

  // Inbox state matching reference design
  const [inboxQuery, setInboxQuery] = useState('');
  const [inboxTab, setInboxTab] = useState<InboxTab>('chats');
  const [showNewChatPicker, setShowNewChatPicker] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  const userLookup = useMemo(() => {
    const map = new Map<string, UserProfile>();
    allUsers.forEach((u) => map.set(u.uid, u));
    return map;
  }, [allUsers]);

  const activeChatId = useMemo(() => {
    if (!currentUser || !activePeer) return null;
    return sortedPairId(currentUser.uid, activePeer.uid);
  }, [currentUser, activePeer]);

  useEffect(() => {
    if (!currentUser || !activeChatId) {
      setMessages([]);
      return;
    }
    const msgPath = `chats/${activeChatId}/messages`;
    const q = query(collection(db, msgPath), orderBy('createdAt', 'asc'), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: ChatMessageItem[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessageItem, 'id'>),
        }));
        setMessages(list);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
      },
      (err) => {
        if ((err as { code?: string })?.code === 'permission-denied') {
          setMessages([]);
          return;
        }
        handleFirestoreError(err, OperationType.LIST, msgPath);
      }
    );
    return unsubscribe;
  }, [currentUser, activeChatId]);

  if (!currentUser) {
    return (
      <div className="neon-card rounded-2xl p-8 text-center space-y-4 mt-4 animate-fade-in">
        <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[#42BFF0] to-[#F778E8] p-[2px]">
          <div className="w-full h-full rounded-full bg-[#031b31] flex items-center justify-center">
            <MessageSquare className="w-7 h-7 text-[#50D0E8]" />
          </div>
        </div>
        <h2 className="font-display text-2xl font-bold text-white">MESSAGES</h2>
        <p className="text-sm text-sky-100/75 max-w-sm mx-auto">
          Sign in to share notes, see friends online, and send real-time messages, emojis, and images.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="coral-cta-btn px-6 py-3 rounded-xl font-display font-bold text-sm tracking-wide cursor-pointer"
        >
          SIGN IN TO CHAT
        </button>
      </div>
    );
  }

  async function ensureThreadAndSend(payload: {
    text?: string;
    imageUrl?: string;
    type: 'text' | 'image' | 'emoji';
  }) {
    if (!currentUser || !activePeer || !activeChatId) return;
    if (blockedIds.has(activePeer.uid)) return;
    setSending(true);
    try {
      const chatRef = doc(db, 'chats', activeChatId);
      const participantIds =
        currentUser.uid < activePeer.uid
          ? [currentUser.uid, activePeer.uid]
          : [activePeer.uid, currentUser.uid];
      const existingThread = threads.find((t) => t.id === activeChatId);
      const summary =
        payload.type === 'image' ? 'Sent an image' : (payload.text || '').slice(0, 120);

      if (!existingThread) {
        try {
          await setDoc(chatRef, {
            participantIds,
            lastMessage: summary,
            lastSenderId: currentUser.uid,
            lastMessageAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `chats/${activeChatId}`);
        }
      } else {
        try {
          await updateDoc(chatRef, {
            lastMessage: summary,
            lastSenderId: currentUser.uid,
            lastMessageAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `chats/${activeChatId}`);
        }
      }

      const msgCol = `chats/${activeChatId}/messages`;
      try {
        await addDoc(collection(db, msgCol), {
          senderId: currentUser.uid,
          senderName: currentUser.username.slice(0, LIMITS.USERNAME_MAX),
          text: (payload.text || '').slice(0, LIMITS.MESSAGE_MAX),
          imageUrl: sanitizeUrl(payload.imageUrl || ''),
          type: payload.type,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, msgCol);
      }

      setDraft('');
      setImageUrlInput('');
      setShowEmoji(false);
      setShowImageBar(false);
    } finally {
      setSending(false);
    }
  }

  async function handleSubmitText(e: FormEvent) {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    await ensureThreadAndSend({ text: clean, type: 'text' });
  }

  async function handleSendImage(e: FormEvent) {
    e.preventDefault();
    const clean = sanitizeUrl(imageUrlInput);
    if (!clean) return;
    await ensureThreadAndSend({ imageUrl: clean, text: draft.trim(), type: 'image' });
  }

  async function handleDeleteMessage(messageId: string) {
    if (!activeChatId) return;
    const path = `chats/${activeChatId}/messages/${messageId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  // ---------- Inbox View (Reference Messenger Layout) ----------
  if (!activePeer) {
    type RowEntry = {
      uid: string;
      username: string;
      photoUrl?: string;
      bio?: string;
      online: boolean;
      lastMessage: string;
      lastSenderId?: string;
      ageLabel: string;
      sortMs: number;
      hasThread: boolean;
    };

    const rowMap = new Map<string, RowEntry>();

    threads.forEach((t) => {
      const otherUid = t.participantIds.find((id) => id !== currentUser.uid);
      if (!otherUid || blockedIds.has(otherUid)) return;
      const profile = userLookup.get(otherUid);
      const ms = t.lastMessageAt?.toDate ? t.lastMessageAt.toDate().getTime() : 0;
      rowMap.set(otherUid, {
        uid: otherUid,
        username: profile?.username || 'Player',
        photoUrl: profile?.photoUrl,
        bio: profile?.bio,
        online: profile?.online ?? false,
        lastMessage: t.lastMessage || 'Start a conversation',
        lastSenderId: t.lastSenderId,
        ageLabel: formatCompactAge(t.lastMessageAt),
        sortMs: ms,
        hasThread: true,
      });
    });

    friends.forEach((f) => {
      if (blockedIds.has(f.friendUid) || rowMap.has(f.friendUid)) return;
      const profile = userLookup.get(f.friendUid);
      rowMap.set(f.friendUid, {
        uid: f.friendUid,
        username: f.username,
        photoUrl: f.photoUrl || profile?.photoUrl,
        bio: profile?.bio,
        online: profile?.online ?? false,
        lastMessage: 'Tap to say hello',
        ageLabel: '',
        sortMs: 0,
        hasThread: false,
      });
    });

    const otherPlayers = allUsers.filter(
      (u) => u.uid !== currentUser.uid && !blockedIds.has(u.uid)
    );

    // Strip of friends + players for the top horizontal avatars/notes rail
    const storyPlayers: {
      uid: string;
      username: string;
      photoUrl?: string;
      online: boolean;
      note?: string;
    }[] = [];
    const seenStory = new Set<string>();
    [...Array.from(rowMap.values()), ...otherPlayers].forEach((p) => {
      if (seenStory.has(p.uid)) return;
      seenStory.add(p.uid);
      const prof = userLookup.get(p.uid);
      storyPlayers.push({
        uid: p.uid,
        username: p.username,
        photoUrl: p.photoUrl,
        online: prof?.online ?? ('online' in p ? p.online : false),
        note: prof?.bio && prof.bio !== 'Ready for the next squad match.' ? prof.bio : undefined,
      });
    });

    const q = inboxQuery.trim().toLowerCase();
    const sortedRows = Array.from(rowMap.values()).sort((a, b) => {
      if (a.online !== b.online && b.sortMs === a.sortMs) return a.online ? -1 : 1;
      return b.sortMs - a.sortMs;
    });

    const filteredRows = sortedRows.filter((row) => {
      if (inboxTab === 'online' && !row.online) return false;
      if (!q) return true;
      return (
        row.username.toLowerCase().includes(q) ||
        row.lastMessage.toLowerCase().includes(q)
      );
    });

    const filteredPeople = otherPlayers.filter((u) => {
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.uniqueId.toLowerCase().includes(q)
      );
    });

    const latestNotif = notifications[0];
    const myNote =
      currentUser.bio && currentUser.bio !== 'Ready for the next squad match.'
        ? currentUser.bio
        : '';

    return (
      <div className="space-y-4 pb-20 animate-fade-in relative">
        {/* Compact Header Row matching screenshot */}
        <header className="flex items-center gap-2 sm:gap-3 pt-1">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Back to home"
            className="w-10 h-10 rounded-full hover:bg-[#063256]/80 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-6 h-6" strokeWidth={2.3} />
          </button>

          <h1 className="font-display text-xl sm:text-2xl font-bold text-white tracking-wide shrink-0">
            Messages
          </h1>

          <div className="search-glow flex-1 min-w-0 flex items-center gap-2 h-10 px-3 rounded-full bg-[#063256]/70 border border-[#42BFF0]/28">
            <Search className="w-4 h-4 text-sky-200/70 shrink-0" />
            <input
              type="search"
              value={inboxQuery}
              onChange={(e) => setInboxQuery(e.target.value)}
              placeholder="Search messages, chats..."
              aria-label="Search messages and chats"
              className="bg-transparent text-xs sm:text-sm text-white placeholder-sky-200/55 w-full outline-none min-w-0"
            />
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Profile settings"
            className="w-10 h-10 rounded-full hover:bg-[#063256]/80 text-sky-100 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <Settings className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Notifications"
            className="relative w-10 h-10 rounded-full hover:bg-[#063256]/80 text-sky-100 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <Bell className="w-5 h-5" />
            {notifications.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#F4474B] border-2 border-[#03192e]" />
            )}
          </button>
        </header>

        {/* Horizontal Notes & Online Friends Strip */}
        <div className="flex items-start gap-3.5 overflow-x-auto no-scrollbar pt-5 pb-1 px-0.5">
          {/* Your Note */}
          <button
            type="button"
            onClick={() => {
              setNoteDraft(myNote);
              setShowNoteModal(true);
            }}
            className="flex flex-col items-center gap-1.5 w-16 shrink-0 relative cursor-pointer group"
          >
            <div className="absolute -top-5 left-1/2 -translate-x-1/2 max-w-[74px] px-2 py-1 rounded-xl bg-[#0a416e]/95 border border-[#42BFF0]/35 text-[10px] leading-tight text-sky-50 text-center truncate shadow-md">
              {myNote ? myNote.slice(0, 14) : 'Share a note...'}
            </div>
            <div className="relative p-[2.5px] rounded-full bg-gradient-to-tr from-[#42BFF0] via-[#50D0E8] to-[#F778E8] group-hover:scale-105 transition-transform">
              <div className="rounded-full p-[2px] bg-[#03192e]">
                <AvatarCircle name={currentUser.username} photoUrl={currentUser.photoUrl} size="lg" />
              </div>
              <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#22c55e] border-2 border-[#03192e]" />
            </div>
            <span className="text-[11px] font-medium text-sky-100/85 truncate w-full text-center">
              Your note
            </span>
          </button>

          {storyPlayers.map((p) => (
            <button
              key={p.uid}
              type="button"
              onClick={() =>
                onSelectPeer({
                  uid: p.uid,
                  username: p.username,
                  photoUrl: p.photoUrl,
                })
              }
              className="flex flex-col items-center gap-1.5 w-16 shrink-0 relative cursor-pointer group"
            >
              {p.note && (
                <div className="absolute -top-5 left-1/2 -translate-x-1/2 max-w-[74px] px-2 py-1 rounded-xl bg-[#0a416e]/95 border border-[#50D0E8]/35 text-[10px] leading-tight text-white text-center truncate shadow-md">
                  {p.note.slice(0, 14)}
                </div>
              )}
              <div className="relative p-[2.5px] rounded-full bg-gradient-to-tr from-[#42BFF0] to-[#F778E8] group-hover:scale-105 transition-transform">
                <div className="rounded-full p-[2px] bg-[#03192e]">
                  <AvatarCircle name={p.username} photoUrl={p.photoUrl} size="lg" />
                </div>
                {p.online && (
                  <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#22c55e] border-2 border-[#03192e]" />
                )}
              </div>
              <span className="text-[11px] font-medium text-sky-100/85 truncate w-full text-center">
                {p.username.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>

        {/* Highlighted Gradient-Bordered Squad Updates Card (matches screenshot feature card without fake AI) */}
        <div className="p-[1.5px] rounded-2xl bg-gradient-to-r from-[#50D0E8] via-[#42BFF0] to-[#F778E8] shadow-[0_0_24px_rgba(80,208,232,0.18)]">
          <div className="rounded-[14.5px] bg-[#052440]/95 p-3.5 flex items-start gap-3">
            <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-[#42BFF0] via-[#50D0E8] to-[#F778E8] p-[3px] shrink-0 flex items-center justify-center">
              <div className="w-full h-full rounded-full bg-[#031b31] flex items-center justify-center">
                <Megaphone className="w-5 h-5 text-[#50D0E8]" />
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm text-white truncate">
                    {latestNotif ? latestNotif.title : 'Squad Hub'}
                  </p>
                  <p className="text-xs text-sky-100/75 truncate">
                    {latestNotif
                      ? latestNotif.message
                      : `${otherPlayers.filter((u) => u.online).length} players online now · Jump into a match chat`}
                  </p>
                </div>
                <span className="text-[10px] font-display font-bold text-[#F778E8] shrink-0 pt-0.5">
                  LIVE
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowNewChatPicker(true)}
                  className="px-3 py-1 rounded-full bg-[#42BFF0]/20 hover:bg-[#42BFF0]/35 border border-[#42BFF0]/45 text-[11px] font-semibold text-white cursor-pointer"
                >
                  New Chat
                </button>
                <button
                  type="button"
                  onClick={onOpenFriends}
                  className="px-3 py-1 rounded-full bg-[#F778E8]/18 hover:bg-[#F778E8]/32 border border-[#F778E8]/45 text-[11px] font-semibold text-white cursor-pointer"
                >
                  Add Friends
                </button>
                <button
                  type="button"
                  onClick={onOpenNotifications}
                  className="px-3 py-1 rounded-full bg-[#0a416e] hover:bg-[#0e5289] border border-[#50D0E8]/35 text-[11px] font-semibold text-sky-100 cursor-pointer"
                >
                  Announcements
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Conversation List or People Directory */}
        {inboxTab === 'people' ? (
          <div className="space-y-2.5">
            {filteredPeople.length === 0 ? (
              <div className="neon-card rounded-2xl p-8 text-center space-y-2">
                <Users className="w-8 h-8 text-[#50D0E8]/70 mx-auto" />
                <p className="font-display font-bold text-white">No players found</p>
                <p className="text-xs text-sky-200/70">Invite friends to sign up and appear here.</p>
              </div>
            ) : (
              filteredPeople.map((person) => (
                <button
                  key={person.uid}
                  type="button"
                  onClick={() =>
                    onSelectPeer({
                      uid: person.uid,
                      username: person.username,
                      photoUrl: person.photoUrl,
                    })
                  }
                  className="w-full rounded-2xl bg-[#063256]/72 hover:bg-[#0a416e]/85 border border-[#42BFF0]/24 px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="relative shrink-0">
                    <AvatarCircle name={person.username} photoUrl={person.photoUrl} />
                    {person.online && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#22c55e] border-2 border-[#063256]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[15px] text-white truncate">{person.username}</p>
                    <p className="text-xs text-sky-200/70 truncate">
                      <span className="font-mono">{person.uniqueId}</span>
                      {' · '}
                      <span className={person.online ? 'text-[#50D0E8]' : ''}>
                        {person.online ? 'Online' : 'Offline'}
                      </span>
                    </p>
                  </div>
                  <span className="w-8 h-8 rounded-full bg-[#42BFF0]/20 text-[#50D0E8] flex items-center justify-center shrink-0">
                    <MessageSquare className="w-4 h-4" />
                  </span>
                </button>
              ))
            )}
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="neon-card rounded-2xl p-8 text-center space-y-3">
            <MessageSquare className="w-8 h-8 text-[#50D0E8]/70 mx-auto" />
            <p className="font-display font-bold text-white">
              {inboxTab === 'online' ? 'No friends online right now' : 'No conversations yet'}
            </p>
            <p className="text-xs text-sky-200/70">
              {inboxTab === 'online'
                ? 'Switch to Chats or People to message anyone.'
                : 'Tap the + button below to start a new real-time chat.'}
            </p>
            <button
              type="button"
              onClick={() => setShowNewChatPicker(true)}
              className="sky-pill-btn px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Start Chat
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredRows.map((row) => {
              const sentByMe = row.lastSenderId === currentUser.uid;
              return (
                <button
                  key={row.uid}
                  type="button"
                  onClick={() =>
                    onSelectPeer({
                      uid: row.uid,
                      username: row.username,
                      photoUrl: row.photoUrl,
                    })
                  }
                  className="w-full rounded-2xl bg-[#063256]/72 hover:bg-[#0a416e]/85 border border-[#42BFF0]/22 px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="relative shrink-0">
                    <AvatarCircle name={row.username} photoUrl={row.photoUrl} />
                    {row.online ? (
                      <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#22c55e] border-2 border-[#063256]" />
                    ) : row.ageLabel ? (
                      <span className="absolute -bottom-0.5 -right-1 px-1.5 py-[1px] rounded-full bg-[#031b31] border border-[#50D0E8]/40 text-[9px] font-mono font-semibold text-[#50D0E8] tabular-nums">
                        {row.ageLabel}
                      </span>
                    ) : null}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[15px] text-white truncate">{row.username}</p>
                    <p className="text-xs text-sky-100/72 truncate mt-0.5">
                      {sentByMe ? `You: ${row.lastMessage}` : row.lastMessage}
                      {row.ageLabel ? ` · ${row.ageLabel}` : ''}
                    </p>
                  </div>

                  {sentByMe && (
                    <span
                      aria-label="Sent"
                      className="w-5 h-5 rounded-full bg-[#42BFF0] text-[#031b31] flex items-center justify-center shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Floating Chats / Online / People Switcher + Blue '+' New Chat Button */}
        <div className="fixed bottom-[82px] left-0 right-0 z-30 px-3.5 pointer-events-none">
          <div className="max-w-lg md:max-w-4xl lg:max-w-6xl mx-auto flex items-center justify-end sm:justify-between gap-3">
            <div className="hidden sm:block w-12" />
            <div className="pointer-events-auto inline-flex items-center gap-1 p-1.5 rounded-full bg-[#063256]/92 backdrop-blur-md border border-[#42BFF0]/35 shadow-[0_10px_28px_rgba(2,16,30,0.65)]">
              {(
                [
                  { key: 'chats', label: 'Chats', icon: MessageSquare },
                  { key: 'online', label: 'Online', icon: Check },
                  { key: 'people', label: 'People', icon: Users },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = inboxTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setInboxTab(item.key)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-display font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#42BFF0]/28 text-[#50D0E8]'
                        : 'text-sky-100/75 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowNewChatPicker(true)}
              aria-label="Start new chat"
              className="pointer-events-auto w-13 h-13 rounded-full bg-gradient-to-br from-[#50D0E8] to-[#42BFF0] text-[#031b31] shadow-[0_8px_24px_rgba(66,191,240,0.5)] flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform shrink-0"
            >
              <Plus className="w-7 h-7" strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {/* Share Note Modal (saves real bio to Firestore) */}
        {showNoteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#021222]/80 backdrop-blur-sm animate-fade-in">
            <div className="neon-card rounded-2xl w-full max-w-sm p-5 space-y-3 relative">
              <button
                type="button"
                onClick={() => setShowNoteModal(false)}
                className="absolute top-3.5 right-3.5 text-sky-200 cursor-pointer"
                aria-label="Close note modal"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="font-display font-bold text-lg text-white">Share Your Note</h3>
              <p className="text-xs text-sky-200/70">
                Visible to your friends at the top of Messages.
              </p>
              <input
                type="text"
                maxLength={LIMITS.BIO_MAX}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Looking for a ranked squad..."
                className="w-full h-11 px-3.5 rounded-xl bg-[#031b31] border border-[#42BFF0]/45 text-sm text-white outline-none"
              />
              <button
                type="button"
                disabled={savingNote}
                onClick={async () => {
                  setSavingNote(true);
                  try {
                    await onUpdateNote(noteDraft.trim());
                    setShowNoteModal(false);
                  } finally {
                    setSavingNote(false);
                  }
                }}
                className="coral-cta-btn w-full py-2.5 rounded-xl font-display font-bold text-xs cursor-pointer"
              >
                {savingNote ? 'SAVING...' : 'SHARE NOTE'}
              </button>
            </div>
          </div>
        )}

        {/* New Chat Player Picker Modal */}
        {showNewChatPicker && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#021222]/80 backdrop-blur-sm animate-fade-in">
            <div className="neon-card rounded-t-3xl sm:rounded-2xl w-full max-w-md max-h-[75dvh] flex flex-col overflow-hidden">
              <div className="p-4 border-b border-[#42BFF0]/25 flex items-center justify-between">
                <h3 className="font-display font-bold text-lg text-white">New Message</h3>
                <button
                  type="button"
                  onClick={() => setShowNewChatPicker(false)}
                  aria-label="Close new message dialog"
                  className="w-9 h-9 rounded-lg bg-[#031b31] text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-3 overflow-y-auto space-y-2">
                {otherPlayers.length === 0 ? (
                  <p className="text-xs text-sky-200/70 text-center py-6">
                    No other registered players yet.
                  </p>
                ) : (
                  otherPlayers.map((u) => (
                    <button
                      key={u.uid}
                      type="button"
                      onClick={() => {
                        setShowNewChatPicker(false);
                        onSelectPeer({
                          uid: u.uid,
                          username: u.username,
                          photoUrl: u.photoUrl,
                        });
                      }}
                      className="w-full p-2.5 rounded-xl bg-[#031b31]/75 hover:bg-[#0a416e] flex items-center gap-3 text-left cursor-pointer"
                    >
                      <AvatarCircle name={u.username} photoUrl={u.photoUrl} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm text-white truncate">{u.username}</p>
                        <p className="text-[11px] font-mono text-sky-200/65">{u.uniqueId}</p>
                      </div>
                      <span className={`text-[11px] ${u.online ? 'text-[#50D0E8]' : 'text-sky-200/45'}`}>
                        {u.online ? 'Online' : 'Offline'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------- Active Direct Conversation View ----------
  const peerBlocked = blockedIds.has(activePeer.uid);
  const peerProfile = userLookup.get(activePeer.uid);

  return (
    <div className="flex flex-col h-[calc(100dvh-116px)] max-h-[780px] animate-fade-in">
      {/* Chat Header */}
      <div className="neon-card rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2 mb-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => onSelectPeer(null)}
            aria-label="Back to messages"
            className="w-9 h-9 rounded-full bg-[#031b31] border border-[#42BFF0]/35 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="relative shrink-0">
            <AvatarCircle name={activePeer.username} photoUrl={activePeer.photoUrl} size="sm" />
            {peerProfile?.online && (
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#22c55e] border-2 border-[#063256]" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-sm text-white truncate">{activePeer.username}</h2>
            <p className="text-[11px] text-[#50D0E8]">
              {peerProfile?.online ? 'Active now' : 'Offline'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            aria-label="Report user"
            className="w-9 h-9 rounded-full bg-[#031b31] border border-[#F18473]/40 text-[#F18473] flex items-center justify-center cursor-pointer"
          >
            <Flag className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onBlockUser(activePeer.uid, activePeer.username)}
            aria-label="Block user"
            className="w-9 h-9 rounded-full bg-[#F4474B]/20 border border-[#F4474B]/50 text-[#F4474B] flex items-center justify-center cursor-pointer"
          >
            <ShieldBan className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-2.5 px-1 pb-2">
        {messages.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <AvatarCircle name={activePeer.username} photoUrl={activePeer.photoUrl} size="lg" />
            <p className="text-xs text-sky-200/65">
              Start your conversation with {activePeer.username}.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const mine = msg.senderId === currentUser.uid;
            const timeLabel = formatCompactAge(msg.createdAt);
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 ${
                    mine
                      ? 'bg-gradient-to-br from-[#42BFF0] to-[#2e9ed1] text-[#031b31] rounded-br-md'
                      : 'bg-[#063256] border border-[#42BFF0]/30 text-white rounded-bl-md'
                  }`}
                >
                  {msg.imageUrl && (
                    <img
                      src={msg.imageUrl}
                      alt="Chat attachment"
                      referrerPolicy="no-referrer"
                      className="rounded-xl max-h-52 w-auto object-cover mb-1.5"
                    />
                  )}
                  {msg.type === 'emoji' ? (
                    <span className="text-3xl leading-none">{msg.text}</span>
                  ) : (
                    msg.text && <p className="text-sm whitespace-pre-wrap break-words">{msg.text}</p>
                  )}

                  <div className="mt-1 flex items-center justify-end gap-2">
                    {timeLabel && (
                      <span
                        className={`text-[10px] font-mono tabular-nums ${
                          mine ? 'text-[#031b31]/70' : 'text-sky-200/55'
                        }`}
                      >
                        {timeLabel}
                      </span>
                    )}
                    {(mine || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => handleDeleteMessage(msg.id)}
                        aria-label="Delete message"
                        className={`inline-flex items-center gap-0.5 text-[10px] font-semibold opacity-75 hover:opacity-100 cursor-pointer ${
                          mine ? 'text-[#031b31]' : 'text-[#F18473]'
                        }`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {showEmoji && (
        <div className="neon-card rounded-2xl p-2.5 mb-2 grid grid-cols-8 gap-1.5 shrink-0">
          {EMOJI_PACK.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => ensureThreadAndSend({ text: em, type: 'emoji' })}
              className="h-9 rounded-lg hover:bg-[#42BFF0]/20 text-lg flex items-center justify-center cursor-pointer"
            >
              {em}
            </button>
          ))}
        </div>
      )}

      {showImageBar && (
        <form onSubmit={handleSendImage} className="neon-card rounded-2xl p-2.5 mb-2 flex items-center gap-2 shrink-0">
          <input
            type="url"
            required
            value={imageUrlInput}
            onChange={(e) => setImageUrlInput(e.target.value)}
            placeholder="Paste https:// image URL..."
            className="flex-1 bg-[#031b31] border border-[#42BFF0]/40 rounded-xl px-3 py-2 text-xs text-white placeholder-sky-200/45 outline-none"
          />
          <button
            type="submit"
            disabled={sending}
            className="sky-pill-btn px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
          >
            Send
          </button>
        </form>
      )}

      {peerBlocked ? (
        <div className="rounded-xl bg-[#F4474B]/18 border border-[#F4474B]/50 p-3 text-center text-xs text-rose-100 shrink-0">
          You blocked this user. Unblock them from Profile to resume messaging.
        </div>
      ) : (
        <form onSubmit={handleSubmitText} className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowEmoji((v) => !v);
              setShowImageBar(false);
            }}
            aria-label="Send emoji"
            className="w-11 h-11 rounded-full bg-[#063256] border border-[#42BFF0]/40 text-[#F778E8] flex items-center justify-center cursor-pointer shrink-0"
          >
            <Smile className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setShowImageBar((v) => !v);
              setShowEmoji(false);
            }}
            aria-label="Send image URL"
            className="w-11 h-11 rounded-full bg-[#063256] border border-[#42BFF0]/40 text-[#50D0E8] flex items-center justify-center cursor-pointer shrink-0"
          >
            <ImageIcon className="w-5 h-5" />
          </button>
          <input
            type="text"
            value={draft}
            maxLength={LIMITS.MESSAGE_MAX}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Message..."
            className="flex-1 h-11 px-4 rounded-full bg-[#031d36] border border-[#42BFF0]/50 text-sm text-white placeholder-sky-200/45 outline-none focus:border-[#50D0E8]"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Send message"
            className="coral-cta-btn w-11 h-11 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}

      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#021222]/80 backdrop-blur-sm">
          <div className="neon-card rounded-2xl w-full max-w-sm p-5 space-y-3 relative">
            <button
              type="button"
              onClick={() => setShowReportModal(false)}
              className="absolute top-3 right-3 text-sky-200 cursor-pointer"
              aria-label="Close report dialog"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-lg text-white">Report {activePeer.username}</h3>
            <textarea
              rows={3}
              maxLength={LIMITS.REPORT_REASON_MAX}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Describe the issue..."
              className="w-full rounded-xl bg-[#031b31] border border-[#42BFF0]/40 p-3 text-sm text-white outline-none"
            />
            <button
              type="button"
              onClick={async () => {
                if (reportReason.trim().length < 3 || !activeChatId) return;
                await onReportUser(activePeer.uid, activeChatId, reportReason.trim());
                setReportReason('');
                setShowReportModal(false);
              }}
              className="coral-cta-btn w-full py-2.5 rounded-xl font-display font-bold text-sm cursor-pointer"
            >
              Submit Report
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
