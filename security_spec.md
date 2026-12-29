# App Bazar Firestore Security Specification

## 1. Data Invariants
1. Public catalog collections (`software`, `categories`, `content`, `settings`) are readable by everyone (`get`, `list`), but writes (except controlled `+1` `downloadCount` increments on `software`) require verified admin identity.
2. User profiles (`users/{uid}`) store PII (`email`). Only the owner (`request.auth.uid == uid`) or an active admin may `get` them; `list` is restricted strictly to `isAdmin()` or `resource.data.uid == request.auth.uid`.
3. Users can NEVER self-assign `role: 'admin'`, unblock themselves (`blocked: false`), or alter `uid`, `email`, or `createdAt`.
4. Download records live in `users/{uid}/downloads/{downloadId}` and require parent `users/{uid}` existence (Master Gate), unblocked user status, and server timestamp (`request.time`).
5. Contact messages (`messages/{messageId}`) allow public `create` only with `status == 'unread'` and `createdAt == request.time`; `get`, `list`, `update`, and `delete` are strictly admin-only.
6. Software requests (`softwareRequests/{requestId}`) require verified, unblocked users, enforce `userId == request.auth.uid`, initial `status == 'pending'`, and `createdAt == request.time`. Only the author or an admin may `get`/`list`; only admins may `update`/`delete`.

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Privilege Escalation on Create**: `{ uid: "attacker", email: "a@b.com", name: "Hacker", role: "admin", blocked: false, favourites: [], authProvider: "google", createdAt: serverTimestamp() }` on `users/attacker`.
2. **Privilege Escalation on Update**: `{ role: "admin" }` on `users/attacker` by owner.
3. **Self-Unblock**: `{ blocked: false }` on `users/blockedUser` by owner.
4. **Shadow Field Injection**: `{ uid: "u1", ..., isSuperAdmin: true }` on `users/u1`.
5. **Unverified Admin Email Spoof**: Request with `email: "sohailhossain197800@gmail.com"` and `email_verified: false` attempting admin write on `/software/sw-vlc`.
6. **PII Blanket Read**: Non-admin user calling `getDocs(collection(db, "users"))` without matching `uid`.
7. **Contact Inbox Scrape**: Non-admin calling `getDocs(collection(db, "messages"))`.
8. **Malicious Status Shortcutting**: Customer creating `/softwareRequests/req1` with `status: "reviewed"`.
9. **Identity Spoofing on Request**: User A creating `/softwareRequests/req1` with `userId: "userB"`.
10. **Download Count Tampering**: Visitor updating `/software/sw-vlc` with `{ downloadCount: 999999 }` or `{ downloadCount: 1, officialUrl: "https://evil.com" }`.
11. **Path ID Poisoning**: Creating document with 500-char random junk ID or invalid slash characters.
12. **Client Timestamp Spoofing**: Submitting `/messages/m1` with backdated `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
