# Security Specification — 2nd MBBS Master Portal (`mdrive.live`)

## 1. Data Invariants
1. Students can read non-PII study catalog entries in `/resources/{resourceId}` (`status in ['active', 'archived']`) without signing in.
2. Only a verified admin (`email == 'thejasupun2005@gmail.com' && email_verified == true`, or a UID registered server-side in `/admins/{uid}`) may create, update, archive, or delete `/resources/{resourceId}`.
3. Document IDs must match `^[a-zA-Z0-9_-]+$` and be at most 128 characters.
4. Every string field is strictly bounded in size, matching `firebase-blueprint.json` verbatim.
5. `viewUrl` must strictly match `^https?://.+`; `downloadUrl` must be empty or match `^https?://.+` (blocks `javascript:` / `data:`).
6. `authorUid` must equal `request.auth.uid` on create and remain immutable on update.
7. `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on both create and update.
8. Clients cannot self-assign admin roles in `/admins/{uid}` (`create`, `update`, `delete` denied).

## 2. Adversarial Test Matrix ("Dirty Dozen")
1. Unauthenticated `create` to `/resources/res_1` -> **DENIED**
2. Signed-in non-admin `create` / `update` / `delete` to `/resources/res_1` -> **DENIED**
3. Spoofed admin email with `email_verified: false` writing to `/resources/res_1` -> **DENIED**
4. Shadow field injection (`{ ..., isAdmin: true }`) on `create` -> **DENIED**
5. Ghost field injection on `update` -> **DENIED**
6. `javascript:alert(1)` injected in `viewUrl` or `downloadUrl` -> **DENIED**
7. Oversized `name` (> 220 chars) or `meta` (> 300 chars) -> **DENIED**
8. Poisoned document ID (`"../../bad$id"` or > 128 chars) -> **DENIED**
9. Spoofed `authorUid` different from `request.auth.uid` on `create` -> **DENIED**
10. Client-forged `createdAt` / `updatedAt` not matching `request.time` -> **DENIED**
11. Mutating immutable `authorUid` or `createdAt` on `update` -> **DENIED**
12. Client `create` or `update` to `/admins/{uid}` to escalate privilege -> **DENIED**
