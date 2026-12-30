/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthPage } from './components/AuthPage';
import { CategoryPage } from './components/CategoryPage';
import { ChatbotWidget } from './components/ChatbotWidget';
import { AboutPage, AdvertisePage, ContactPage } from './components/ContentPages';
import { CustomerDashboard } from './components/CustomerDashboard';
import { DetailPage } from './components/DetailPage';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomePage } from './components/HomePage';
import { SetupGuideView } from './components/SetupGuideView';
import { apiFetch } from './lib/api';
import {
  detectVisitorDevice,
  generateId,
  getAvailableDownloadPlatforms,
  getDownloadUrlForPlatform,
  isSafeUrl,
  isStoreLandingPageUrl,
} from './lib/crypto';
import {
  auth,
  clearUserDownloadsInFirestore,
  deleteCurrentFirebaseUser,
  deleteMessageInFirestore,
  incrementDownloadCountInFirestore,
  loadAdminCollectionsFromFirestore,
  loadPublicCatalogFromFirestore,
  loadPublicFeedbacksFromFirestore,
  loadUserPersonalDataFromFirestore,
  onAuthStateChanged,
  recordUserDownloadInFirestore,
  seedInitialCatalogToFirestore,
  signOutFirebase,
  submitAdminNotificationToFirestore,
  submitContactMessageToFirestore,
  submitSoftwareRequestToFirestore,
  syncUserProfileOnAuth,
  updateMessageStatusInFirestore,
  updateUserFavouritesInFirestore,
  updateUserProfileNameInFirestore,
} from './lib/firebase';
import { Language, loadLanguage, saveLanguage, TRANSLATIONS } from './lib/i18n';
import {
  AppDataState,
  loadAppState,
  loadSessionUserId,
  loadTheme,
  saveAppState,
  saveSessionUserId,
  saveTheme,
} from './lib/store';
import {
  AdminNotification,
  AppPage,
  ContactMessage,
  FeedbackReply,
  Platform,
  SoftwareItem,
  SubAdminActivityLog,
  UserAccount,
  UserNotification,
} from './types';

export default function App() {
  const [data, setData] = useState<AppDataState | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());
  const [lang, setLang] = useState<Language>(() => loadLanguage());
  const [page, setPage] = useState<AppPage>({ view: 'home' });
  const [sessionUserId, setSessionUserId] = useState<string | null>(() => loadSessionUserId());
  const [visitorActorId] = useState<string>(() => {
    try {
      const existing = localStorage.getItem('app_bazar_visitor_id_v1');
      if (existing) return existing;
      const fresh = generateId('vis');
      localStorage.setItem('app_bazar_visitor_id_v1', fresh);
      return fresh;
    } catch {
      return generateId('vis');
    }
  });
  const [likedFeedbackIds, setLikedFeedbackIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('app_bazar_liked_feedbacks_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  });
  const [toast, setToast] = useState<string | null>(null);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    saveTheme(theme);
  }, [theme]);

  // Sync language preference on <html> and persist
  useEffect(() => {
    document.documentElement.lang = lang;
    saveLanguage(lang);
  }, [lang]);

  // Load initial state, public Firestore catalog, and subscribe to Firebase Auth
  useEffect(() => {
    let active = true;
    let unsubscribeAuth: (() => void) | undefined;

    loadAppState().then(async (loaded) => {
      if (!active) return;
      setData(loaded);

      try {
        const [
          categoriesRes,
          softwareRes,
          contentRes,
          settingsRes,
          contactRes,
          alertsRes,
        ] = await Promise.all([
          apiFetch('/api/categories')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          apiFetch('/api/software')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          apiFetch('/api/content')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          apiFetch('/api/settings')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          apiFetch('/api/contact')
            .then((r) => (r.ok ? (r.json() as Promise<{ messages?: ContactMessage[] }>) : null))
            .catch(() => null),
          apiFetch('/api/user-alerts')
            .then((r) => (r.ok ? (r.json() as Promise<{ alerts?: UserNotification[] }>) : null))
            .catch(() => null),
        ]);
        if (!active) return;

        // If Supabase tables exist but catalog is empty, auto-seed once quietly
        if (
          categoriesRes?.source === 'seed' &&
          softwareRes?.source === 'seed'
        ) {
          void apiFetch('/api/supabase/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              categories: loaded.categories,
              software: loaded.software,
              content: loaded.content,
              settings: loaded.settings,
            }),
          }).catch(() => {});
        }

        const apiMessages = Array.isArray(contactRes?.messages) ? contactRes.messages : [];
        const apiAlerts = Array.isArray(alertsRes?.alerts) ? alertsRes.alerts : [];
        setData((prev) => {
          if (!prev) return prev;
          const byId = new Map<string, ContactMessage>();
          for (const m of prev.messages) byId.set(m.id, m);
          for (const m of apiMessages) {
            const existing = byId.get(m.id);
            byId.set(m.id, {
              ...m,
              authorUserId: m.authorUserId || existing?.authorUserId,
              authorRole: m.authorRole || existing?.authorRole,
              likesCount: typeof m.likesCount === 'number' ? m.likesCount : existing?.likesCount || 0,
              likedBy: m.likedBy && m.likedBy.length > 0 ? m.likedBy : existing?.likedBy || [],
              replies: m.replies && m.replies.length > 0 ? m.replies : existing?.replies || [],
            });
          }
          const mergedMessages = Array.from(byId.values()).sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt)
          );

          const notifMap = new Map<string, UserNotification>();
          for (const n of prev.userNotifications || []) notifMap.set(n.id, n);
          for (const a of apiAlerts) {
            const existing = notifMap.get(a.id);
            notifMap.set(a.id, existing ? { ...a, read: existing.read || a.read } : a);
          }
          const mergedUserNotifs = Array.from(notifMap.values()).sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt)
          );

          const next: AppDataState = {
            ...prev,
            categories:
              categoriesRes?.source === 'supabase' && Array.isArray(categoriesRes.categories) && categoriesRes.categories.length > 0
                ? categoriesRes.categories
                : prev.categories,
            software:
              softwareRes?.source === 'supabase' && Array.isArray(softwareRes.software) && softwareRes.software.length > 0
                ? softwareRes.software
                : prev.software,
            content:
              contentRes?.source === 'supabase' && Array.isArray(contentRes.content) && contentRes.content.length > 0
                ? contentRes.content
                : prev.content,
            settings:
              settingsRes?.source === 'supabase' && settingsRes.settings
                ? settingsRes.settings
                : prev.settings,
            messages: mergedMessages,
            userNotifications: mergedUserNotifs,
          };
          saveAppState(next);
          return next;
        });
      } catch {
        // Keep bundled catalog if Supabase tables are not initialized yet or offline
      }

      unsubscribeAuth = onAuthStateChanged(auth, async (fbUser) => {
        if (!active || !fbUser) return;
        try {
          const syncedUser = await syncUserProfileOnAuth(fbUser);
          if (!active) return;
          if (syncedUser.blocked) {
            await signOutFirebase();
            return;
          }

          let remoteFavs = syncedUser.favourites;
          let remoteBlocked = false;
          try {
            const syncRes = await apiFetch('/api/users/sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id: syncedUser.id,
                name: syncedUser.name,
                email: syncedUser.email,
                loginId: syncedUser.loginId,
                role: syncedUser.role,
                favourites: syncedUser.favourites,
              }),
            });
            if (syncRes.ok) {
              const syncData = (await syncRes.json()) as {
                persistedToSupabase?: boolean;
                user?: { favourites?: string[]; blocked?: boolean };
              };
              if (syncData.persistedToSupabase && syncData.user) {
                if (syncData.user.blocked) remoteBlocked = true;
                if (Array.isArray(syncData.user.favourites)) {
                  remoteFavs = syncData.user.favourites;
                }
              }
            }
          } catch {
            // ignore network errors
          }

          if (!active) return;
          if (remoteBlocked) {
            await signOutFirebase();
            return;
          }

          let isBlockedLocally = false;
          setData((prev) => {
            if (!prev) return prev;
            const existing = prev.users.find((u) => u.id === syncedUser.id);
            if (existing?.blocked) {
              isBlockedLocally = true;
              return prev;
            }
            const nextUsers = existing
              ? prev.users.map((u) =>
                  u.id === syncedUser.id
                    ? {
                        ...u,
                        ...syncedUser,
                        name: u.name || syncedUser.name,
                        favourites:
                          remoteFavs && remoteFavs.length > 0
                            ? remoteFavs
                            : u.favourites && u.favourites.length > 0
                              ? u.favourites
                              : syncedUser.favourites,
                        blocked: u.blocked,
                        role: u.role,
                      }
                    : u
                )
              : [...prev.users, { ...syncedUser, favourites: remoteFavs }];
            const next = { ...prev, users: nextUsers };
            saveAppState(next);
            return next;
          });
          if (isBlockedLocally) {
            await signOutFirebase();
            return;
          }
          setSessionUserId(syncedUser.id);
          saveSessionUserId(syncedUser.id);

          const personal = await loadUserPersonalDataFromFirestore(fbUser.uid);
          if (!active) return;

          if (syncedUser.role === 'admin') {
            const existingCat = await loadPublicCatalogFromFirestore();
            if (existingCat.software.length === 0) {
              await seedInitialCatalogToFirestore(
                loaded.categories,
                loaded.software,
                loaded.content,
                loaded.settings
              );
            }
            const adminCollections = await loadAdminCollectionsFromFirestore();
            if (!active) return;
            setData((prev) => {
              if (!prev) return prev;
              const mergedUsers = [...prev.users];
              for (const u of adminCollections.users) {
                const idx = mergedUsers.findIndex((row) => row.id === u.id);
                if (idx >= 0) mergedUsers[idx] = { ...mergedUsers[idx], ...u };
                else mergedUsers.push(u);
              }
              const notifMap = new Map<string, AdminNotification>();
              for (const n of prev.notifications || []) notifMap.set(n.id, n);
              for (const n of adminCollections.notifications || []) notifMap.set(n.id, n);
              const msgMap = new Map<string, ContactMessage>();
              for (const m of prev.messages) msgMap.set(m.id, m);
              for (const m of adminCollections.messages) {
                const existing = msgMap.get(m.id);
                msgMap.set(m.id, {
                  ...m,
                  authorUserId: existing?.authorUserId || m.authorUserId,
                  authorRole: existing?.authorRole || m.authorRole,
                  likesCount:
                    typeof existing?.likesCount === 'number'
                      ? existing.likesCount
                      : m.likesCount || 0,
                  likedBy: existing?.likedBy || m.likedBy || [],
                  replies: existing?.replies || m.replies || [],
                });
              }
              const next: AppDataState = {
                ...prev,
                users: mergedUsers,
                messages: Array.from(msgMap.values()).sort((a, b) =>
                  b.createdAt.localeCompare(a.createdAt)
                ),
                requests: adminCollections.requests.length > 0 ? adminCollections.requests : prev.requests,
                notifications: Array.from(notifMap.values()).sort((a, b) =>
                  b.createdAt.localeCompare(a.createdAt)
                ),
                downloads: personal.downloads.length > 0 ? personal.downloads : prev.downloads,
              };
              saveAppState(next);
              return next;
            });
          } else if (personal.downloads.length > 0 || personal.requests.length > 0) {
            setData((prev) => {
              if (!prev) return prev;
              const next: AppDataState = {
                ...prev,
                downloads:
                  personal.downloads.length > 0 ? personal.downloads : prev.downloads,
                requests: personal.requests.length > 0 ? personal.requests : prev.requests,
              };
              saveAppState(next);
              return next;
            });
          }
        } catch {
          // Handled via handleFirestoreError / ErrorBoundary or offline fallback
        }
      });
    });

    return () => {
      active = false;
      if (unsubscribeAuth) unsubscribeAuth();
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3600);
  };

  const updateState = (updater: (prev: AppDataState) => AppDataState) => {
    setData((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveAppState(next);
      return next;
    });
  };

  const navigate = (nextPage: AppPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentUser: UserAccount | null =
    data && sessionUserId
      ? data.users.find((u) => u.id === sessionUserId && !u.blocked) || null
      : null;

  // Sync notifications, feedback, requests, users, and sub-admin activity logs from Supabase backend when admin session is active
  useEffect(() => {
    if (currentUser?.role !== 'admin') return;
    let active = true;
    const isPrimary = Boolean(currentUser.isPrimaryAdmin || currentUser.id === 'usr-admin-default');
    Promise.all([
      apiFetch('/api/notifications')
        .then((r) => (r.ok ? (r.json() as Promise<{ notifications?: AdminNotification[] }>) : null))
        .catch(() => null),
      apiFetch('/api/contact')
        .then((r) => (r.ok ? (r.json() as Promise<{ messages?: ContactMessage[] }>) : null))
        .catch(() => null),
      apiFetch('/api/requests')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      apiFetch('/api/users')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      isPrimary
        ? apiFetch('/api/subadmin-logs')
            .then((r) => (r.ok ? (r.json() as Promise<{ logs?: SubAdminActivityLog[] }>) : null))
            .catch(() => null)
        : Promise.resolve(null),
    ]).then(([notifJson, msgJson, reqJson, usersJson, logJson]) => {
      if (!active) return;
      const fetchedNotifs = Array.isArray(notifJson?.notifications) ? notifJson.notifications : [];
      const fetchedMsgs = Array.isArray(msgJson?.messages) ? msgJson.messages : [];
      const fetchedReqs = Array.isArray(reqJson?.requests) ? reqJson.requests : [];
      const fetchedUsers = Array.isArray(usersJson?.users) ? usersJson.users : [];
      const fetchedLogs = Array.isArray(logJson?.logs) ? logJson.logs : [];
      if (
        fetchedNotifs.length === 0 &&
        fetchedMsgs.length === 0 &&
        fetchedReqs.length === 0 &&
        fetchedUsers.length === 0 &&
        fetchedLogs.length === 0
      ) {
        return;
      }

      setData((prev) => {
        if (!prev) return prev;
        const nMap = new Map<string, AdminNotification>();
        for (const n of prev.notifications || []) nMap.set(n.id, n);
        for (const n of fetchedNotifs) nMap.set(n.id, n);

        const mMap = new Map<string, ContactMessage>();
        for (const m of prev.messages) mMap.set(m.id, m);
        for (const m of fetchedMsgs) {
          const existing = mMap.get(m.id);
          mMap.set(m.id, {
            ...m,
            authorUserId: m.authorUserId || existing?.authorUserId,
            authorRole: m.authorRole || existing?.authorRole,
            likesCount: typeof m.likesCount === 'number' ? m.likesCount : existing?.likesCount || 0,
            likedBy: m.likedBy && m.likedBy.length > 0 ? m.likedBy : existing?.likedBy || [],
            replies: m.replies && m.replies.length > 0 ? m.replies : existing?.replies || [],
          });
        }

        const rMap = new Map<string, AppDataState['requests'][number]>();
        for (const r of prev.requests) rMap.set(r.id, r);
        for (const r of fetchedReqs) rMap.set(r.id, r);

        const uMap = new Map<string, UserAccount>();
        for (const u of prev.users) uMap.set(u.id, u);
        for (const ru of fetchedUsers) {
          const existing = uMap.get(ru.id);
          uMap.set(
            ru.id,
            existing
              ? {
                  ...existing,
                  name: ru.name || existing.name,
                  email: ru.email || existing.email,
                  blocked: Boolean(ru.blocked),
                  favourites:
                    Array.isArray(ru.favourites) && ru.favourites.length > 0
                      ? ru.favourites
                      : existing.favourites,
                }
              : {
                  ...ru,
                  passwordHash: '',
                  passwordSalt: '',
                }
          );
        }

        const lMap = new Map<string, SubAdminActivityLog>();
        for (const l of prev.subAdminLogs || []) lMap.set(l.id, l);
        for (const l of fetchedLogs) lMap.set(l.id, l);

        const next: AppDataState = {
          ...prev,
          users: Array.from(uMap.values()),
          requests: Array.from(rMap.values()).sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt)
          ),
          notifications: Array.from(nMap.values()).sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt)
          ),
          messages: Array.from(mMap.values()).sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt)
          ),
          subAdminLogs: Array.from(lMap.values())
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .slice(0, 300),
        };
        saveAppState(next);
        return next;
      });
    });
    return () => {
      active = false;
    };
  }, [currentUser?.id, currentUser?.role, currentUser?.isPrimaryAdmin]);

  const handleToggleFavourite = (softwareId: string) => {
    if (!currentUser) {
      showToast('Sign in to save favourite software.');
      navigate({ view: 'auth' });
      return;
    }
    const already = currentUser.favourites.includes(softwareId);
    const nextFavs = already
      ? currentUser.favourites.filter((id) => id !== softwareId)
      : [...currentUser.favourites, softwareId];

    updateState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              favourites: nextFavs,
            }
          : u
      ),
    }));
    void apiFetch(`/api/users/${encodeURIComponent(currentUser.id)}/favourites`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ favourites: nextFavs }),
    }).catch(() => {});
    if (auth.currentUser && auth.currentUser.uid === currentUser.id) {
      void updateUserFavouritesInFirestore(currentUser.id, nextFavs);
    }
    showToast(already ? 'Removed from favourites.' : 'Saved to favourites.');
  };

  const handleDownloadClick = (item: SoftwareItem, targetPlatform?: Platform) => {
    const visitorDevice = detectVisitorDevice();
    const availablePlatforms = getAvailableDownloadPlatforms(item);

    let chosenPlatform: Platform | undefined = targetPlatform;
    let resolvedUrl = '';

    // Strict rule: Android users can ONLY download Android versions
    if (visitorDevice === 'Android') {
      if (targetPlatform && targetPlatform !== 'Android') {
        showToast(
          lang === 'bn'
            ? 'Android ডিভাইস থেকে শুধুমাত্র Android ভার্সনই ডাউনলোড করা যাবে।'
            : 'Android users can only download the Android version.'
        );
        return;
      }
      const androidSupported = item.platforms.includes('Android');
      const androidUrl = androidSupported ? getDownloadUrlForPlatform(item, 'Android') : '';
      if (!androidSupported || !androidUrl || !isSafeUrl(androidUrl)) {
        showToast(
          lang === 'bn'
            ? `দুঃখিত, ${item.name}-এর Android ভার্সন নেই। Android ডিভাইস থেকে Android ভার্সন ছাড়া ডাউনলোড করা যাবে না।`
            : `Sorry, ${item.name} has no Android version. Android users cannot download non-Android versions.`
        );
        return;
      }
      chosenPlatform = 'Android';
      resolvedUrl = androidUrl;
    } else if (targetPlatform) {
      resolvedUrl = getDownloadUrlForPlatform(item, targetPlatform);
      if (!resolvedUrl || !isSafeUrl(resolvedUrl)) {
        showToast(
          lang === 'bn'
            ? `দুঃখিত, ${item.name} এই ডিভাইসের (${targetPlatform}) জন্য নেই।`
            : `Sorry, ${item.name} is not available for ${targetPlatform}.`
        );
        return;
      }
    } else if (visitorDevice !== 'Unknown') {
      const deviceSupported = item.platforms.includes(visitorDevice as Platform);
      const deviceUrl = deviceSupported ? getDownloadUrlForPlatform(item, visitorDevice) : '';
      if (!deviceSupported || !deviceUrl || !isSafeUrl(deviceUrl)) {
        const availList = availablePlatforms.length > 0 ? availablePlatforms : item.platforms;
        showToast(
          lang === 'bn'
            ? availList.length > 0
              ? `দুঃখিত, ${item.name} আপনার এই ডিভাইসের (${visitorDevice}) জন্য নেই। এটি ${availList.join(', ')}-এর জন্য আছে।`
              : `দুঃখিত, ${item.name} এই ডিভাইসের (${visitorDevice}) জন্য নেই।`
            : availList.length > 0
            ? `Sorry, ${item.name} is not available for your device (${visitorDevice}). Available for: ${availList.join(', ')}.`
            : `Sorry, ${item.name} is not available for your device (${visitorDevice}).`
        );
        return;
      }
      chosenPlatform = visitorDevice as Platform;
      resolvedUrl = deviceUrl;
    } else {
      for (const plat of item.platforms) {
        const candidate = getDownloadUrlForPlatform(item, plat);
        if (candidate && isSafeUrl(candidate)) {
          chosenPlatform = plat;
          resolvedUrl = candidate;
          break;
        }
      }
    }

    if (!resolvedUrl || !isSafeUrl(resolvedUrl)) {
      showToast(
        lang === 'bn'
          ? `${item.name}-এর ডাইরেক্ট ডাউনলোড লিংক এখনো যুক্ত করা হয়নি।`
          : `No direct installer URL is configured for ${item.name} yet.`
      );
      return;
    }

    const dlRecord = {
      id: generateId('dl'),
      userId: currentUser ? currentUser.id : 'visitor',
      softwareId: item.id,
      softwareName: item.name,
      platform: chosenPlatform || item.platforms[0] || 'Cross-Platform',
      downloadedAt: new Date().toISOString(),
    };

    // Increment count & record history
    updateState((prev) => ({
      ...prev,
      software: prev.software.map((s) =>
        s.id === item.id ? { ...s, downloadCount: s.downloadCount + 1 } : s
      ),
      downloads: [dlRecord, ...prev.downloads],
    }));

    void incrementDownloadCountInFirestore(item.id, item.downloadCount + 1);
    if (auth.currentUser && currentUser && auth.currentUser.uid === currentUser.id) {
      void recordUserDownloadInFirestore(currentUser.id, dlRecord);
    }
    void apiFetch('/api/downloads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dlRecord),
    }).catch(() => {});

    if (isStoreLandingPageUrl(resolvedUrl)) {
      // Store pages (e.g. Google Play Store) block iframe framing; open via safe anchor element
      const link = document.createElement('a');
      link.href = resolvedUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast(
        lang === 'bn'
          ? `${item.name}-এর Store পেজ খোলা হচ্ছে (ইনস্টল করতে Store-এ ট্যাপ করুন)...`
          : `Opening official store page for ${item.name}...`
      );
    } else {
      // Direct installer / .apk file: download directly inside the page without leaving App Bazar
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.setAttribute('aria-hidden', 'true');
      iframe.setAttribute('referrerpolicy', 'no-referrer');
      iframe.setAttribute('sandbox', 'allow-downloads');
      iframe.src = resolvedUrl;
      document.body.appendChild(iframe);
      setTimeout(() => iframe.remove(), 60000);
      showToast(
        lang === 'bn'
          ? `${item.name} (${chosenPlatform || dlRecord.platform})-এর অফিসিয়াল ডাউনলোড শুরু হয়েছে...`
          : `Official download started for ${item.name} (${chosenPlatform || dlRecord.platform})...`
      );
    }
  };

  const appendSubAdminLog = (user: UserAccount, action: string, details: string) => {
    if (user.role !== 'admin' || user.isPrimaryAdmin || user.id === 'usr-admin-default') return;
    const entry: SubAdminActivityLog = {
      id: generateId('salog'),
      subAdminId: user.id,
      subAdminLoginId: user.email,
      subAdminName: user.name,
      action,
      details,
      createdAt: new Date().toISOString(),
    };
    updateState((prev) => ({
      ...prev,
      subAdminLogs: [entry, ...(prev.subAdminLogs || [])].slice(0, 300),
    }));
    void apiFetch('/api/subadmin-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    }).catch(() => {});
  };

  const handleSignIn = (user: UserAccount) => {
    setSessionUserId(user.id);
    saveSessionUserId(user.id);
    appendSubAdminLog(user, 'Signed In', `Sub-admin "${user.email}" signed in.`);
    if (user.role === 'admin') {
      navigate({ view: 'admin', section: 'overview' });
    } else {
      navigate({ view: 'customer', section: 'profile' });
    }
  };

  const handleLogout = () => {
    if (currentUser) {
      appendSubAdminLog(currentUser, 'Signed Out', `Sub-admin "${currentUser.email}" signed out.`);
    }
    if (auth.currentUser) {
      void signOutFirebase();
    }
    setSessionUserId(null);
    saveSessionUserId(null);
    navigate({ view: 'home' });
    showToast('Signed out.');
  };

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#05192D] text-slate-500">
        <span className="font-display text-lg font-medium">Loading App Bazar…</span>
      </div>
    );
  }

  const favourites = currentUser ? currentUser.favourites : [];
  const isAdminView = page.view === 'admin' && currentUser?.role === 'admin';
  const activeDetailItem =
    page.view === 'detail' ? data.software.find((s) => s.id === page.softwareId) : undefined;
  const aboutEntry = data.content.find((c) => c.type === 'about');

  const visibleUserNotifications = (data.userNotifications || []).filter((n) =>
    n.targetUserId ? Boolean(currentUser && n.targetUserId === currentUser.id) : true
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#05192D] dark:text-slate-100">
      <Header
        settings={data.settings}
        categories={data.categories}
        software={data.software}
        userNotifications={visibleUserNotifications}
        onMarkNotificationsRead={() => {
          updateState((prev) => ({
            ...prev,
            userNotifications: (prev.userNotifications || []).map((n) =>
              !n.targetUserId || (currentUser && n.targetUserId === currentUser.id)
                ? { ...n, read: true }
                : n
            ),
          }));
          if (currentUser) {
            void apiFetch('/api/user-alerts/mark-read', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ userId: currentUser.id }),
            }).catch(() => {});
          }
        }}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        lang={lang}
        onChangeLang={setLang}
        currentPage={page}
        onNavigate={navigate}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {page.view === 'home' && (
          <HomePage
            lang={lang}
            settings={data.settings}
            categories={data.categories}
            software={data.software}
            favourites={favourites}
            onToggleFavourite={handleToggleFavourite}
            onDownloadClick={handleDownloadClick}
            onNavigate={navigate}
          />
        )}

        {page.view === 'category' && (
          <CategoryPage
            key={`${page.categorySlug || 'all'}-${page.platform || 'all'}`}
            lang={lang}
            categories={data.categories}
            software={data.software}
            initialCategorySlug={page.categorySlug}
            initialPlatform={page.platform}
            favourites={favourites}
            onToggleFavourite={handleToggleFavourite}
            onDownloadClick={handleDownloadClick}
            onNavigate={navigate}
          />
        )}

        {page.view === 'detail' &&
          (activeDetailItem ? (
            <DetailPage
              lang={lang}
              item={activeDetailItem}
              categories={data.categories}
              allSoftware={data.software}
              isFavourite={favourites.includes(activeDetailItem.id)}
              onToggleFavourite={handleToggleFavourite}
              onDownloadClick={handleDownloadClick}
              onNavigate={navigate}
            />
          ) : (
            <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
              <h1 className="font-display text-2xl font-bold">{TRANSLATIONS[lang].detail.notFound}</h1>
              <button
                type="button"
                onClick={() => navigate({ view: 'home' })}
                className="rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-semibold px-5 py-2.5 text-sm"
              >
                {TRANSLATIONS[lang].detail.returnHome}
              </button>
            </div>
          ))}

        {(page.view === 'ebooks' || page.view === 'courses') && (
          <HomePage
            lang={lang}
            settings={data.settings}
            categories={data.categories}
            software={data.software}
            favourites={favourites}
            onToggleFavourite={handleToggleFavourite}
            onDownloadClick={handleDownloadClick}
            onNavigate={navigate}
          />
        )}
        {(page.view === 'blog' || page.view === 'about') && (
          <AboutPage
            lang={lang}
            aboutEntry={aboutEntry}
            settings={data.settings}
            onNavigate={navigate}
          />
        )}
        {page.view === 'advertise' && (
          <AdvertisePage lang={lang} settings={data.settings} onNavigate={navigate} />
        )}
        {page.view === 'contact' && (
          <ContactPage
            lang={lang}
            comments={data.messages}
            likedIds={Array.from(
              new Set([
                ...likedFeedbackIds,
                ...(currentUser
                  ? data.messages
                      .filter((m) => Array.isArray(m.likedBy) && m.likedBy.includes(currentUser.id))
                      .map((m) => m.id)
                  : []),
              ])
            )}
            settings={data.settings}
            currentUser={currentUser}
            onNavigate={navigate}
            onToggleLike={(messageId) => {
              const actorId = currentUser?.id || visitorActorId;
              const target = data.messages.find((m) => m.id === messageId);
              const alreadyLiked =
                likedFeedbackIds.includes(messageId) ||
                Boolean(currentUser && target?.likedBy?.includes(currentUser.id));
              const nextLiked = !alreadyLiked;

              setLikedFeedbackIds((prev) => {
                const updated = nextLiked
                  ? prev.includes(messageId)
                    ? prev
                    : [...prev, messageId]
                  : prev.filter((id) => id !== messageId);
                try {
                  localStorage.setItem('app_bazar_liked_feedbacks_v1', JSON.stringify(updated));
                } catch {
                  // Ignore storage quota errors
                }
                return updated;
              });

              updateState((prev) => ({
                ...prev,
                messages: prev.messages.map((m) => {
                  if (m.id !== messageId) return m;
                  const currentLikes = typeof m.likesCount === 'number' ? m.likesCount : 0;
                  const prevLikedBy = Array.isArray(m.likedBy) ? m.likedBy : [];
                  const nextLikedBy = nextLiked
                    ? prevLikedBy.includes(actorId)
                      ? prevLikedBy
                      : [...prevLikedBy, actorId]
                    : prevLikedBy.filter((id) => id !== actorId);
                  return {
                    ...m,
                    likesCount: Math.max(0, currentLikes + (nextLiked ? 1 : -1)),
                    likedBy: nextLikedBy,
                  };
                }),
              }));

              void apiFetch(`/api/contact/${encodeURIComponent(messageId)}/like`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ actorId, liked: nextLiked }),
              }).catch(() => {});
            }}
            onDeleteMessage={(messageId) => {
              const target = data.messages.find((m) => m.id === messageId);
              if (
                !currentUser ||
                (currentUser.role !== 'admin' && target?.authorUserId !== currentUser.id)
              ) {
                return;
              }
              updateState((prev) => ({
                ...prev,
                messages: prev.messages.filter((m) => m.id !== messageId),
                userNotifications: (prev.userNotifications || []).filter(
                  (n) => n.feedbackId !== messageId
                ),
              }));
              void apiFetch(`/api/contact/${encodeURIComponent(messageId)}`, {
                method: 'DELETE',
              }).catch(() => {});
              if (auth.currentUser && currentUser.role === 'admin') {
                void deleteMessageInFirestore(messageId).catch(() => {});
              }
              showToast(lang === 'bn' ? 'ফিডব্যাক মুছে ফেলা হয়েছে।' : 'Feedback deleted.');
            }}
            onSubmitMessage={(msg) => {
              const newMessage: ContactMessage = {
                id: generateId('msg'),
                ...msg,
                status: msg.authorRole === 'admin' ? 'read' : 'unread',
                likesCount: 0,
                likedBy: [],
                replies: [],
                createdAt: new Date().toISOString(),
              };
              updateState((prev) => ({
                ...prev,
                messages: [newMessage, ...prev.messages],
              }));
              void submitContactMessageToFirestore(newMessage);
              void apiFetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newMessage),
              }).catch(() => {});
              showToast(
                lang === 'bn'
                  ? 'আপনার ফিডব্যাক পোস্ট হয়েছে।'
                  : 'Feedback posted successfully.'
              );
            }}
            onSubmitReply={(parentMessageId, reply) => {
              const targetMsg = data.messages.find((m) => m.id === parentMessageId);
              const newReply: FeedbackReply = {
                id: generateId('rep'),
                parentMessageId,
                authorName: reply.authorName,
                authorUserId: reply.authorUserId,
                authorRole: reply.authorRole,
                mentionName: reply.mentionName,
                message: reply.message,
                createdAt: new Date().toISOString(),
              };

              const shouldNotify =
                reply.authorRole === 'admin' ||
                (targetMsg && targetMsg.authorUserId && targetMsg.authorUserId !== reply.authorUserId);

              const newNotif: UserNotification | null = shouldNotify
                ? {
                    id: generateId('unotif'),
                    feedbackId: parentMessageId,
                    targetUserId: targetMsg?.authorUserId,
                    targetUserName: reply.mentionName || targetMsg?.name,
                    fromName: reply.authorRole === 'admin' ? 'App Bazar Admin' : reply.authorName,
                    fromRole: reply.authorRole === 'admin' ? 'admin' : 'user',
                    replyText: reply.message,
                    messagePreview: (targetMsg?.message || '').slice(0, 80),
                    createdAt: newReply.createdAt,
                    read: false,
                  }
                : null;

              updateState((prev) => ({
                ...prev,
                messages: prev.messages.map((m) =>
                  m.id === parentMessageId
                    ? {
                        ...m,
                        status: reply.authorRole === 'admin' ? 'replied' : m.status,
                        replies: [...(m.replies || []), newReply],
                      }
                    : m
                ),
                userNotifications: newNotif
                  ? [newNotif, ...(prev.userNotifications || [])]
                  : prev.userNotifications || [],
              }));

              void apiFetch(`/api/contact/${encodeURIComponent(parentMessageId)}/reply`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newReply),
              }).catch(() => {});

              if (reply.authorRole === 'admin' && auth.currentUser) {
                void updateMessageStatusInFirestore(parentMessageId, 'replied').catch(() => {});
              }

              showToast(lang === 'bn' ? 'রিপ্লাই পোস্ট হয়েছে।' : 'Reply posted.');
            }}
          />
        )}

        {page.view === 'setup-guide' && <SetupGuideView />}

        {page.view === 'auth' && (
          <AuthPage
            lang={lang}
            users={data.users}
            onSignIn={handleSignIn}
            onCreateUser={(user) =>
              updateState((prev) => ({
                ...prev,
                users: prev.users.some((u) => u.id === user.id)
                  ? prev.users.map((u) => (u.id === user.id ? user : u))
                  : [...prev.users, user],
              }))
            }
            onNavigate={navigate}
          />
        )}

        {page.view === 'admin' &&
          (currentUser?.role === 'admin' ? (
            <AdminDashboard
              lang={lang}
              state={data}
              currentUser={currentUser}
              section={page.section || 'overview'}
              onChangeSection={(section) => setPage({ view: 'admin', section })}
              onUpdateState={updateState}
              onLogout={handleLogout}
              onBackToSite={() => navigate({ view: 'home' })}
            />
          ) : (
            <AuthPage
              lang={lang}
              users={data.users}
              onSignIn={handleSignIn}
              onCreateUser={(user) =>
                updateState((prev) => ({
                  ...prev,
                  users: prev.users.some((u) => u.id === user.id)
                    ? prev.users.map((u) => (u.id === user.id ? user : u))
                    : [...prev.users, user],
                }))
              }
              onNavigate={navigate}
            />
          ))}

        {page.view === 'customer' &&
          (currentUser ? (
            <CustomerDashboard
              lang={lang}
              user={currentUser}
              section={page.section || 'profile'}
              onChangeSection={(section) => setPage({ view: 'customer', section })}
              software={data.software}
              downloads={data.downloads}
              requests={data.requests}
              onUpdateProfile={(name) => {
                updateState((prev) => ({
                  ...prev,
                  users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, name } : u)),
                }));
                void apiFetch('/api/users/sync', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    id: currentUser.id,
                    name,
                    email: currentUser.email,
                    loginId: currentUser.loginId,
                    role: currentUser.role,
                    favourites: currentUser.favourites,
                  }),
                }).catch(() => {});
                if (auth.currentUser && auth.currentUser.uid === currentUser.id) {
                  void updateUserProfileNameInFirestore(currentUser.id, name);
                }
                showToast('Profile updated.');
              }}
              onToggleFavourite={handleToggleFavourite}
              onDownloadClick={handleDownloadClick}
              onClearHistory={() => {
                const myDlIds = data.downloads
                  .filter((d) => d.userId === currentUser.id)
                  .map((d) => d.id);
                updateState((prev) => ({
                  ...prev,
                  downloads: prev.downloads.filter((d) => d.userId !== currentUser.id),
                }));
                if (auth.currentUser && auth.currentUser.uid === currentUser.id && myDlIds.length > 0) {
                  void clearUserDownloadsInFirestore(currentUser.id, myDlIds);
                }
                showToast('Download history cleared.');
              }}
              onSubmitRequest={(req: {
                softwareName: string;
                platform: Platform;
                officialUrl: string;
                reason: string;
              }) => {
                const newReq = {
                  id: generateId('req'),
                  userId: currentUser.id,
                  userName: currentUser.name,
                  ...req,
                  status: 'pending' as const,
                  createdAt: new Date().toISOString(),
                };
                updateState((prev) => ({
                  ...prev,
                  requests: [newReq, ...prev.requests],
                }));
                if (auth.currentUser && auth.currentUser.uid === currentUser.id) {
                  void submitSoftwareRequestToFirestore(newReq);
                }
                void apiFetch('/api/requests', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(newReq),
                }).catch(() => {});
                showToast('Software request submitted.');
              }}
              onNavigate={navigate}
              onLogout={handleLogout}
              onDeleteSelfAccount={() => {
                const deletingId = currentUser.id;
                updateState((prev) => ({
                  ...prev,
                  users: prev.users.filter((u) => u.id !== deletingId),
                }));
                void apiFetch(`/api/users/${encodeURIComponent(deletingId)}`, {
                  method: 'DELETE',
                }).catch(() => {});
                if (auth.currentUser) {
                  void deleteCurrentFirebaseUser().catch(() => signOutFirebase());
                }
                setSessionUserId(null);
                saveSessionUserId(null);
                navigate({ view: 'home' });
                showToast(
                  lang === 'bn'
                    ? 'আপনার অ্যাকাউন্ট ডিলিট করা হয়েছে।'
                    : 'Your account has been deleted.'
                );
              }}
            />
          ) : (
            <AuthPage
              lang={lang}
              users={data.users}
              onSignIn={handleSignIn}
              onCreateUser={(user) =>
                updateState((prev) => ({ ...prev, users: [...prev.users, user] }))
              }
              onNavigate={navigate}
            />
          ))}
      </main>

      {!isAdminView && <Footer lang={lang} settings={data.settings} onNavigate={navigate} />}

      {!isAdminView && (
        <ChatbotWidget
          lang={lang}
          settings={data.settings}
          categories={data.categories}
          software={data.software}
          onNavigate={navigate}
          onMissingAppDetected={(appName, userQuery, platform) => {
            const normalized = appName.trim().toLowerCase();
            if (!normalized) return;
            const alreadyUnread = (data.notifications || []).some(
              (n) => n.status === 'unread' && n.appName.trim().toLowerCase() === normalized
            );
            if (alreadyUnread) return;

            const notif: AdminNotification = {
              id: generateId('notif'),
              appName: appName.trim(),
              userQuery: userQuery.trim(),
              platform,
              status: 'unread',
              createdAt: new Date().toISOString(),
            };
            updateState((prev) => ({
              ...prev,
              notifications: [notif, ...(prev.notifications || [])],
            }));
            void submitAdminNotificationToFirestore(notif);
            void apiFetch('/api/notifications', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(notif),
            }).catch(() => {});
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold px-4 py-2.5 shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
