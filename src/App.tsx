import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Bell,
  Gamepad2,
  Shield,
  Users,
  MessageSquare,
  User,
  X,
  LogOut,
  Coins,
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType, testConnection } from './lib/firebase';
import {
  ADMIN_EMAIL,
  AppNotification,
  BannerSetting,
  ChatThreadItem,
  CollectionEntry,
  FriendEntry,
  FriendRequestItem,
  GameItem,
  makeUniquePlayerId,
  ReportItem,
  sortedPairId,
  TabKey,
  UpdateNoticeSetting,
  UserProfile,
} from './lib/types';
import { DEFAULT_BANNER, DEFAULT_UPDATE_NOTICE, STARTER_GAMES } from './lib/catalog';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { GamesView } from './components/GamesView';
import { FriendsView } from './components/FriendsView';
import { ChatView } from './components/ChatView';
import { ProfileView } from './components/ProfileView';
import { AuthModal } from './components/AuthModal';
import { GameDetailModal } from './components/GameDetailModal';
import { AdminPanel } from './components/AdminPanel';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

function NexusPlayApp() {
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Public catalog state
  const [firestoreGames, setFirestoreGames] = useState<GameItem[]>([]);
  const [banner, setBanner] = useState<BannerSetting>(DEFAULT_BANNER);
  const [updateNotice, setUpdateNotice] = useState<UpdateNoticeSetting>(DEFAULT_UPDATE_NOTICE);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Authenticated player state
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userCollection, setUserCollection] = useState<CollectionEntry[]>([]);
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestItem[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequestItem[]>([]);
  const [threads, setThreads] = useState<ChatThreadItem[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);

  // UI overlays
  const [showAuth, setShowAuth] = useState(false);
  const [selectedGame, setSelectedGame] = useState<GameItem | null>(null);
  const [activePeer, setActivePeer] = useState<{ uid: string; username: string; photoUrl?: string } | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3200);
  }, []);

  const games = useMemo(
    () => (firestoreGames.length > 0 ? firestoreGames : STARTER_GAMES),
    [firestoreGames]
  );

  const installedIds = useMemo(
    () => new Set(userCollection.map((c) => c.gameId)),
    [userCollection]
  );

  // Startup Firestore connectivity check
  useEffect(() => {
    testConnection();
  }, []);

  // Auth state listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user && user.emailVerified) {
        const emailMatch = user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
        if (emailMatch) {
          setIsAdmin(true);
        } else {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', user.uid));
            setIsAdmin(adminSnap.exists());
          } catch {
            setIsAdmin(false);
          }
        }
      } else {
        setIsAdmin(false);
        setProfile(null);
        setUserCollection([]);
        setFriends([]);
        setBlockedIds(new Set());
        setIncomingRequests([]);
        setOutgoingRequests([]);
        setThreads([]);
        setReports([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Public catalog listeners (games, banner, updateNotice, notifications)
  useEffect(() => {
    if (!authReady) return;
    const gamesQuery = query(
      collection(db, 'games'),
      where('releaseType', 'in', ['new', 'old']),
      limit(60)
    );
    const unsubGames = onSnapshot(
      gamesQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<GameItem, 'id'>),
        }));
        setFirestoreGames(list);
      },
      (err) => {
        console.warn('Catalog listener notice:', err.message);
      }
    );

    const notifQuery = query(
      collection(db, 'notifications'),
      where('type', 'in', ['new_game', 'update', 'event']),
      limit(20)
    );
    const unsubNotifs = onSnapshot(
      notifQuery,
      (snap) => {
        setNotifications(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) }))
        );
      },
      () => {
        // optional public feed
      }
    );

    // One-time read for settings docs
    getDoc(doc(db, 'settings', 'banner'))
      .then((snap) => {
        if (snap.exists()) setBanner(snap.data() as BannerSetting);
      })
      .catch(() => undefined);

    getDoc(doc(db, 'settings', 'updateNotice'))
      .then((snap) => {
        if (snap.exists()) setUpdateNotice(snap.data() as UpdateNoticeSetting);
      })
      .catch(() => undefined);

    return () => {
      unsubGames();
      unsubNotifs();
    };
  }, [authReady]);

  // Ensure signed-in verified user profile exists (split public/private PII)
  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified) return;
    const uid = authUser.uid;
    const userRef = doc(db, 'users', uid);

    (async () => {
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const cleanName = (authUser.displayName || authUser.email?.split('@')[0] || 'Player')
            .trim()
            .slice(0, 40);
          await setDoc(userRef, {
            uid,
            username: cleanName.length >= 2 ? cleanName : 'Player',
            uniqueId: makeUniquePlayerId(uid),
            bio: 'Ready for the next squad match.',
            photoUrl: authUser.photoURL || '',
            online: true,
            coins: 500,
            gamesCount: 0,
            friendsCount: 0,
            achievements: ['first_login'],
            blocked: false,
            lastSeenAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (authUser.email) {
            await setDoc(doc(db, 'userPrivate', uid), {
              uid,
              email: authUser.email,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          await updateDoc(userRef, {
            online: true,
            lastSeenAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    })();

    const markOffline = () => {
      updateDoc(userRef, {
        online: false,
        lastSeenAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
    };
    window.addEventListener('beforeunload', markOffline);
    return () => window.removeEventListener('beforeunload', markOffline);
  }, [authReady, authUser]);

  // Authenticated player real-time sync
  const verifiedUid = authUser?.emailVerified ? authUser.uid : null;
  useEffect(() => {
    if (!authReady || !verifiedUid) return;

    const unsubProfile = onSnapshot(
      doc(db, 'users', verifiedUid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${verifiedUid}`)
    );

    const unsubCollection = onSnapshot(
      query(collection(db, `users/${verifiedUid}/collection`), limit(100)),
      (snap) => {
        setUserCollection(snap.docs.map((d) => d.data() as CollectionEntry));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${verifiedUid}/collection`)
    );

    const unsubFriends = onSnapshot(
      query(collection(db, `users/${verifiedUid}/friends`), limit(100)),
      (snap) => {
        setFriends(snap.docs.map((d) => d.data() as FriendEntry));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${verifiedUid}/friends`)
    );

    const unsubBlocks = onSnapshot(
      query(collection(db, `users/${verifiedUid}/blocks`), limit(100)),
      (snap) => {
        setBlockedIds(new Set(snap.docs.map((d) => d.id)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${verifiedUid}/blocks`)
    );

    const unsubIncoming = onSnapshot(
      query(collection(db, 'friendRequests'), where('toUid', '==', verifiedUid), limit(50)),
      (snap) => {
        setIncomingRequests(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FriendRequestItem, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'friendRequests')
    );

    const unsubOutgoing = onSnapshot(
      query(collection(db, 'friendRequests'), where('fromUid', '==', verifiedUid), limit(50)),
      (snap) => {
        setOutgoingRequests(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FriendRequestItem, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'friendRequests')
    );

    const unsubChats = onSnapshot(
      query(
        collection(db, 'chats'),
        where('participantIds', 'array-contains', verifiedUid),
        limit(40)
      ),
      (snap) => {
        setThreads(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatThreadItem, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'chats')
    );

    const usersQuery = isAdmin
      ? query(collection(db, 'users'), limit(100))
      : query(collection(db, 'users'), where('blocked', '==', false), limit(100));
    const unsubUsers = onSnapshot(
      usersQuery,
      (snap) => {
        setAllUsers(snap.docs.map((d) => d.data() as UserProfile));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    return () => {
      unsubProfile();
      unsubCollection();
      unsubFriends();
      unsubBlocks();
      unsubIncoming();
      unsubOutgoing();
      unsubChats();
      unsubUsers();
    };
  }, [authReady, verifiedUid, isAdmin]);

  // Admin-only reports listener
  useEffect(() => {
    if (!verifiedUid || !isAdmin) return;
    const unsub = onSnapshot(
      query(collection(db, 'reports'), limit(50)),
      (snap) => {
        setReports(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReportItem, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'reports')
    );
    return unsub;
  }, [verifiedUid, isAdmin]);

  // ---------- Handlers ----------

  const requireVerifiedUser = useCallback(() => {
    if (!authUser) {
      setShowAuth(true);
      return false;
    }
    if (!authUser.emailVerified) {
      setActiveTab('profile');
      notify('Please verify your email first.');
      return false;
    }
    return true;
  }, [authUser, notify]);

  const handleClaimCoins = useCallback(async () => {
    if (!requireVerifiedUser() || !profile) return;
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        coins: profile.coins + 100,
        achievements: arrayUnion('daily_grinder'),
        updatedAt: serverTimestamp(),
      });
      notify('+100 bonus coins added!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
    }
  }, [profile, notify, requireVerifiedUser]);

  const handleInstallGame = useCallback(
    async (game: GameItem) => {
      if (!requireVerifiedUser() || !profile) return;
      if (game.isPreviewOnly) {
        notify('Sign in as Admin and seed starter games to save live installs.');
        return;
      }
      const entryRef = doc(db, `users/${profile.uid}/collection`, game.id);
      try {
        await setDoc(entryRef, {
          gameId: game.id,
          title: game.title,
          genre: game.genre,
          imageUrl: game.imageUrl,
          installedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'games', game.id), {
          downloads: increment(1),
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'users', profile.uid), {
          gamesCount: installedIds.has(game.id) ? userCollection.length : userCollection.length + 1,
          achievements: arrayUnion('collector'),
          updatedAt: serverTimestamp(),
        });
        notify(`${game.title} added to your collection!`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${profile.uid}/collection/${game.id}`);
      }
    },
    [installedIds, notify, profile, requireVerifiedUser, userCollection.length]
  );

  const handleSaveProfile = useCallback(
    async (updates: { username: string; bio: string; photoUrl: string }) => {
      if (!profile) return;
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          username: updates.username,
          bio: updates.bio,
          photoUrl: updates.photoUrl,
          updatedAt: serverTimestamp(),
        });
        notify('Profile updated.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
    },
    [notify, profile]
  );

  const handleSendFriendRequest = useCallback(
    async (target: UserProfile) => {
      if (!profile) return;
      const reqId = sortedPairId(profile.uid, target.uid);
      try {
        await setDoc(doc(db, 'friendRequests', reqId), {
          fromUid: profile.uid,
          fromName: profile.username,
          fromUniqueId: profile.uniqueId,
          fromPhoto: profile.photoUrl || '',
          toUid: target.uid,
          toName: target.username,
          toUniqueId: target.uniqueId,
          toPhoto: target.photoUrl || '',
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        notify(`Friend request sent to ${target.username}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `friendRequests/${reqId}`);
      }
    },
    [notify, profile]
  );

  const handleRespondRequest = useCallback(
    async (req: FriendRequestItem, accept: boolean) => {
      if (!profile) return;
      const reqRef = doc(db, 'friendRequests', req.id);
      try {
        if (!accept) {
          await updateDoc(reqRef, {
            status: 'rejected',
            updatedAt: serverTimestamp(),
          });
          notify('Friend request declined.');
          return;
        }
        const batch = writeBatch(db);
        batch.update(reqRef, {
          status: 'accepted',
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, `users/${profile.uid}/friends`, req.fromUid), {
          friendUid: req.fromUid,
          username: req.fromName,
          uniqueId: req.fromUniqueId || '',
          photoUrl: req.fromPhoto || '',
          addedAt: serverTimestamp(),
        });
        batch.set(doc(db, `users/${req.fromUid}/friends`, profile.uid), {
          friendUid: profile.uid,
          username: profile.username,
          uniqueId: profile.uniqueId,
          photoUrl: profile.photoUrl || '',
          addedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', profile.uid), {
          friendsCount: friends.length + 1,
          achievements: arrayUnion('squad_ready'),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        notify(`You and ${req.fromName} are now friends!`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `friendRequests/${req.id}`);
      }
    },
    [friends.length, notify, profile]
  );

  const handleRemoveFriend = useCallback(
    async (friendUid: string) => {
      if (!profile) return;
      try {
        await deleteDoc(doc(db, `users/${profile.uid}/friends`, friendUid));
        await deleteDoc(doc(db, `users/${friendUid}/friends`, profile.uid));
        notify('Friend removed.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${profile.uid}/friends/${friendUid}`);
      }
    },
    [notify, profile]
  );

  const handleBlockUser = useCallback(
    async (targetUid: string, username: string) => {
      if (!profile) return;
      try {
        await setDoc(doc(db, `users/${profile.uid}/blocks`, targetUid), {
          blockedUid: targetUid,
          username,
          createdAt: serverTimestamp(),
        });
        notify(`${username} blocked.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/blocks/${targetUid}`);
      }
    },
    [notify, profile]
  );

  const handleReportUser = useCallback(
    async (reportedUid: string, chatId: string, reason: string) => {
      if (!profile) return;
      try {
        await addDoc(collection(db, 'reports'), {
          reporterId: profile.uid,
          reportedUid,
          chatId,
          reason,
          status: 'open',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        notify('Report submitted for admin review.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'reports');
      }
    },
    [notify, profile]
  );

  // Admin handlers
  const handleSaveGame = useCallback(
    async (id: string | null, data: Omit<GameItem, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>) => {
      if (!verifiedUid || !isAdmin) return;
      try {
        if (id) {
          const existing = firestoreGames.find((g) => g.id === id);
          await updateDoc(doc(db, 'games', id), {
            ...data,
            downloads: existing?.downloads ?? 0,
            updatedAt: serverTimestamp(),
          });
          notify(`Updated ${data.title}.`);
        } else {
          await addDoc(collection(db, 'games'), {
            ...data,
            downloads: 0,
            createdBy: verifiedUid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          notify(`Published ${data.title}!`);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, id ? `games/${id}` : 'games');
      }
    },
    [firestoreGames, isAdmin, notify, verifiedUid]
  );

  const handleDeleteGame = useCallback(
    async (id: string) => {
      if (!isAdmin) return;
      try {
        await deleteDoc(doc(db, 'games', id));
        notify('Game deleted.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `games/${id}`);
      }
    },
    [isAdmin, notify]
  );

  const handleSeedStarterGames = useCallback(async () => {
    if (!verifiedUid || !isAdmin) return;
    try {
      const existingSnap = await getDocs(query(collection(db, 'games'), where('releaseType', 'in', ['new', 'old']), limit(1)));
      if (!existingSnap.empty) {
        notify('Games already exist in Firestore.');
        return;
      }
      const batch = writeBatch(db);
      STARTER_GAMES.forEach((g) => {
        batch.set(doc(db, 'games', g.id), {
          title: g.title,
          subtitle: g.subtitle || '',
          description: g.description || '',
          genre: g.genre,
          releaseType: g.releaseType,
          rating: g.rating,
          sizeLabel: g.sizeLabel || '1.4 GB',
          version: g.version || '1.0.0',
          developer: g.developer || 'Nexus Studio',
          downloads: g.downloads || 0,
          imageUrl: g.imageUrl,
          downloadUrl: g.downloadUrl,
          featured: Boolean(g.featured),
          createdBy: verifiedUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      notify('6 starter games saved to Firestore!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'games');
    }
  }, [isAdmin, notify, verifiedUid]);

  const handleSaveBanner = useCallback(
    async (data: BannerSetting) => {
      if (!verifiedUid || !isAdmin) return;
      try {
        await setDoc(doc(db, 'settings', 'banner'), {
          ...data,
          updatedBy: verifiedUid,
          updatedAt: serverTimestamp(),
        });
        setBanner(data);
        notify('Banner updated live.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'settings/banner');
      }
    },
    [isAdmin, notify, verifiedUid]
  );

  const handleSaveNotice = useCallback(
    async (data: UpdateNoticeSetting) => {
      if (!verifiedUid || !isAdmin) return;
      try {
        await setDoc(doc(db, 'settings', 'updateNotice'), {
          ...data,
          updatedBy: verifiedUid,
          updatedAt: serverTimestamp(),
        });
        setUpdateNotice(data);
        notify('Update notice saved.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'settings/updateNotice');
      }
    },
    [isAdmin, notify, verifiedUid]
  );

  const handlePostNotification = useCallback(
    async (data: { title: string; message: string; type: 'new_game' | 'update' | 'event' }) => {
      if (!verifiedUid || !isAdmin) return;
      try {
        await addDoc(collection(db, 'notifications'), {
          ...data,
          createdBy: verifiedUid,
          createdAt: serverTimestamp(),
        });
        notify('Notification published.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'notifications');
      }
    },
    [isAdmin, notify, verifiedUid]
  );

  const handleToggleBlockUser = useCallback(
    async (target: UserProfile) => {
      if (!isAdmin) return;
      try {
        await updateDoc(doc(db, 'users', target.uid), {
          blocked: !target.blocked,
          updatedAt: serverTimestamp(),
        });
        notify(`${target.username} ${target.blocked ? 'unblocked' : 'blocked'}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
      }
    },
    [isAdmin, notify]
  );

  const handleResolveReport = useCallback(
    async (reportId: string, status: 'reviewed' | 'resolved') => {
      if (!isAdmin) return;
      try {
        await updateDoc(doc(db, 'reports', reportId), {
          status,
          updatedAt: serverTimestamp(),
        });
        notify('Report marked resolved.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `reports/${reportId}`);
      }
    },
    [isAdmin, notify]
  );

  const pendingRequestCount = incomingRequests.filter((r) => r.status === 'pending').length;

  return (
    <div className="min-h-dvh pb-24">
      <main className="max-w-lg md:max-w-4xl lg:max-w-6xl mx-auto px-3.5 sm:px-6 pt-3 sm:pt-5">
        {activeTab === 'home' && (
          <HomeView
            games={games}
            banner={banner}
            updateNotice={updateNotice}
            notifications={notifications}
            coins={profile?.coins ?? 0}
            installedIds={installedIds}
            onOpenMenu={() => setShowMenu(true)}
            onClaimCoins={handleClaimCoins}
            onSelectGame={(g) => setSelectedGame(g)}
            onBannerAction={() => {
              const target = games.find((g) => g.id === banner.targetGameId) || games[0];
              if (target) setSelectedGame(target);
            }}
            onQuickAction={(act) => {
              if (act === 'shop') setActiveTab('games');
              else if (act === 'history') setActiveTab('games');
              else if (act === 'setting') setActiveTab('profile');
            }}
            onOpenNotifications={() => setShowNotifs(true)}
          />
        )}

        {activeTab === 'games' && (
          <GamesView
            games={games}
            installedIds={installedIds}
            onSelectGame={(g) => setSelectedGame(g)}
          />
        )}

        {activeTab === 'friends' && (
          <FriendsView
            currentUser={profile}
            allUsers={allUsers}
            friends={friends}
            incomingRequests={incomingRequests}
            outgoingRequests={outgoingRequests}
            onRequireAuth={() => setShowAuth(true)}
            onSendRequest={handleSendFriendRequest}
            onRespondRequest={handleRespondRequest}
            onRemoveFriend={handleRemoveFriend}
            onStartChat={(peer) => {
              setActivePeer(peer);
              setActiveTab('chat');
            }}
          />
        )}

        {activeTab === 'chat' && (
          <ChatView
            currentUser={profile}
            allUsers={allUsers}
            friends={friends}
            threads={threads}
            notifications={notifications}
            blockedIds={blockedIds}
            activePeer={activePeer}
            isAdmin={isAdmin}
            onSelectPeer={setActivePeer}
            onRequireAuth={() => setShowAuth(true)}
            onBlockUser={handleBlockUser}
            onReportUser={handleReportUser}
            onBackHome={() => setActiveTab('home')}
            onOpenSettings={() => setActiveTab('profile')}
            onOpenNotifications={() => setShowNotifs(true)}
            onOpenFriends={() => setActiveTab('friends')}
            onUpdateNote={async (note) => {
              if (!profile) return;
              await handleSaveProfile({
                username: profile.username,
                bio: note,
                photoUrl: profile.photoUrl || '',
              });
            }}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            authUser={authUser}
            profile={profile}
            collection={userCollection}
            friendsCount={friends.length}
            isAdmin={isAdmin}
            onRequireAuth={() => setShowAuth(true)}
            onSignOut={async () => {
              if (profile) {
                await updateDoc(doc(db, 'users', profile.uid), {
                  online: false,
                  lastSeenAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                }).catch(() => undefined);
              }
              await signOut(auth);
              notify('Signed out.');
            }}
            onResendVerification={async () => {
              if (authUser) {
                await sendEmailVerification(authUser);
                notify('Verification email sent.');
              }
            }}
            onRefreshVerification={async () => {
              if (authUser) {
                await authUser.reload();
                setAuthUser({ ...authUser } as FirebaseUser);
                if (authUser.emailVerified) {
                  notify('Email verified!');
                } else {
                  notify('Still awaiting verification.');
                }
              }
            }}
            onSaveProfile={handleSaveProfile}
            onClaimCoins={handleClaimCoins}
            onOpenAdmin={() => setShowAdmin(true)}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelect={(t) => setActiveTab(t)}
        pendingRequests={pendingRequestCount}
      />

      {/* Slide-out Menu Drawer */}
      {showMenu && (
        <div className="fixed inset-0 z-50 flex bg-[#021222]/75 backdrop-blur-sm animate-fade-in">
          <aside className="neon-card w-72 max-w-[82vw] h-full p-5 flex flex-col justify-between rounded-r-3xl">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gamepad2 className="w-6 h-6 text-[#50D0E8]" />
                  <span className="font-display text-lg font-bold text-white">NEXUS PLAY</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMenu(false)}
                  aria-label="Close menu"
                  className="w-9 h-9 rounded-lg bg-[#031b31] text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {profile && (
                <div className="rounded-xl bg-[#031b31]/80 border border-[#42BFF0]/30 p-3 flex items-center justify-between">
                  <div>
                    <p className="font-display font-bold text-sm text-white">{profile.username}</p>
                    <p className="text-[11px] font-mono text-[#50D0E8]">{profile.uniqueId}</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-bold text-[#F778E8] tabular-nums">
                    <Coins className="w-4 h-4" />
                    {profile.coins}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                {(
                  [
                    { key: 'home', label: 'Home Hub', icon: Gamepad2 },
                    { key: 'games', label: 'Game Library', icon: Gamepad2 },
                    { key: 'friends', label: 'Friends & Squad', icon: Users },
                    { key: 'chat', label: 'Live Chat', icon: MessageSquare },
                    { key: 'profile', label: 'Account & Profile', icon: User },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.key);
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl hover:bg-[#42BFF0]/18 flex items-center gap-3 text-sm font-medium text-white cursor-pointer"
                    >
                      <Icon className="w-4 h-4 text-[#50D0E8]" />
                      {item.label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    setShowNotifs(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl hover:bg-[#42BFF0]/18 flex items-center gap-3 text-sm font-medium text-white cursor-pointer"
                >
                  <Bell className="w-4 h-4 text-[#F18473]" />
                  Notifications ({notifications.length})
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      setShowAdmin(true);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F778E8]/18 border border-[#F778E8]/45 flex items-center gap-3 text-sm font-bold text-[#F778E8] cursor-pointer mt-2"
                  >
                    <Shield className="w-4 h-4" />
                    Admin Control Panel
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <PWAInstallButton fullWidth />
              {authUser ? (
                <button
                  type="button"
                  onClick={async () => {
                    await signOut(auth);
                    setShowMenu(false);
                    notify('Signed out.');
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#F4474B]/20 text-[#F18473] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    setShowAuth(true);
                  }}
                  className="coral-cta-btn w-full py-2.5 rounded-xl text-xs font-display font-bold cursor-pointer"
                >
                  SIGN IN / SIGN UP
                </button>
              )}
            </div>
          </aside>
          <div className="flex-1" onClick={() => setShowMenu(false)} />
        </div>
      )}

      {/* Notifications Sheet */}
      {showNotifs && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#021222]/80 backdrop-blur-sm animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="neon-card rounded-2xl w-full max-w-md p-5 space-y-3 relative max-h-[80dvh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowNotifs(false)}
              className="absolute top-4 right-4 text-sky-200 cursor-pointer"
              aria-label="Close notifications"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#F778E8]" />
              NOTIFICATIONS
            </h2>
            {notifications.length === 0 ? (
              <p className="text-xs text-sky-200/70 py-6 text-center">
                No announcements yet. New game drops posted in Admin Panel appear here live.
              </p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="rounded-xl bg-[#031b31]/80 border border-[#42BFF0]/25 p-3">
                  <p className="font-display font-bold text-sm text-white">{n.title}</p>
                  <p className="text-xs text-sky-100/80 mt-0.5">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <AuthModal open={showAuth} onClose={() => setShowAuth(false)} />

      <GameDetailModal
        game={selectedGame}
        installed={selectedGame ? installedIds.has(selectedGame.id) : false}
        onClose={() => setSelectedGame(null)}
        onInstall={handleInstallGame}
      />

      <AdminPanel
        open={showAdmin}
        games={games}
        users={allUsers}
        reports={reports}
        banner={banner}
        updateNotice={updateNotice}
        onClose={() => setShowAdmin(false)}
        onSaveGame={handleSaveGame}
        onDeleteGame={handleDeleteGame}
        onSeedStarterGames={handleSeedStarterGames}
        onSaveBanner={handleSaveBanner}
        onSaveNotice={handleSaveNotice}
        onPostNotification={handlePostNotification}
        onToggleBlockUser={handleToggleBlockUser}
        onResolveReport={handleResolveReport}
      />

      <OfflineIndicator />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl bg-[#063256] border border-[#50D0E8] text-xs font-semibold text-white shadow-[0_8px_24px_rgba(2,16,30,0.7)] animate-fade-in whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NexusPlayApp />
    </ErrorBoundary>
  );
}
