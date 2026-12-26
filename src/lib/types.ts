import { Timestamp } from 'firebase/firestore';

export type TabKey = 'home' | 'games' | 'friends' | 'chat' | 'profile';

export const ADMIN_EMAIL = 'gamersourob393@gmail.com';

export const LIMITS = {
  TITLE_MAX: 80,
  SUBTITLE_MAX: 120,
  DESC_MAX: 1500,
  GENRE_MAX: 40,
  USERNAME_MIN: 2,
  USERNAME_MAX: 40,
  BIO_MAX: 240,
  URL_MAX: 600,
  MESSAGE_MAX: 1000,
  REPORT_REASON_MAX: 400,
  NOTIF_TITLE_MAX: 100,
  NOTIF_MSG_MAX: 300,
} as const;

export interface GameItem {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  genre: string;
  releaseType: 'new' | 'old';
  rating: number;
  sizeLabel?: string;
  version?: string;
  developer?: string;
  downloads?: number;
  imageUrl: string;
  downloadUrl: string;
  featured?: boolean;
  createdBy?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  isPreviewOnly?: boolean;
}

export interface UserProfile {
  uid: string;
  username: string;
  uniqueId: string;
  bio?: string;
  photoUrl?: string;
  online: boolean;
  coins: number;
  gamesCount?: number;
  friendsCount?: number;
  achievements?: string[];
  blocked: boolean;
  lastSeenAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CollectionEntry {
  gameId: string;
  title: string;
  genre?: string;
  imageUrl?: string;
  installedAt?: Timestamp | null;
}

export interface FriendEntry {
  friendUid: string;
  username: string;
  uniqueId?: string;
  photoUrl?: string;
  addedAt?: Timestamp | null;
}

export interface FriendRequestItem {
  id: string;
  fromUid: string;
  fromName: string;
  fromUniqueId?: string;
  fromPhoto?: string;
  toUid: string;
  toName: string;
  toUniqueId?: string;
  toPhoto?: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ChatThreadItem {
  id: string;
  participantIds: string[];
  lastMessage?: string;
  lastSenderId?: string;
  lastMessageAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ChatMessageItem {
  id: string;
  senderId: string;
  senderName: string;
  text?: string;
  imageUrl?: string;
  type: 'text' | 'image' | 'emoji';
  createdAt?: Timestamp | null;
}

export interface BannerSetting {
  badgeText: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  imageUrl: string;
  targetGameId?: string;
  updatedAt?: Timestamp | null;
  updatedBy?: string;
}

export interface UpdateNoticeSetting {
  enabled: boolean;
  version: string;
  title: string;
  message: string;
  downloadUrl: string;
  updatedAt?: Timestamp | null;
  updatedBy?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'new_game' | 'update' | 'event';
  gameId?: string;
  createdBy?: string;
  createdAt?: Timestamp | null;
}

export interface ReportItem {
  id: string;
  reporterId: string;
  reportedUid: string;
  chatId?: string;
  reason: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export function sanitizeUrl(raw: string): string {
  const trimmed = raw.trim().slice(0, LIMITS.URL_MAX);
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/')
  ) {
    return trimmed;
  }
  return '';
}

export function makeUniquePlayerId(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6).padEnd(6, '0');
  return `NX-${clean}`;
}

export function sortedPairId(a: string, b: string): string {
  return a < b ? `${a}__${b}` : `${b}__${a}`;
}
