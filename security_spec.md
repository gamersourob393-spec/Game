# Security Specification — Nexus Play

## Data Invariants
1. Public player profiles (`/users/{uid}`) NEVER store email, phone, or other PII. Email lives exclusively in `/userPrivate/{uid}` readable only by the owner or verified admin.
2. Only verified admins (bootstrapped email `gamersourob393@gmail.com` with `email_verified == true` OR presence in `/admins/{uid}`) may create, update, or delete `/games`, `/settings`, `/notifications`, `/admins`, or set `blocked: true` on any user.
3. Users can NEVER modify their own `blocked` status, `uid`, or `createdAt`, nor spoof another user's `fromUid`, `senderId`, or `reporterId`.
4. Chat messages inside `/chats/{chatId}/messages/{messageId}` require the caller to be a participant of the parent `/chats/{chatId}` document (Master Gate via `get()`).
5. Friend requests may only be listed or read by `fromUid` or `toUid`, and terminal statuses (`accepted`, `rejected`) are locked against non-admin updates.
6. All timestamps (`createdAt`, `updatedAt`, `lastSeenAt`, `installedAt`, `addedAt`, `lastMessageAt`) must equal `request.time`.
7. All document IDs are validated with `^[a-zA-Z0-9_\\-]+$` and bounded to `<= 128` chars.
8. Every string and list field enforces explicit `.size()` bounds.

## Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. **Unverified Admin Spoof**: Write `/games/g1` with `token.email == 'gamersourob393@gmail.com'` and `email_verified == false`.
2. **Self-Block Bypass**: User updates `/users/{ownUid}` setting `blocked: false` when currently blocked.
3. **Shadow Field Injection**: Create `/users/{ownUid}` with unexpected field `isAdmin: true`.
4. **PII Leak**: User B reads `/userPrivate/{userAUid}`.
5. **Fake Sender Chat**: User A creates `/chats/{chatId}/messages/m1` with `senderId: userBUid`.
6. **Outsider Chat Read**: User C lists `/chats/{chatAB}/messages`.
7. **ID Poisoning**: Create `/games/` with a 500-char doc ID containing spaces or symbols.
8. **Client Timestamp Forgery**: Create `/notifications/n1` with `createdAt` set to a past timestamp instead of `request.time`.
9. **Friend Request List Scrape**: User C lists `/friendRequests` without belonging to `fromUid`/`toUid`.
10. **Terminal State Re-open**: Update `/friendRequests/r1` from `accepted` back to `pending` as non-admin.
11. **Report Tampering**: Regular user lists or updates `/reports`.
12. **Value Poisoning on Game**: Admin or user writes `/games/g1` with `rating: 99` or 50KB `description`.
