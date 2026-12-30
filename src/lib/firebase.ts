import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
  type UserCredential,
} from 'firebase/auth';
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

// User-provided Firebase SDK configuration (connected for Authentication only)
const firebaseConfig = {
  apiKey: 'AIzaSyBQNyJWDfF40Aven3Ed6ps9MNE2ka9d9rY',
  authDomain: 'app-bazar-d25b5.firebaseapp.com',
  projectId: 'app-bazar-d25b5',
  storageBucket: 'app-bazar-d25b5.firebasestorage.app',
  messagingSenderId: '184755772737',
  appId: '1:184755772737:web:5cb9d713ba484933fd95c0',
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const FIREBASE_ENABLED = true;
export const FIRESTORE_ENABLED = false;
export const BOOTSTRAPPED_ADMIN_EMAIL = '';

export const db = null;
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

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

export const signInWithGooglePopup = async (): Promise<UserCredential> => {
  return signInWithPopup(auth, googleAuthProvider);
};

export const signInWithEmailPasswordFirebase = async (
  email: string,
  password: string
): Promise<UserCredential> => {
  return signInWithEmailAndPassword(auth, email, password);
};

export const signUpWithEmailPasswordFirebase = async (
  email: string,
  password: string,
  displayName: string
): Promise<UserCredential> => {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim() }).catch(() => {});
  }
  return cred;
};

export const signOutFirebase = async (): Promise<void> => {
  await signOut(auth);
};

export const deleteCurrentFirebaseUser = async (): Promise<void> => {
  if (auth.currentUser) {
    await deleteUser(auth.currentUser);
  }
};

export function onAuthStateChanged(
  authInstance: typeof auth,
  callback: (user: FirebaseUser | null) => void
): () => void {
  return firebaseOnAuthStateChanged(authInstance, callback);
}

export async function syncUserProfileOnAuth(fbUser: FirebaseUser): Promise<UserAccount> {
  const email = (fbUser.email || '').trim().toLowerCase();
  const fallbackName = email ? email.split('@')[0] : 'User';
  const name = (fbUser.displayName || '').trim() || fallbackName;
  const isGoogle = fbUser.providerData.some((p) => p?.providerId === 'google.com');

  return {
    id: fbUser.uid,
    loginId: email || fbUser.uid,
    email: email || `${fbUser.uid}@firebase.local`,
    name,
    role: 'customer',
    blocked: false,
    mustChangePassword: false,
    passwordHash: '',
    passwordSalt: '',
    favourites: [],
    createdAt: fbUser.metadata?.creationTime
      ? new Date(fbUser.metadata.creationTime).toISOString()
      : new Date().toISOString(),
    authProvider: isGoogle ? 'google' : 'password',
  };
}

// --- Firestore helpers remain safe no-ops (Auth-only integration) ---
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
