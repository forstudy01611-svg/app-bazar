import {
  DEFAULT_LOGO_PATH,
  SEED_CATEGORIES,
  SEED_CONTENT,
  SEED_MESSAGES,
  SEED_REQUESTS,
  SEED_SETTINGS,
  SEED_SOFTWARE,
} from '../data/seedData';
import {
  AdminNotification,
  CategoryItem,
  ContactMessage,
  ContentEntry,
  DownloadRecord,
  SiteSettings,
  SoftwareItem,
  SoftwareRequest,
  SubAdminActivityLog,
  UserAccount,
  UserNotification,
} from '../types';
import { hashPassword, randomSalt } from './crypto';

const STORAGE_KEY = 'app_bazar_state_v1';
const THEME_KEY = 'app_bazar_theme';
const SESSION_KEY = 'app_bazar_session_uid';
const NATURAL_STATS_KEY = 'app_bazar_natural_stats_v1';
const ADMIN_CRED_VERSION_KEY = 'app_bazar_admin_cred_v2';
const CLEAR_SEED_SOFTWARE_KEY = 'app_bazar_clear_seed_sw_v1';

export const ADMIN_LOGIN_ID = 'sazzad420';
export const ADMIN_EMAIL = 'sazzad420@appbazar.local';

export interface AppDataState {
  categories: CategoryItem[];
  software: SoftwareItem[];
  content: ContentEntry[];
  users: UserAccount[];
  messages: ContactMessage[];
  requests: SoftwareRequest[];
  notifications: AdminNotification[];
  userNotifications: UserNotification[];
  subAdminLogs: SubAdminActivityLog[];
  downloads: DownloadRecord[];
  settings: SiteSettings;
}

export async function createInitialState(): Promise<AppDataState> {
  // Hash default admin credentials with a fresh random salt at initialization
  const adminSalt = randomSalt();
  const adminHash = await hashPassword('sazzad&luban0022', adminSalt);

  const users: UserAccount[] = [
    {
      id: 'usr-admin-default',
      loginId: ADMIN_LOGIN_ID,
      email: ADMIN_EMAIL,
      name: 'Sazzad',
      role: 'admin',
      isPrimaryAdmin: true,
      blocked: false,
      mustChangePassword: false,
      passwordHash: adminHash,
      passwordSalt: adminSalt,
      favourites: [],
      createdAt: new Date().toISOString(),
      authProvider: 'password',
    },
  ];

  try {
    localStorage.setItem(NATURAL_STATS_KEY, '1');
    localStorage.setItem(ADMIN_CRED_VERSION_KEY, '1');
    localStorage.setItem(CLEAR_SEED_SOFTWARE_KEY, '1');
  } catch {
    // ignore
  }

  return {
    categories: SEED_CATEGORIES,
    software: SEED_SOFTWARE,
    content: SEED_CONTENT,
    users,
    messages: [],
    requests: [],
    notifications: [],
    userNotifications: [],
    subAdminLogs: [],
    downloads: [],
    settings: SEED_SETTINGS,
  };
}

export async function loadAppState(): Promise<AppDataState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppDataState;
      if (parsed && Array.isArray(parsed.software) && Array.isArray(parsed.categories)) {
        let upgraded = false;
        const needsNaturalReset = localStorage.getItem(NATURAL_STATS_KEY) !== '1';
        const needsAdminCredMigration = localStorage.getItem(ADMIN_CRED_VERSION_KEY) !== '1';
        const needsSeedSoftwareClear = localStorage.getItem(CLEAR_SEED_SOFTWARE_KEY) !== '1';

        let patchedSoftware = parsed.software;
        if (needsSeedSoftwareClear) {
          upgraded = true;
          patchedSoftware = [];
          localStorage.setItem(CLEAR_SEED_SOFTWARE_KEY, '1');
        } else if (needsNaturalReset) {
          patchedSoftware = parsed.software.map((item) => {
            if (item.downloadCount === 0) return item;
            upgraded = true;
            return { ...item, downloadCount: 0 };
          });
        }

        let patchedUsers = parsed.users || [];
        if (needsSeedSoftwareClear) {
          patchedUsers = patchedUsers.map((u) => ({ ...u, favourites: [] }));
        }
        let patchedMessages = parsed.messages || [];
        let patchedRequests = parsed.requests || [];
        let patchedDownloads = needsSeedSoftwareClear ? [] : parsed.downloads || [];

        if (needsNaturalReset || needsAdminCredMigration) {
          upgraded = true;
          const adminSalt = randomSalt();
          const adminHash = await hashPassword('sazzad&luban0022', adminSalt);

          patchedUsers = (needsNaturalReset
            ? patchedUsers.filter((u) => u.id !== 'usr-demo-customer')
            : patchedUsers
          ).map((u) =>
            u.id === 'usr-admin-default' || u.isPrimaryAdmin || (needsNaturalReset && u.role === 'admin')
              ? {
                  ...u,
                  loginId: ADMIN_LOGIN_ID,
                  email: ADMIN_EMAIL,
                  name: 'Sazzad',
                  isPrimaryAdmin: true,
                  passwordHash: adminHash,
                  passwordSalt: adminSalt,
                  favourites: needsNaturalReset ? [] : u.favourites,
                }
              : u
          );

          if (!patchedUsers.some((u) => u.role === 'admin')) {
            patchedUsers.unshift({
              id: 'usr-admin-default',
              loginId: ADMIN_LOGIN_ID,
              email: ADMIN_EMAIL,
              name: 'Sazzad',
              role: 'admin',
              isPrimaryAdmin: true,
              blocked: false,
              mustChangePassword: false,
              passwordHash: adminHash,
              passwordSalt: adminSalt,
              favourites: [],
              createdAt: new Date().toISOString(),
              authProvider: 'password',
            });
          }

          if (needsNaturalReset) {
            patchedMessages = [];
            patchedRequests = [];
            patchedDownloads = [];

            if (localStorage.getItem(SESSION_KEY) === 'usr-demo-customer') {
              localStorage.removeItem(SESSION_KEY);
            }
            localStorage.setItem(NATURAL_STATS_KEY, '1');
          }
          localStorage.setItem(ADMIN_CRED_VERSION_KEY, '1');
        }

        const needsLogo = !parsed.settings?.logoUrl || !parsed.settings.logoUrl.trim();
        const needsNotifications = !Array.isArray(parsed.notifications);
        const needsUserNotifications = !Array.isArray(parsed.userNotifications);
        const needsSubAdminLogs = !Array.isArray(parsed.subAdminLogs);
        const needsContentPrune = (parsed.content || []).some(
          (c) => c.type === 'ebook' || c.type === 'course' || c.type === 'blog'
        );
        const needsSocialPatch =
          !parsed.settings?.socialLinks?.facebook ||
          !parsed.settings?.socialLinks?.instagram ||
          !parsed.settings?.socialLinks?.whatsapp;

        if (upgraded || needsLogo || needsNotifications || needsUserNotifications || needsSubAdminLogs || needsContentPrune || needsSocialPatch) {
          const updatedState: AppDataState = {
            ...parsed,
            software: patchedSoftware,
            content: (parsed.content || []).filter((c) => c.type === 'about'),
            users: patchedUsers.map((u) =>
              u.id === 'usr-admin-default' ? { ...u, isPrimaryAdmin: true } : u
            ),
            messages: patchedMessages,
            requests: patchedRequests,
            notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
            userNotifications: Array.isArray(parsed.userNotifications) ? parsed.userNotifications : [],
            subAdminLogs: Array.isArray(parsed.subAdminLogs) ? parsed.subAdminLogs : [],
            downloads: patchedDownloads,
            settings: {
              ...SEED_SETTINGS,
              ...parsed.settings,
              logoUrl: needsLogo ? DEFAULT_LOGO_PATH : parsed.settings.logoUrl,
              socialLinks: {
                ...SEED_SETTINGS.socialLinks,
                ...(parsed.settings?.socialLinks || {}),
                facebook: parsed.settings?.socialLinks?.facebook || SEED_SETTINGS.socialLinks.facebook,
                instagram: parsed.settings?.socialLinks?.instagram || SEED_SETTINGS.socialLinks.instagram,
                whatsapp: parsed.settings?.socialLinks?.whatsapp || SEED_SETTINGS.socialLinks.whatsapp,
              },
            },
          };
          saveAppState(updatedState);
          return updatedState;
        }
        return parsed;
      }
    }
  } catch {
    // Fall through to fresh initialization
  }
  const initial = await createInitialState();
  saveAppState(initial);
  return initial;
}

export function saveAppState(state: AppDataState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota exceeded or unavailable
  }
}

export function loadTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // default dark navy
  }
  return 'dark';
}

export function saveTheme(theme: 'dark' | 'light'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function loadSessionUserId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveSessionUserId(uid: string | null): void {
  try {
    if (uid) localStorage.setItem(SESSION_KEY, uid);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function normalizeLoginToEmail(input: string): string {
  const cleaned = input.trim().toLowerCase();
  if (!cleaned) return '';
  if (cleaned === ADMIN_LOGIN_ID) return ADMIN_EMAIL;
  if (!cleaned.includes('@')) return `${cleaned}@appbazar.local`;
  return cleaned;
}

export function exportStateAsJson(state: AppDataState): void {
  const exportSafe = {
    ...state,
    users: state.users.map(({ passwordHash: _h, passwordSalt: _s, ...rest }) => rest),
  };
  const blob = new Blob([JSON.stringify(exportSafe, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `app-bazar-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
