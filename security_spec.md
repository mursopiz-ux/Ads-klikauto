# Smart Publisher — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership & Verified Identity**: Only an authenticated user with `email_verified == true` and `request.auth.uid == userId` may read or write under `/users/{userId}/**`.
2. **PII Isolation**: User email, full name, and publication identity reside strictly in `/users/{userId}/private/profile` with zero public or cross-user read access.
3. **Immutable Ownership & Timestamps**: `uid` and `createdAt` cannot be modified after document creation. Both `createdAt` and `updatedAt` must match `request.time`.
4. **Target Impression Integrity**: `activeTarget` must strictly be one of `50`, `100`, `500`, or `1000`.
5. **Ad Unit Format Enforcement**: `appId`, `bannerUnitId`, and `rewardedUnitId` must match official AdMob ID patterns (`ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY` / `ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY`).
6. **Append-Only Impression Logs**: Verified SDK impression logs under `/users/{userId}/impressionLogs/{logId}` are immutable once created (`update` and `delete` forbidden) and strictly scoped to `resource.data.uid == request.auth.uid` on `list`.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Write**: Writing to `/users/uid1/stats/current` with `request.auth == null`.
2. **Unverified Email Write**: Writing with `request.auth.token.email_verified == false`.
3. **Cross-User PII Read**: Reading `/users/victimUid/private/profile` while authenticated as `attackerUid`.
4. **UID Spoofing on Create**: Creating `/users/attackerUid/stats/current` with payload `{ uid: "victimUid", ... }`.
5. **Shadow Ghost Field Injection**: Creating/updating profile with extra field `{ isAdmin: true }`.
6. **Document ID Poisoning**: Creating an impression log with a 500-char or invalid-character `logId` (`../etc`).
7. **Invalid Target Option**: Updating `activeTarget` to `999999` instead of `[50, 100, 500, 1000]`.
8. **Negative Impression Manipulation**: Setting `dailyBannerImpressions: -50` or `estimatedRevenueUsd: -10`.
9. **Client-Spoofed Timestamp**: Sending `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()`.
10. **Immutable Field Overwrite**: Updating `createdAt` or `uid` on `/users/uid1/stats/current`.
11. **Unbounded Array / Type Poisoning**: Sending `readArticleIds` with >50 entries or non-string first element `[123]`.
12. **Tampering Impression Logs**: Attempting `update` or `delete` on `/users/uid1/impressionLogs/log1`, or querying `list` without matching `uid`.
