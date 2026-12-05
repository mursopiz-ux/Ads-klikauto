/**
 * Dirty Dozen Security Rule Verification Specification for Smart Publisher.
 * Each test case corresponds to an adversarial payload expected to return PERMISSION_DENIED.
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: 'Unauthenticated Write',
    path: '/users/user_a/stats/current',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Write',
    path: '/users/user_a/private/profile',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User PII Read',
    path: '/users/user_b/private/profile',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'UID Spoofing on Create',
    path: '/users/user_a/stats/current',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Ghost Field Injection',
    path: '/users/user_a/private/profile',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Document ID Poisoning',
    path: '/users/user_a/impressionLogs/invalid.id/../../../bad',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Invalid Target Option',
    path: '/users/user_a/stats/current',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Negative Impression Manipulation',
    path: '/users/user_a/stats/current',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-Spoofed Timestamp',
    path: '/users/user_a/impressionLogs/log_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable Field Overwrite',
    path: '/users/user_a/stats/current',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unbounded Array or Type Poisoning',
    path: '/users/user_a/stats/current',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Tampering Append-Only Impression Logs',
    path: '/users/user_a/impressionLogs/log_1',
    operation: 'delete',
    expected: 'PERMISSION_DENIED',
  },
] as const;
