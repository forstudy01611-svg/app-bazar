import {
  AdminNotification,
  CategoryItem,
  ContactMessage,
  ContentEntry,
  DownloadRecord,
  SiteSettings,
  SoftwareItem,
  SoftwareRequest,
  UserAccount,
} from '../types';

// Firebase is intentionally disabled. App Bazar runs in local-only mode.
export const FIREBASE_ENABLED = false;
export const BOOTSTRAPPED_ADMIN_EMAIL = '';

export const db = null;
export const auth: { currentUser: { uid: string; email?: string | null; emailVerified?: boolean; displayName?: string | null } | null } = {
  currentUser: null,
};
export const googleAuthProvider = null;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  _operationType: OperationType,
  _path: string | null
): never {
  throw error instanceof Error ? error : new Error(String(error));
}

export const signInWithGooglePopup = async (): Promise<never> => {
  throw new Error('Firebase authentication is disabled.');
};

export const signOutFirebase = async (): Promise<void> => {};

export function onAuthStateChanged(
  _auth: unknown,
  _callback: (user: { uid: string; email?: string | null; emailVerified?: boolean; displayName?: string | null } | null) => void
): () => void {
  return () => {};
}

export interface FirestorePublicCatalog {
  categories: CategoryItem[];
  software: SoftwareItem[];
  content: ContentEntry[];
  settings: SiteSettings | null;
}

export async function loadPublicCatalogFromFirestore(): Promise<FirestorePublicCatalog> {
  return { categories: [], software: [], content: [], settings: null };
}

export async function seedInitialCatalogToFirestore(
  _categories: CategoryItem[],
  _software: SoftwareItem[],
  _content: ContentEntry[],
  _settings: SiteSettings
): Promise<void> {}

export async function upsertSoftwareToFirestore(_item: SoftwareItem): Promise<void> {}
export async function deleteSoftwareFromFirestore(_id: string): Promise<void> {}
export async function upsertCategoryToFirestore(_cat: CategoryItem): Promise<void> {}
export async function deleteCategoryFromFirestore(_id: string): Promise<void> {}
export async function upsertContentToFirestore(_entry: ContentEntry): Promise<void> {}
export async function deleteContentFromFirestore(_id: string): Promise<void> {}
export async function saveSettingsToFirestore(_settings: SiteSettings): Promise<void> {}

export async function incrementDownloadCountInFirestore(
  _softwareId: string,
  _expectedNextCount: number
): Promise<void> {}

export async function syncUserProfileOnAuth(_fbUser: unknown): Promise<UserAccount> {
  throw new Error('Firebase authentication is disabled.');
}

export async function updateUserProfileNameInFirestore(_uid: string, _name: string): Promise<void> {}
export async function updateUserFavouritesInFirestore(_uid: string, _favourites: string[]): Promise<void> {}
export async function recordUserDownloadInFirestore(_uid: string, _record: DownloadRecord): Promise<void> {}
export async function clearUserDownloadsInFirestore(_uid: string, _downloadIds: string[]): Promise<void> {}
export async function submitContactMessageToFirestore(_msg: ContactMessage): Promise<void> {}

export async function loadPublicFeedbacksFromFirestore(): Promise<ContactMessage[]> {
  return [];
}

export async function submitAdminNotificationToFirestore(_notif: AdminNotification): Promise<void> {}
export async function submitSoftwareRequestToFirestore(_req: SoftwareRequest): Promise<void> {}

export async function loadUserPersonalDataFromFirestore(_uid: string): Promise<{
  downloads: DownloadRecord[];
  requests: SoftwareRequest[];
}> {
  return { downloads: [], requests: [] };
}

export async function loadAdminCollectionsFromFirestore(): Promise<{
  users: UserAccount[];
  messages: ContactMessage[];
  requests: SoftwareRequest[];
  notifications: AdminNotification[];
}> {
  return { users: [], messages: [], requests: [], notifications: [] };
}

export async function toggleUserBlockedInFirestore(_uid: string, _blocked: boolean): Promise<void> {}
export async function updateMessageStatusInFirestore(_id: string, _status: 'unread' | 'read' | 'replied'): Promise<void> {}
export async function deleteMessageInFirestore(_id: string): Promise<void> {}
export async function updateRequestStatusInFirestore(_id: string, _status: 'pending' | 'approved' | 'declined'): Promise<void> {}
export async function deleteRequestInFirestore(_id: string): Promise<void> {}
export async function updateNotificationStatusInFirestore(_id: string, _status: 'unread' | 'resolved'): Promise<void> {}
export async function deleteNotificationInFirestore(_id: string): Promise<void> {}
