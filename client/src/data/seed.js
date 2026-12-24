import { hashPassword, randomHex } from '../lib/security.js';
import { ADMIN_CREDENTIALS } from '../utils/authConfig.js';

/**
 * Bump this whenever the seed shape changes. Any LocalStorage database with a
 * different version is discarded on boot, so legacy demo accounts written by
 * older builds are removed automatically.
 */
export const DB_VERSION = 2;

/**
 * Clean initial state: exactly one administrator account and empty platform
 * collections. Clients create their own accounts through signup; mediator
 * access is granted manually by the administrator from the Admin Panel.
 */
export async function createSeedDatabase() {
  const now = new Date().toISOString();
  const salt = randomHex(16);
  const passwordHash = await hashPassword(ADMIN_CREDENTIALS.password, salt);

  const admin = {
    id: 'u-admin',
    name: ADMIN_CREDENTIALS.name,
    email: ADMIN_CREDENTIALS.email,
    role: 'admin',
    status: 'active',
    phone: '',
    city: 'New Delhi',
    savedDesigners: [],
    salt,
    passwordHash,
    createdAt: now,
    lastLoginAt: null,
  };

  return {
    version: DB_VERSION,
    seededAt: now,
    users: [admin],
    designers: [],
    projects: [],
    reviews: [],
    inquiries: [],
    reports: [],
    activityLogs: [
      {
        id: 'log-initial',
        actorId: 'system',
        actorName: 'System',
        action: 'Initialised the portal with the administrator account.',
        targetType: 'system',
        targetLabel: 'Initial state',
        createdAt: now,
      },
    ],
  };
}
