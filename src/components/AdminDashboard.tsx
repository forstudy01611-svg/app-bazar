import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  CheckCircle2,
  CornerDownRight,
  Download,
  Eye,
  EyeOff,
  FolderKanban,
  ImagePlus,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquarePlus,
  Package,
  Pencil,
  Plus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import {
  fileToResizedLogoDataUrl,
  formatCount,
  formatDate,
  formatDateTime,
  generateId,
  hashPassword,
  randomSalt,
  slugify,
} from '../lib/crypto';
import {
  auth,
  deleteCategoryFromFirestore,
  deleteContentFromFirestore,
  deleteMessageInFirestore,
  deleteNotificationInFirestore,
  deleteSoftwareFromFirestore,
  incrementDownloadCountInFirestore,
  saveSettingsToFirestore,
  toggleUserBlockedInFirestore,
  updateMessageStatusInFirestore,
  updateNotificationStatusInFirestore,
  updateRequestStatusInFirestore,
  upsertCategoryToFirestore,
  upsertContentToFirestore,
  upsertSoftwareToFirestore,
} from '../lib/firebase';
import { Language, TRANSLATIONS } from '../lib/i18n';
import { AppDataState, exportStateAsJson, normalizeLoginToEmail } from '../lib/store';
import {
  AdminSection,
  Architecture,
  CategoryItem,
  ContentEntry,
  ContentType,
  FeedbackReply,
  Platform,
  SiteSettings,
  SoftwareItem,
  SubAdminActivityLog,
  UserAccount,
  UserNotification,
} from '../types';
import { SetupGuideView } from './SetupGuideView';
import { SoftwareIcon } from './SoftwareIcon';

interface AdminDashboardProps {
  lang: Language;
  state: AppDataState;
  currentUser: UserAccount;
  section: AdminSection;
  onChangeSection: (section: AdminSection) => void;
  onUpdateState: (updater: (prev: AppDataState) => AppDataState) => void;
  onLogout: () => void;
  onBackToSite: () => void;
}

const ALL_PLATFORMS: Platform[] = ['Windows', 'Android', 'Mac', 'Linux'];
const ARCHITECTURES: Architecture[] = ['32/64-bit', '64-bit', '32-bit', 'Universal', 'ARM64', 'Cross-Platform'];

type TimeframeKey = '1h' | '24h' | '15d' | '30d' | '6m' | '1y';

const TIMEFRAME_WINDOWS: Array<{ key: TimeframeKey; labelEn: string; labelBn: string; ms: number }> = [
  { key: '1h', labelEn: 'Last 1h', labelBn: '১ ঘণ্টা', ms: 60 * 60 * 1000 },
  { key: '24h', labelEn: 'Last 24h', labelBn: '২৪ ঘণ্টা', ms: 24 * 60 * 60 * 1000 },
  { key: '15d', labelEn: '15 Days', labelBn: '১৫ দিন', ms: 15 * 24 * 60 * 60 * 1000 },
  { key: '30d', labelEn: '1 Month', labelBn: '১ মাস', ms: 30 * 24 * 60 * 60 * 1000 },
  { key: '6m', labelEn: '6 Months', labelBn: '৬ মাস', ms: 180 * 24 * 60 * 60 * 1000 },
  { key: '1y', labelEn: '1 Year', labelBn: '১ বছর', ms: 365 * 24 * 60 * 60 * 1000 },
];

export function AdminDashboard({
  lang,
  state,
  currentUser,
  section,
  onChangeSection,
  onUpdateState,
  onLogout,
  onBackToSite,
}: AdminDashboardProps) {
  const t = TRANSLATIONS[lang].admin;
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isPrimaryAdmin = Boolean(currentUser.isPrimaryAdmin || currentUser.id === 'usr-admin-default');

  // Overview timeframe + Erase Analytics modal
  const [timeframe, setTimeframe] = useState<TimeframeKey>('30d');
  const [eraseModalOpen, setEraseModalOpen] = useState(false);
  const [eraseDoneMsg, setEraseDoneMsg] = useState('');

  // Search states
  const [swSearch, setSwSearch] = useState('');
  const [catSearch, setCatSearch] = useState('');
  const [contentSearch, setContentSearch] = useState('');
  const [contentFilter, setContentFilter] = useState<'all' | ContentType>('all');

  // Software editor state
  const [editingSw, setEditingSw] = useState<SoftwareItem | null>(null);
  const [swFormOpen, setSwFormOpen] = useState(false);

  // Bulk software logo manager state
  const [logoModalOpen, setLogoModalOpen] = useState(false);
  const [logoDrafts, setLogoDrafts] = useState<Record<string, string>>({});
  const [logoSearch, setLogoSearch] = useState('');
  const [logoMissingOnly, setLogoMissingOnly] = useState(false);
  const [logoSavedMsg, setLogoSavedMsg] = useState(false);

  // Category editor state
  const [editingCat, setEditingCat] = useState<CategoryItem | null>(null);
  const [catFormOpen, setCatFormOpen] = useState(false);

  // Content editor state
  const [editingContent, setEditingContent] = useState<ContentEntry | null>(null);
  const [contentFormOpen, setContentFormOpen] = useState(false);

  // Sub-admin creator & management state
  const [subAdminFormOpen, setSubAdminFormOpen] = useState(false);
  const [subName, setSubName] = useState('');
  const [subLoginId, setSubLoginId] = useState('');
  const [subPwd, setSubPwd] = useState('');
  const [subShowPwd, setSubShowPwd] = useState(false);
  const [subErr, setSubErr] = useState('');

  const [editingSubAdminTarget, setEditingSubAdminTarget] = useState<UserAccount | null>(null);
  const [subModalLoginId, setSubModalLoginId] = useState('');
  const [subModalPwd, setSubModalPwd] = useState('');
  const [subModalConfirmPwd, setSubModalConfirmPwd] = useState('');
  const [subModalShowPwd, setSubModalShowPwd] = useState(false);
  const [subModalErr, setSubModalErr] = useState('');
  const [deletingSubAdminTarget, setDeletingSubAdminTarget] = useState<UserAccount | null>(null);

  // User Alert & User Delete Confirmation modals
  const [alertTargetUser, setAlertTargetUser] = useState<UserAccount | null>(null);
  const [alertMessageText, setAlertMessageText] = useState('');
  const [alertFeedbackMsg, setAlertFeedbackMsg] = useState('');
  const [deletingUserTarget, setDeletingUserTarget] = useState<UserAccount | null>(null);

  // Inline feedback reply state (Admin -> Messages)
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(state.settings);
  const [isEditingSettings, setIsEditingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Admin ID + Password update form (also used by Sub-Admin for own password)
  const [newLoginId, setNewLoginId] = useState(currentUser.loginId);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showPwdFields, setShowPwdFields] = useState(false);
  const [pwdStatus, setPwdStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  // Sub-Admin ID + Password update form (Primary Admin only)
  const subAdmins = useMemo(
    () =>
      state.users.filter(
        (u) => u.role === 'admin' && !u.isPrimaryAdmin && u.id !== 'usr-admin-default'
      ),
    [state.users]
  );
  const [selectedSubAdminId, setSelectedSubAdminId] = useState('');
  const [subEditLoginId, setSubEditLoginId] = useState('');
  const [subEditPwd, setSubEditPwd] = useState('');
  const [subEditConfirmPwd, setSubEditConfirmPwd] = useState('');
  const [subEditShowPwd, setSubEditShowPwd] = useState(false);
  const [subPwdStatus, setSubPwdStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const logSubAdminAction = (action: string, details: string) => {
    if (isPrimaryAdmin || currentUser.role !== 'admin') return;
    const entry: SubAdminActivityLog = {
      id: generateId('salog'),
      subAdminId: currentUser.id,
      subAdminLoginId: currentUser.loginId,
      subAdminName: currentUser.name,
      action,
      details,
      createdAt: new Date().toISOString(),
    };
    onUpdateState((prev) => ({
      ...prev,
      subAdminLogs: [entry, ...(prev.subAdminLogs || [])].slice(0, 250),
    }));
    void apiFetch('/api/subadmin-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    }).catch(() => {});
  };

  const totalClicks = useMemo(
    () => state.software.reduce((sum, s) => sum + s.downloadCount, 0),
    [state.software]
  );

  const customerCount = useMemo(
    () => state.users.filter((u) => u.role !== 'admin').length,
    [state.users]
  );

  // Real timeframe-filtered popular downloads from state.downloads timestamps
  const popularByTimeframe = useMemo(() => {
    const win = TIMEFRAME_WINDOWS.find((w) => w.key === timeframe) || TIMEFRAME_WINDOWS[3];
    const cutoff = Date.now() - win.ms;
    const counts = new Map<string, number>();

    for (const dl of state.downloads) {
      const ts = new Date(dl.downloadedAt).getTime();
      if (!Number.isNaN(ts) && ts >= cutoff) {
        counts.set(dl.softwareId, (counts.get(dl.softwareId) || 0) + 1);
      }
    }

    return Array.from(counts.entries())
      .map(([softwareId, count]) => {
        const item = state.software.find((s) => s.id === softwareId);
        return item ? { item, count } : null;
      })
      .filter((entry): entry is { item: SoftwareItem; count: number } => Boolean(entry))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [state.downloads, state.software, timeframe]);

  const recentDownloads = useMemo(() => state.downloads.slice(0, 8), [state.downloads]);

  const unreadMessages = state.messages.filter((m) => m.status === 'unread').length;
  const pendingRequests = state.requests.filter((r) => r.status === 'pending').length;
  const unreadNotifications = (state.notifications || []).filter((n) => n.status === 'unread').length;

  const menu: Array<{ id: AdminSection; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: t.overview, icon: <LayoutDashboard className="h-4 w-4" /> },
    ...(isPrimaryAdmin
      ? [
          {
            id: 'subadmins' as AdminSection,
            label: t.subadmins,
            icon: <UserCheck className="h-4 w-4" />,
            badge: subAdmins.length,
          },
        ]
      : []),
    { id: 'notifications', label: t.notifications, icon: <Bell className="h-4 w-4" />, badge: unreadNotifications },
    { id: 'software', label: t.software, icon: <Package className="h-4 w-4" /> },
    { id: 'categories', label: t.categories, icon: <FolderKanban className="h-4 w-4" /> },
    { id: 'content', label: t.content, icon: <BookOpen className="h-4 w-4" /> },
    { id: 'users', label: t.users, icon: <Users className="h-4 w-4" /> },
    { id: 'messages', label: t.messages, icon: <Inbox className="h-4 w-4" />, badge: unreadMessages },
    { id: 'requests', label: t.requests, icon: <MessageSquarePlus className="h-4 w-4" />, badge: pendingRequests },
    { id: 'settings', label: t.settings, icon: <Settings className="h-4 w-4" /> },
    { id: 'password', label: t.password, icon: <KeyRound className="h-4 w-4" /> },
  ];

  const selectSection = (id: AdminSection) => {
    onChangeSection(id);
    setSidebarOpen(false);
    if (id === 'settings') {
      setSettingsDraft(state.settings);
      setIsEditingSettings(false);
    }
  };

  // --- Software CRUD ---
  const openNewSoftware = (prefillName?: string, prefillPlatform?: Platform) => {
    setEditingSw({
      id: generateId('sw'),
      name: prefillName || '',
      categoryId: state.categories[0]?.id || 'cat-browsers',
      version: 'Latest',
      architecture: '64-bit',
      size: 'Varies by OS',
      platforms: prefillPlatform ? [prefillPlatform] : ['Windows'],
      isNew: true,
      shortDescription: '',
      description: '',
      systemRequirements: '',
      officialUrl: '',
      directDownloadUrl: '',
      platformDownloadUrls: {},
      iconUrl: '',
      developer: '',
      license: 'Open Source',
      tags: [],
      downloadCount: 0,
      createdAt: new Date().toISOString(),
    });
    setSwFormOpen(true);
  };

  const handleSaveSoftware = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSw || !editingSw.name.trim()) return;
    const cleanedPlatformUrls: Partial<Record<Platform, string>> = {};
    for (const plat of editingSw.platforms) {
      const val = editingSw.platformDownloadUrls?.[plat]?.trim();
      if (val) cleanedPlatformUrls[plat] = val;
    }
    const firstPlatformUrl = Object.values(cleanedPlatformUrls)[0] || '';
    const finalizedSw: SoftwareItem = {
      ...editingSw,
      platformDownloadUrls:
        Object.keys(cleanedPlatformUrls).length > 0 ? cleanedPlatformUrls : undefined,
      directDownloadUrl: firstPlatformUrl || editingSw.directDownloadUrl?.trim() || undefined,
    };
    const isExisting = state.software.some((s) => s.id === finalizedSw.id);
    onUpdateState((prev) => {
      const exists = prev.software.some((s) => s.id === finalizedSw.id);
      return {
        ...prev,
        software: exists
          ? prev.software.map((s) => (s.id === finalizedSw.id ? finalizedSw : s))
          : [finalizedSw, ...prev.software],
      };
    });
    logSubAdminAction(
      isExisting ? 'Edited Software' : 'Added Software',
      `${finalizedSw.name} (${finalizedSw.platforms.join(', ')})`
    );
    void apiFetch('/api/software', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(finalizedSw),
    }).catch(() => {});
    if (auth.currentUser) {
      void upsertSoftwareToFirestore(finalizedSw);
    }
    setSwFormOpen(false);
    setEditingSw(null);
  };

  // --- Bulk Software Logo Manager ---
  const openLogoManager = () => {
    const initialDrafts: Record<string, string> = {};
    state.software.forEach((s) => {
      initialDrafts[s.id] = s.iconUrl || '';
    });
    setLogoDrafts(initialDrafts);
    setLogoSearch('');
    setLogoMissingOnly(false);
    setLogoSavedMsg(false);
    setLogoModalOpen(true);
  };

  const handleAutoFillOfficialIcons = () => {
    setLogoDrafts((prev) => {
      const next = { ...prev };
      state.software.forEach((s) => {
        const candidateUrl =
          s.officialUrl ||
          s.directDownloadUrl ||
          (s.platformDownloadUrls ? Object.values(s.platformDownloadUrls).find(Boolean) : '');
        if (!next[s.id]?.trim() && candidateUrl) {
          try {
            const host = new URL(candidateUrl).hostname;
            if (host) {
              next[s.id] = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
            }
          } catch {
            // ignore invalid URL
          }
        }
      });
      return next;
    });
  };

  const handleBulkLogoFileUpload = async (softwareId: string, file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await fileToResizedLogoDataUrl(file, 128);
      setLogoDrafts((prev) => ({ ...prev, [softwareId]: dataUrl }));
    } catch {
      // ignore invalid image
    }
  };

  const handleSaveAllLogos = (e: React.FormEvent) => {
    e.preventDefault();
    const changedItems: SoftwareItem[] = [];
    onUpdateState((prev) => ({
      ...prev,
      software: prev.software.map((s) => {
        const nextUrl = (logoDrafts[s.id] ?? s.iconUrl).trim();
        const updated = { ...s, iconUrl: nextUrl };
        if (nextUrl !== s.iconUrl) changedItems.push(updated);
        return updated;
      }),
    }));
    if (changedItems.length > 0) {
      void Promise.all(
        changedItems.map((item) =>
          apiFetch('/api/software', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item),
          }).catch(() => {})
        )
      );
      if (auth.currentUser) {
        void Promise.all(changedItems.map((item) => upsertSoftwareToFirestore(item)));
      }
    }
    setLogoSavedMsg(true);
    setTimeout(() => {
      setLogoSavedMsg(false);
      setLogoModalOpen(false);
    }, 800);
  };

  // --- Category CRUD ---
  const openNewCategory = () => {
    setEditingCat({
      id: generateId('cat'),
      slug: '',
      name: '',
      description: '',
      iconKey: 'globe',
      order: state.categories.length + 1,
    });
    setCatFormOpen(true);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCat || !editingCat.name.trim()) return;
    const finalized: CategoryItem = {
      ...editingCat,
      slug: editingCat.slug.trim() ? slugify(editingCat.slug) : slugify(editingCat.name),
    };
    const isExisting = state.categories.some((c) => c.id === finalized.id);
    onUpdateState((prev) => {
      const exists = prev.categories.some((c) => c.id === finalized.id);
      return {
        ...prev,
        categories: exists
          ? prev.categories.map((c) => (c.id === finalized.id ? finalized : c))
          : [...prev.categories, finalized],
      };
    });
    logSubAdminAction(
      isExisting ? 'Edited Category' : 'Added Category',
      finalized.name
    );
    void apiFetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(finalized),
    }).catch(() => {});
    if (auth.currentUser) {
      void upsertCategoryToFirestore(finalized);
    }
    setCatFormOpen(false);
    setEditingCat(null);
  };

  // --- Content CRUD (About Page) ---
  const openNewContent = () => {
    setEditingContent({
      id: generateId('cnt'),
      type: 'about',
      title: '',
      summary: '',
      body: '',
      author: currentUser.name,
      publishedAt: new Date().toISOString(),
      externalUrl: '',
      coverUrl: '',
      metaLabel: 'Page',
    });
    setContentFormOpen(true);
  };

  const handleSaveContent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingContent || !editingContent.title.trim()) return;
    onUpdateState((prev) => {
      const exists = prev.content.some((c) => c.id === editingContent.id);
      return {
        ...prev,
        content: exists
          ? prev.content.map((c) => (c.id === editingContent.id ? editingContent : c))
          : [editingContent, ...prev.content],
      };
    });
    logSubAdminAction('Updated Page Content', editingContent.title);
    void apiFetch('/api/content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingContent),
    }).catch(() => {});
    if (auth.currentUser) {
      void upsertContentToFirestore(editingContent);
    }
    setContentFormOpen(false);
    setEditingContent(null);
  };

  // --- Settings save ---
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditingSettings) return;
    onUpdateState((prev) => ({ ...prev, settings: settingsDraft }));
    logSubAdminAction('Updated Settings', settingsDraft.brandName);
    void apiFetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settingsDraft),
    }).catch(() => {});
    if (auth.currentUser) {
      void saveSettingsToFirestore(settingsDraft);
    }
    setIsEditingSettings(false);
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2200);
  };

  // --- Admin Login ID & Password update ---
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdStatus(null);
    const trimmedLogin = newLoginId.trim();
    if (!trimmedLogin || trimmedLogin.length < 3) {
      setPwdStatus({
        type: 'err',
        msg: lang === 'bn' ? 'কমপক্ষে ৩ অক্ষরের একটি সঠিক Login ID দিন।' : 'Admin Login ID must be at least 3 characters.',
      });
      return;
    }

    const oldCheck = await hashPassword(currentPwd, currentUser.passwordSalt);
    if (oldCheck !== currentUser.passwordHash) {
      setPwdStatus({
        type: 'err',
        msg: lang === 'bn' ? 'বর্তমান পাসওয়ার্ড সঠিক নয়।' : 'Current password is incorrect.',
      });
      return;
    }

    if (!newPwd.trim()) {
      setPwdStatus({
        type: 'err',
        msg: lang === 'bn' ? 'নতুন পাসওয়ার্ড দিন।' : 'Please enter a new password.',
      });
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdStatus({
        type: 'err',
        msg: lang === 'bn' ? 'নতুন পাসওয়ার্ড দুটির মিল নেই।' : 'New passwords do not match.',
      });
      return;
    }

    const nextEmail = normalizeLoginToEmail(trimmedLogin);
    const newSalt = randomSalt();
    const newHash = await hashPassword(newPwd, newSalt);
    onUpdateState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              loginId: trimmedLogin,
              email: nextEmail,
              passwordHash: newHash,
              passwordSalt: newSalt,
              mustChangePassword: false,
            }
          : u
      ),
    }));
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    setPwdStatus({
      type: 'ok',
      msg:
        lang === 'bn'
          ? `অ্যাডমিন আইডি (${trimmedLogin}) এবং পাসওয়ার্ড সফলভাবে আপডেট হয়েছে।`
          : `Admin ID (${trimmedLogin}) and password updated successfully.`,
    });
  };

  // --- Sub-Admin Login ID & Password Update (Primary Admin ONLY) ---
  const handleUpdateSubAdminCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubPwdStatus(null);
    if (!isPrimaryAdmin) {
      setSubPwdStatus({
        type: 'err',
        msg:
          lang === 'bn'
            ? 'শুধুমাত্র মেইন অ্যাডমিন সাব-অ্যাডমিনের আইডি ও পাসওয়ার্ড পরিবর্তন করতে পারবেন।'
            : 'Only the Primary Admin can change Sub-Admin credentials.',
      });
      return;
    }

    const activeTargetId = selectedSubAdminId || subAdmins[0]?.id || '';
    const targetSub = subAdmins.find((u) => u.id === activeTargetId);
    if (!targetSub) {
      setSubPwdStatus({
        type: 'err',
        msg: lang === 'bn' ? 'কোনো সাব-অ্যাডমিন সিলেক্ট করা হয়নি।' : 'Please select a Sub-Admin.',
      });
      return;
    }

    const trimmedId = (subEditLoginId || targetSub.loginId).trim();
    if (!trimmedId || trimmedId.length < 3) {
      setSubPwdStatus({
        type: 'err',
        msg:
          lang === 'bn'
            ? 'সাব-অ্যাডমিনের Login ID কমপক্ষে ৩ অক্ষরের হতে হবে।'
            : 'Sub-Admin Login ID must be at least 3 characters.',
      });
      return;
    }

    const nextEmail = normalizeLoginToEmail(trimmedId);
    const duplicate = state.users.some(
      (u) =>
        u.id !== targetSub.id &&
        (u.email.toLowerCase() === nextEmail.toLowerCase() ||
          u.loginId.toLowerCase() === trimmedId.toLowerCase())
    );
    if (duplicate) {
      setSubPwdStatus({
        type: 'err',
        msg: lang === 'bn' ? 'এই আইডি অন্য একাউন্টে ব্যবহৃত হচ্ছে।' : 'That Login ID is already used by another user.',
      });
      return;
    }

    if (!subEditPwd.trim()) {
      setSubPwdStatus({
        type: 'err',
        msg: lang === 'bn' ? 'নতুন পাসওয়ার্ড দিন।' : 'Please enter a new password.',
      });
      return;
    }
    if (subEditPwd !== subEditConfirmPwd) {
      setSubPwdStatus({
        type: 'err',
        msg: lang === 'bn' ? 'নতুন পাসওয়ার্ড দুটির মিল নেই।' : 'Passwords do not match.',
      });
      return;
    }

    const salt = randomSalt();
    const hash = await hashPassword(subEditPwd, salt);
    onUpdateState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === targetSub.id
          ? {
              ...u,
              loginId: trimmedId,
              email: nextEmail,
              passwordHash: hash,
              passwordSalt: salt,
              mustChangePassword: false,
            }
          : u
      ),
    }));

    setSubEditPwd('');
    setSubEditConfirmPwd('');
    setSubPwdStatus({
      type: 'ok',
      msg:
        lang === 'bn'
          ? `${targetSub.name}-এর আইডি (${trimmedId}) ও পাসওয়ার্ড আপডেট হয়েছে।`
          : `Sub-Admin ${targetSub.name} ID (${trimmedId}) and password updated.`,
    });
  };

  // --- Sub-Admin Own Password Change ONLY (cannot change own Login ID or other admins) ---
  const handleChangeSubAdminOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdStatus(null);
    const oldCheck = await hashPassword(currentPwd, currentUser.passwordSalt);
    if (oldCheck !== currentUser.passwordHash) {
      setPwdStatus({
        type: 'err',
        msg: lang === 'bn' ? 'বর্তমান পাসওয়ার্ড সঠিক নয়।' : 'Current password is incorrect.',
      });
      return;
    }

    if (!newPwd.trim()) {
      setPwdStatus({
        type: 'err',
        msg: lang === 'bn' ? 'নতুন পাসওয়ার্ড দিন।' : 'Please enter a new password.',
      });
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdStatus({
        type: 'err',
        msg: lang === 'bn' ? 'নতুন পাসওয়ার্ড দুটির মিল নেই।' : 'New passwords do not match.',
      });
      return;
    }

    const newSalt = randomSalt();
    const newHash = await hashPassword(newPwd, newSalt);
    onUpdateState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              passwordHash: newHash,
              passwordSalt: newSalt,
              mustChangePassword: false,
            }
          : u
      ),
    }));
    logSubAdminAction('Changed Own Password', `Updated password for @${currentUser.loginId}`);
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    setPwdStatus({
      type: 'ok',
      msg: lang === 'bn' ? 'আপনার পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।' : 'Your password has been updated.',
    });
  };

  // --- Edit Sub-Admin Modal Save (Primary Admin ONLY: ID & optional Password) ---
  const openEditSubAdminModal = (target: UserAccount) => {
    setEditingSubAdminTarget(target);
    setSubModalLoginId(target.loginId);
    setSubModalPwd('');
    setSubModalConfirmPwd('');
    setSubModalShowPwd(false);
    setSubModalErr('');
  };

  const handleSaveEditedSubAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubModalErr('');
    if (!isPrimaryAdmin || !editingSubAdminTarget) return;

    const trimmedId = subModalLoginId.trim();
    if (!trimmedId || trimmedId.length < 3) {
      setSubModalErr(
        lang === 'bn'
          ? 'Login ID কমপক্ষে ৩ অক্ষরের হতে হবে।'
          : 'Login ID must be at least 3 characters.'
      );
      return;
    }

    const nextEmail = normalizeLoginToEmail(trimmedId);
    const duplicate = state.users.some(
      (u) =>
        u.id !== editingSubAdminTarget.id &&
        (u.email.toLowerCase() === nextEmail.toLowerCase() ||
          u.loginId.toLowerCase() === trimmedId.toLowerCase())
    );
    if (duplicate) {
      setSubModalErr(
        lang === 'bn'
          ? 'এই Login ID অন্য অ্যাকাউন্টে ব্যবহৃত হচ্ছে।'
          : 'This Login ID is already in use.'
      );
      return;
    }

    let updatedHash = editingSubAdminTarget.passwordHash;
    let updatedSalt = editingSubAdminTarget.passwordSalt;
    if (subModalPwd.length > 0 || subModalConfirmPwd.length > 0) {
      if (!subModalPwd.trim()) {
        setSubModalErr(lang === 'bn' ? 'নতুন পাসওয়ার্ড দিন।' : 'Please enter a new password.');
        return;
      }
      if (subModalPwd !== subModalConfirmPwd) {
        setSubModalErr(lang === 'bn' ? 'পাসওয়ার্ড দুটির মিল নেই।' : 'Passwords do not match.');
        return;
      }
      updatedSalt = randomSalt();
      updatedHash = await hashPassword(subModalPwd, updatedSalt);
    }

    onUpdateState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === editingSubAdminTarget.id
          ? {
              ...u,
              loginId: trimmedId,
              email: nextEmail,
              passwordHash: updatedHash,
              passwordSalt: updatedSalt,
            }
          : u
      ),
    }));
    setEditingSubAdminTarget(null);
  };

  const handleConfirmDeleteSubAdmin = () => {
    if (!isPrimaryAdmin || !deletingSubAdminTarget) return;
    const victimId = deletingSubAdminTarget.id;
    onUpdateState((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== victimId),
    }));
    setDeletingSubAdminTarget(null);
  };

  // --- Send Direct Alert Message to a User (Admin & Sub-Admin) ---
  const handleSendUserAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertTargetUser) return;
    const text = alertMessageText.trim();
    if (!text) return;

    const senderLabel = isPrimaryAdmin ? 'App Bazar Admin' : `Sub-Admin (${currentUser.loginId})`;
    const notif: UserNotification = {
      id: generateId('ualert'),
      feedbackId: 'direct-alert',
      kind: 'admin-alert',
      targetUserId: alertTargetUser.id,
      targetUserName: alertTargetUser.name,
      fromName: senderLabel,
      fromRole: 'admin',
      replyText: text,
      messagePreview: 'Direct Admin Alert',
      read: false,
      createdAt: new Date().toISOString(),
    };

    onUpdateState((prev) => ({
      ...prev,
      userNotifications: [notif, ...(prev.userNotifications || [])],
    }));

    void apiFetch('/api/user-alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(notif),
    }).catch(() => {});

    logSubAdminAction(
      'Sent User Alert',
      `To ${alertTargetUser.name} (@${alertTargetUser.loginId}): "${text.slice(0, 80)}"`
    );

    const recipientName = alertTargetUser.name;
    setAlertTargetUser(null);
    setAlertMessageText('');
    setAlertFeedbackMsg(
      lang === 'bn'
        ? `${recipientName}-কে অ্যালার্ট মেসেজ পাঠানো হয়েছে।`
        : `Alert message sent to ${recipientName}.`
    );
    setTimeout(() => setAlertFeedbackMsg(''), 3500);
  };

  const handleConfirmDeleteUser = () => {
    if (!deletingUserTarget) return;
    const target = deletingUserTarget;
    if (target.isPrimaryAdmin || target.id === 'usr-admin-default') return;
    if (!isPrimaryAdmin && target.role === 'admin') return;

    onUpdateState((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== target.id),
    }));
    void apiFetch(`/api/users/${encodeURIComponent(target.id)}`, { method: 'DELETE' }).catch(() => {});
    logSubAdminAction('Deleted User', `${target.name} (@${target.loginId})`);
    setDeletingUserTarget(null);
  };

  // --- Erase Analytics Data Only (Preserves All Admin & Sub-Admin Accounts/Passwords) ---
  const handleEraseAnalyticsOnly = () => {
    onUpdateState((prev) => ({
      ...prev,
      software: prev.software.map((s) => ({ ...s, downloadCount: 0 })),
      downloads: [],
      messages: [],
      requests: [],
      notifications: [],
      userNotifications: [],
    }));

    void apiFetch('/api/admin/reset-analytics', { method: 'POST' }).catch(() => {});
    if (auth.currentUser) {
      void Promise.all(state.software.map((s) => incrementDownloadCountInFirestore(s.id, 0)));
    }

    setEraseModalOpen(false);
    setEraseDoneMsg(
      lang === 'bn'
        ? 'সব অ্যানালিটিক্স ডাটা ০-তে রিসেট করা হয়েছে (অ্যাডমিন ও সাব-অ্যাডমিনের আইডি/পাসওয়ার্ড অক্ষত আছে)।'
        : 'All analytics data erased to 0 (Admin & Sub-Admin IDs and passwords were kept intact).'
    );
    setTimeout(() => setEraseDoneMsg(''), 4500);
  };

  // --- Add Sub-Admin ---
  const handleCreateSubAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubErr('');
    if (!isPrimaryAdmin) return;
    const cleanName = subName.trim() || subLoginId.trim();
    const cleanId = subLoginId.trim();
    if (!cleanId || cleanId.length < 3) {
      setSubErr(lang === 'bn' ? 'কমপক্ষে ৩ অক্ষরের একটি সঠিক Login ID লিখুন।' : 'Please enter a valid Login ID (min 3 chars).');
      return;
    }
    if (!subPwd.trim()) {
      setSubErr(lang === 'bn' ? 'সাব-অ্যাডমিনের পাসওয়ার্ড দিন।' : 'Please enter a password.');
      return;
    }
    const normalizedEmail = normalizeLoginToEmail(cleanId);
    const exists = state.users.some(
      (u) =>
        u.email.toLowerCase() === normalizedEmail.toLowerCase() ||
        u.loginId.toLowerCase() === cleanId.toLowerCase()
    );
    if (exists) {
      setSubErr(lang === 'bn' ? 'এই আইডি বা ইমেইল ইতিমধ্যেই ব্যবহৃত হচ্ছে।' : 'This Login ID or email already exists.');
      return;
    }

    const salt = randomSalt();
    const hash = await hashPassword(subPwd, salt);
    const newSubAdmin: UserAccount = {
      id: generateId('usr'),
      loginId: cleanId,
      email: normalizedEmail,
      name: cleanName,
      role: 'admin',
      isPrimaryAdmin: false,
      blocked: false,
      mustChangePassword: false,
      passwordHash: hash,
      passwordSalt: salt,
      favourites: [],
      createdAt: new Date().toISOString(),
      authProvider: 'password',
    };

    onUpdateState((prev) => ({ ...prev, users: [...prev.users, newSubAdmin] }));
    setSubName('');
    setSubLoginId('');
    setSubPwd('');
    setSubShowPwd(false);
    setSubAdminFormOpen(false);
  };

  // --- Admin Inline Reply to Feedback ---
  const handleAdminFeedbackReply = (msgId: string, mentionName: string, targetUserId?: string) => {
    const text = (replyDrafts[msgId] || '').trim();
    if (!text) return;
    const parentMsg = state.messages.find((m) => m.id === msgId);

    const newReply: FeedbackReply = {
      id: generateId('rep'),
      parentMessageId: msgId,
      authorName: 'App Bazar Admin',
      authorUserId: currentUser.id,
      authorRole: 'admin',
      mentionName,
      message: text,
      createdAt: new Date().toISOString(),
    };

    const userNotif: UserNotification = {
      id: generateId('unotif'),
      feedbackId: msgId,
      targetUserId,
      targetUserName: mentionName,
      fromName: 'App Bazar Admin',
      fromRole: 'admin',
      replyText: text,
      messagePreview: (parentMsg?.message || '').slice(0, 80),
      createdAt: newReply.createdAt,
      read: false,
    };

    onUpdateState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === msgId ? { ...m, status: 'replied', replies: [...(m.replies || []), newReply] } : m
      ),
      userNotifications: [userNotif, ...(prev.userNotifications || [])],
    }));
    logSubAdminAction('Replied to Feedback', `Replied to ${mentionName}: "${text.slice(0, 60)}"`);

    setReplyDrafts((prev) => ({ ...prev, [msgId]: '' }));

    void apiFetch(`/api/contact/${encodeURIComponent(msgId)}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newReply),
    }).catch(() => {});

    if (auth.currentUser) {
      void updateMessageStatusInFirestore(msgId, 'replied').catch(() => {});
    }
  };

  const filteredSoftware = state.software.filter((s) =>
    `${s.name} ${s.developer} ${s.platforms.join(' ')}`.toLowerCase().includes(swSearch.toLowerCase())
  );

  const filteredCategories = state.categories.filter((c) =>
    c.name.toLowerCase().includes(catSearch.toLowerCase())
  );

  const filteredContent = state.content.filter((c) => {
    if (contentFilter !== 'all' && c.type !== contentFilter) return false;
    return `${c.title} ${c.summary}`.toLowerCase().includes(contentSearch.toLowerCase());
  });

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div>
          <p className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
            {t.console}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
            {currentUser.email}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden h-8 w-8 rounded-lg flex items-center justify-center text-slate-500"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {menu.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => selectSection(item.id)}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              section === item.id
                ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
            }`}
          >
            <span className="flex items-center gap-2.5 truncate">
              {item.icon}
              <span className="truncate">{item.label}</span>
            </span>
            {item.badge !== undefined && item.badge > 0 && (
              <span className="text-[11px] font-mono font-semibold text-sky-600 dark:text-sky-300">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
        <button
          type="button"
          onClick={onBackToSite}
          className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
        >
          {t.viewSite}
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4" />
          <span>{t.logout}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] flex bg-slate-50 dark:bg-[#05192D]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#07213B]">
        {sidebarContent}
      </aside>

      {/* Mobile slide-out sidebar */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-72 max-w-[85vw] bg-white dark:bg-[#07213B] border-r border-slate-200 dark:border-slate-800 shadow-2xl">
            {sidebarContent}
          </div>
          <button
            type="button"
            aria-label="Close sidebar overlay"
            onClick={() => setSidebarOpen(false)}
            className="flex-1 bg-black/50"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 p-4 sm:p-8 w-full">
        {/* Mobile menu trigger */}
        <div className="lg:hidden flex items-center justify-between mb-5 pb-3 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#082644] px-3 py-2 text-sm font-medium"
          >
            <Menu className="h-4 w-4" />
            <span>{t.menu}</span>
          </button>
          <span className="text-xs font-medium text-slate-500 capitalize">{section.replace('-', ' ')}</span>
        </div>

        {/* OVERVIEW */}
        {section === 'overview' && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                  {t.overview}
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t.catalogNote}: {state.software.length} {t.software} · {state.categories.length} {t.categories}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    selectSection('software');
                    openNewSoftware();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold px-3.5 py-2 text-xs transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{lang === 'bn' ? 'নতুন সফটওয়্যার পাবলিশ' : 'Quick Publish App'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportStateAsJson(state)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#082644] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-sky-500"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t.exportBackup}
                </button>
                <button
                  type="button"
                  onClick={() => setEraseModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 px-3.5 py-2 text-xs font-semibold transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.clearAnalytics}</span>
                </button>
              </div>
            </div>

            {eraseDoneMsg && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{eraseDoneMsg}</span>
              </div>
            )}

            {unreadNotifications > 0 && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Bell className="h-5 w-5 text-amber-500 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {lang === 'bn'
                        ? `${unreadNotifications}টি অ্যাপ কাস্টমার খুঁজে পায়নি — অ্যাডমিন অ্যালার্ট দেখুন`
                        : `${unreadNotifications} customer missing-app alert${unreadNotifications > 1 ? 's' : ''} need your review`}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {lang === 'bn'
                        ? 'চ্যাটবট থেকে পাওয়া নতুন অ্যাপের চাহিদা দেখে দ্রুত ক্যাটালগে যোগ করুন।'
                        : 'Visitors asked the AI assistant for apps not yet in your catalog.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => selectSection('notifications')}
                  className="rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs px-4 py-2 transition-colors"
                >
                  {lang === 'bn' ? 'অ্যালার্ট দেখুন' : 'View Alerts'}
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: t.downloadClicks, value: formatCount(totalClicks) },
                { label: t.totalUsers, value: customerCount },
                { label: t.messages, value: state.messages.length },
                { label: t.requests, value: state.requests.length },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-5"
                >
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{stat.label}</p>
                  <p className="mt-2 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Downloaded Software with 1h / 24h / 15d / 1m / 6m / 1y timeframe filter */}
              <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                    {t.popularItems}
                  </h2>
                  <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 dark:bg-[#05192D] p-1 border border-slate-200 dark:border-slate-700/80">
                    {TIMEFRAME_WINDOWS.map((win) => (
                      <button
                        key={win.key}
                        type="button"
                        onClick={() => setTimeframe(win.key)}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                          timeframe === win.key
                            ? 'bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {lang === 'bn' ? win.labelBn : win.labelEn}
                      </button>
                    ))}
                  </div>
                </div>

                {popularByTimeframe.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                    {t.popularEmpty}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 text-left">
                        <tr>
                          <th className="pb-2.5 pr-4 font-semibold">Software</th>
                          <th className="pb-2.5 pr-4 font-semibold">Platforms</th>
                          <th className="pb-2.5 font-semibold text-right">Downloads</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {popularByTimeframe.map(({ item, count }) => (
                          <tr key={item.id}>
                            <td className="py-3 pr-4">
                              <div className="flex items-center gap-3">
                                <SoftwareIcon
                                  name={item.name}
                                  iconUrl={item.iconUrl}
                                  categoryId={item.categoryId}
                                  size="sm"
                                />
                                <div>
                                  <p className="font-semibold text-slate-900 dark:text-slate-100">{item.name}</p>
                                  <p className="text-xs text-slate-500">{item.developer}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-400">
                              {item.platforms.join(', ')}
                            </td>
                            <td className="py-3 text-right font-mono tabular-nums font-semibold text-sky-600 dark:text-sky-400">
                              {count.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Recent Downloads Log with exact Date + Time */}
              <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50 mb-4">
                  {t.recentDownloads}
                </h2>
                {recentDownloads.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                    {t.recentEmpty}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {recentDownloads.map((dl) => {
                      const downloader = state.users.find((u) => u.id === dl.userId)?.name || dl.userId;
                      return (
                        <div key={dl.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {dl.softwareName}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {dl.platform} · {downloader}
                            </p>
                          </div>
                          <span className="text-xs text-slate-400 shrink-0 tabular-nums">
                            {formatDateTime(dl.downloadedAt, lang)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Simple Erase Analytics Confirmation Modal (Admin & Sub-Admin IDs untouched) */}
            {eraseModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
                <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#082644] border border-rose-500/40 shadow-2xl p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                        <AlertTriangle className="h-5 w-5" />
                      </div>
                      <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                        {t.eraseModalTitle}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEraseModalOpen(false)}
                      aria-label="Close"
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 bg-rose-500/8 border border-rose-500/20 rounded-xl p-3.5">
                    {t.eraseModalSub}
                  </p>

                  <div className="flex justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setEraseModalOpen(false)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleEraseAnalyticsOnly}
                      className="rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold px-4 py-2 text-sm transition-colors"
                    >
                      {t.confirmEraseBtn}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SOFTWARE CRUD */}
        {section === 'software' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                Manage Software ({state.software.length})
              </h1>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={openLogoManager}
                  title={t.bulkLogoTitle}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 font-semibold text-sm px-3.5 py-2 transition-colors"
                >
                  <ImagePlus className="h-4 w-4 shrink-0" />
                  <span>{t.addLogos}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openNewSoftware()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-semibold text-sm px-4 py-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Software
                </button>
              </div>
            </div>

            <div className="relative max-w-sm">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={swSearch}
                onChange={(e) => setSwSearch(e.target.value)}
                placeholder="Search software..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#082644] pl-9 pr-3 py-2 text-sm"
              />
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 text-left">
                  <tr>
                    <th className="p-3.5 font-semibold">Name</th>
                    <th className="p-3.5 font-semibold">Category</th>
                    <th className="p-3.5 font-semibold">Platforms</th>
                    <th className="p-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredSoftware.map((item) => {
                    const cat = state.categories.find((c) => c.id === item.categoryId);
                    return (
                      <tr key={item.id}>
                        <td className="p-3.5 font-medium text-slate-900 dark:text-slate-100">
                          <div className="flex items-center gap-3">
                            <SoftwareIcon
                              name={item.name}
                              iconUrl={item.iconUrl}
                              categoryId={item.categoryId}
                              size="sm"
                            />
                            <div>
                              <span>{item.name}</span>
                              {item.isNew && (
                                <span className="ml-2 text-[10px] font-semibold uppercase text-sky-500">New</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5 text-xs text-slate-500">{cat?.name || '—'}</td>
                        <td className="p-3.5 text-xs text-slate-500">{item.platforms.join(', ')}</td>
                        <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => {
                              const initialUrls: Partial<Record<Platform, string>> = {
                                ...(item.platformDownloadUrls || {}),
                              };
                              if (
                                Object.keys(initialUrls).length === 0 &&
                                item.directDownloadUrl &&
                                item.platforms.length === 1
                              ) {
                                initialUrls[item.platforms[0]] = item.directDownloadUrl;
                              }
                              setEditingSw({ ...item, platformDownloadUrls: initialUrls });
                              setSwFormOpen(true);
                            }}
                            aria-label={`Edit ${item.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-sky-500"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateState((prev) => ({
                                ...prev,
                                software: prev.software.filter((s) => s.id !== item.id),
                              }));
                              logSubAdminAction('Deleted Software', item.name);
                              void apiFetch(`/api/software/${encodeURIComponent(item.id)}`, {
                                method: 'DELETE',
                              }).catch(() => {});
                              if (auth.currentUser) {
                                void deleteSoftwareFromFirestore(item.id);
                              }
                            }}
                            aria-label={`Delete ${item.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-500/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {logoModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
                <form
                  onSubmit={handleSaveAllLogos}
                  className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
                >
                  <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                        <ImagePlus className="h-5 w-5 text-sky-500" />
                        <span>{t.bulkLogoTitle}</span>
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {t.bulkLogoSub}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLogoModalOpen(false)}
                      aria-label="Close"
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3 bg-slate-50/70 dark:bg-[#07213B]">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={logoSearch}
                        onChange={(e) => setLogoSearch(e.target.value)}
                        placeholder="Search software..."
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#05192D] pl-9 pr-3 py-1.5 text-xs"
                      />
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={logoMissingOnly}
                        onChange={(e) => setLogoMissingOnly(e.target.checked)}
                      />
                      <span>{t.missingOnly}</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleAutoFillOfficialIcons}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#05192D] hover:border-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-sky-500" />
                      <span>{t.autoFillIcons}</span>
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 space-y-3">
                    {state.software
                      .filter((s) => {
                        if (logoMissingOnly && (logoDrafts[s.id] ?? '').trim().length > 0) return false;
                        return `${s.name} ${s.developer}`.toLowerCase().includes(logoSearch.toLowerCase());
                      })
                      .map((item) => {
                        const draftUrl = logoDrafts[item.id] ?? '';
                        return (
                          <div
                            key={item.id}
                            className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#05192D]/60 p-3"
                          >
                            <div className="flex items-center gap-3 min-w-[200px]">
                              <SoftwareIcon
                                key={draftUrl || item.id}
                                name={item.name}
                                iconUrl={draftUrl}
                                categoryId={item.categoryId}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {item.name}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {item.developer}
                                </p>
                              </div>
                            </div>

                            <div className="flex-1 flex items-center gap-2">
                              <input
                                type="text"
                                placeholder="https://... or upload logo"
                                value={draftUrl}
                                onChange={(e) =>
                                  setLogoDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                                }
                                className="flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#05192D] px-3 py-2 text-xs font-mono"
                              />
                              <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#082644] hover:border-sky-500 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0">
                                <Upload className="h-3.5 w-3.5" />
                                <span>{t.uploadImg}</span>
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp,image/gif"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) handleBulkLogoFileUpload(item.id, f);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              {draftUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLogoDrafts((prev) => ({ ...prev, [item.id]: '' }))
                                  }
                                  aria-label={`Clear ${item.name} logo`}
                                  className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 hover:text-rose-500 shrink-0"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>

                  <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#082644]">
                    <div>
                      {logoSavedMsg && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" />
                          {t.logosSaved}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setLogoModalOpen(false)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold px-5 py-2 text-sm"
                      >
                        {t.saveAllLogos}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}

            {swFormOpen && editingSw && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
                <form
                  onSubmit={handleSaveSoftware}
                  className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-700 p-6 space-y-4 my-8"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold">Software Entry</h2>
                    <button type="button" onClick={() => setSwFormOpen(false)} aria-label="Close">
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Software Name"
                      value={editingSw.name}
                      onChange={(e) => setEditingSw({ ...editingSw, name: e.target.value })}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Developer"
                      value={editingSw.developer}
                      onChange={(e) => setEditingSw({ ...editingSw, developer: e.target.value })}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                    />
                    <select
                      value={editingSw.categoryId}
                      onChange={(e) => setEditingSw({ ...editingSw, categoryId: e.target.value })}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                    >
                      {state.categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    <select
                      value={editingSw.architecture}
                      onChange={(e) =>
                        setEditingSw({ ...editingSw, architecture: e.target.value as Architecture })
                      }
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                    >
                      {ARCHITECTURES.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Version (e.g. Latest)"
                      value={editingSw.version}
                      onChange={(e) => setEditingSw({ ...editingSw, version: e.target.value })}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Size (e.g. ~40 MB or Varies by OS)"
                      value={editingSw.size}
                      onChange={(e) => setEditingSw({ ...editingSw, size: e.target.value })}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {lang === 'bn' ? 'প্ল্যাটফর্ম:' : 'Platforms:'}
                    </span>
                    {ALL_PLATFORMS.map((plat) => {
                      const active = editingSw.platforms.includes(plat);
                      return (
                        <label
                          key={plat}
                          className={`inline-flex items-center gap-1.5 cursor-pointer rounded-lg border px-2.5 py-1.5 transition-colors ${
                            active
                              ? 'border-sky-500 bg-sky-500/12 text-sky-600 dark:text-sky-300 font-semibold'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() => {
                              const nextPlatforms = active
                                ? editingSw.platforms.filter((p) => p !== plat)
                                : [...editingSw.platforms, plat];
                              const nextUrls = { ...(editingSw.platformDownloadUrls || {}) };
                              if (active) {
                                delete nextUrls[plat];
                              }
                              setEditingSw({
                                ...editingSw,
                                platforms: nextPlatforms,
                                platformDownloadUrls: nextUrls,
                              });
                            }}
                          />
                          <span>{plat}</span>
                        </label>
                      );
                    })}
                    <label className="ml-auto inline-flex items-center gap-1.5 cursor-pointer font-semibold text-sky-500">
                      <input
                        type="checkbox"
                        checked={editingSw.isNew}
                        onChange={(e) => setEditingSw({ ...editingSw, isNew: e.target.checked })}
                      />
                      <span>{lang === 'bn' ? 'নতুন হিসেবে চিহ্নিত করুন' : 'Mark as New'}</span>
                    </label>
                  </div>

                  {/* Separate Download Link Box for each ticked platform */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#05192D]/60 p-3.5 space-y-2.5">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {lang === 'bn'
                        ? 'সিলেক্ট করা প্ল্যাটফর্মের ডাউনলোড লিংক (প্রতিটির জন্য আলাদা লিংক দিন):'
                        : 'Download Links per Selected Platform:'}
                    </p>
                    {editingSw.platforms.length === 0 ? (
                      <p className="text-xs text-amber-600 dark:text-amber-400">
                        {lang === 'bn'
                          ? 'ডাউনলোড লিংক যোগ করতে কমপক্ষে একটি প্ল্যাটফর্ম (Windows / Android / Mac / Linux) টিক দিন।'
                          : 'Tick at least one platform above to add its download link.'}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {ALL_PLATFORMS.filter((plat) => editingSw.platforms.includes(plat)).map(
                          (plat) => (
                            <div key={`dl-box-${plat}`} className="space-y-1">
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                {plat} {lang === 'bn' ? 'ডাউনলোড লিংক' : 'Download Link'}
                              </label>
                              <input
                                type="url"
                                placeholder={
                                  plat === 'Android'
                                    ? 'Direct .apk URL (or Play Store URL)'
                                    : `${plat} direct download URL (https://...)`
                                }
                                value={editingSw.platformDownloadUrls?.[plat] || ''}
                                onChange={(e) =>
                                  setEditingSw({
                                    ...editingSw,
                                    platformDownloadUrls: {
                                      ...(editingSw.platformDownloadUrls || {}),
                                      [plat]: e.target.value,
                                    },
                                  })
                                }
                                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#05192D] px-3 py-2 text-sm"
                              />
                              {plat === 'Android' && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {lang === 'bn'
                                    ? 'টিপস: সরাসরি .apk লিংক দিলে আমাদের ওয়েবসাইট থেকেই ডাউনলোড শুরু হবে। Play Store লিংক দিলে Google Play Store ওপেন হবে।'
                                    : 'Tip: Direct .apk links start downloading inside our site. Play Store links open the Play Store app/page.'}
                                </p>
                              )}
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <SoftwareIcon
                      key={editingSw.iconUrl || editingSw.id}
                      name={editingSw.name || 'AB'}
                      iconUrl={editingSw.iconUrl}
                      categoryId={editingSw.categoryId}
                      size="sm"
                    />
                    <input
                      type="text"
                      placeholder="Icon Image URL (optional — or upload)"
                      value={editingSw.iconUrl}
                      onChange={(e) => setEditingSw({ ...editingSw, iconUrl: e.target.value })}
                      className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                    />
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] hover:border-sky-500 px-3 py-2 text-xs font-semibold cursor-pointer shrink-0">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{t.uploadImg}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          try {
                            const dataUrl = await fileToResizedLogoDataUrl(f, 128);
                            setEditingSw((prev) => (prev ? { ...prev, iconUrl: dataUrl } : prev));
                          } catch {
                            // ignore invalid image
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Short Description (card hover)"
                    value={editingSw.shortDescription}
                    onChange={(e) => setEditingSw({ ...editingSw, shortDescription: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                  />
                  <textarea
                    rows={3}
                    placeholder="Full Description"
                    value={editingSw.description}
                    onChange={(e) => setEditingSw({ ...editingSw, description: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="System Requirements"
                    value={editingSw.systemRequirements}
                    onChange={(e) => setEditingSw({ ...editingSw, systemRequirements: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Search / Chatbot tags (comma separated — English, Bangla, Banglish)"
                    value={editingSw.tags.join(', ')}
                    onChange={(e) =>
                      setEditingSw({
                        ...editingSw,
                        tags: e.target.value
                          .split(',')
                          .map((t) => t.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                  />

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setSwFormOpen(false)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-semibold px-5 py-2 text-sm"
                    >
                      Save Software
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* CATEGORIES CRUD */}
        {section === 'categories' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                Categories ({state.categories.length})
              </h1>
              <button
                type="button"
                onClick={openNewCategory}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-semibold text-sm px-4 py-2"
              >
                <Plus className="h-4 w-4" />
                Add Category
              </button>
            </div>
            <input
              type="search"
              value={catSearch}
              onChange={(e) => setCatSearch(e.target.value)}
              placeholder="Search categories..."
              className="w-full max-w-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#082644] px-3.5 py-2 text-sm"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-4 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="font-display font-semibold text-slate-900 dark:text-slate-100">{cat.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{cat.description}</p>
                    <p className="text-[11px] font-mono text-slate-400 mt-1">
                      slug: {cat.slug} · {state.software.filter((s) => s.categoryId === cat.id).length} items
                    </p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCat(cat);
                        setCatFormOpen(true);
                      }}
                      className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center"
                      aria-label={`Edit ${cat.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateState((prev) => ({
                          ...prev,
                          categories: prev.categories.filter((c) => c.id !== cat.id),
                        }));
                        logSubAdminAction('Deleted Category', cat.name);
                        void apiFetch(`/api/categories/${encodeURIComponent(cat.id)}`, {
                          method: 'DELETE',
                        }).catch(() => {});
                        if (auth.currentUser) {
                          void deleteCategoryFromFirestore(cat.id);
                        }
                      }}
                      className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 flex items-center justify-center"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {catFormOpen && editingCat && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                <form
                  onSubmit={handleSaveCategory}
                  className="w-full max-w-md rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-700 p-6 space-y-4"
                >
                  <h2 className="font-display text-xl font-bold">Category</h2>
                  <input
                    type="text"
                    required
                    placeholder="Category Name"
                    value={editingCat.name}
                    onChange={(e) => setEditingCat({ ...editingCat, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Short Description"
                    value={editingCat.description}
                    onChange={(e) => setEditingCat({ ...editingCat, description: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setCatFormOpen(false)} className="px-4 py-2 text-sm border rounded-lg">
                      Cancel
                    </button>
                    <button type="submit" className="px-5 py-2 text-sm rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-semibold">
                      Save
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* PAGES & ABOUT CONTENT */}
        {section === 'content' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                {lang === 'bn' ? 'আমাদের সম্পর্কে (পেজ)' : 'Pages (About Us)'}
              </h1>
              <button
                type="button"
                onClick={openNewContent}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-semibold text-sm px-4 py-2"
              >
                <Plus className="h-4 w-4" />
                Add Entry
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="search"
                value={contentSearch}
                onChange={(e) => setContentSearch(e.target.value)}
                placeholder="Search pages..."
                className="flex-1 min-w-[200px] max-w-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#082644] px-3.5 py-2 text-sm"
              />
              <select
                value={contentFilter}
                onChange={(e) => setContentFilter(e.target.value as 'all' | ContentType)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#082644] px-3 py-2 text-sm"
              >
                <option value="all">All Pages</option>
                <option value="about">About Page</option>
              </select>
            </div>

            <div className="space-y-3">
              {filteredContent.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-4 flex items-start justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-sky-600 dark:text-sky-400">
                      {entry.type}
                    </p>
                    <h3 className="font-display font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {entry.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{entry.summary}</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingContent(entry);
                        setContentFormOpen(true);
                      }}
                      className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center"
                      aria-label={`Edit ${entry.title}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {entry.type !== 'about' && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateState((prev) => ({
                            ...prev,
                            content: prev.content.filter((c) => c.id !== entry.id),
                          }));
                          logSubAdminAction('Deleted Page Content', entry.title);
                          void apiFetch(`/api/content/${encodeURIComponent(entry.id)}`, {
                            method: 'DELETE',
                          }).catch(() => {});
                          if (auth.currentUser) {
                            void deleteContentFromFirestore(entry.id);
                          }
                        }}
                        className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 flex items-center justify-center"
                        aria-label={`Delete ${entry.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {contentFormOpen && editingContent && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
                <form
                  onSubmit={handleSaveContent}
                  className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-700 p-6 space-y-4"
                >
                  <h2 className="font-display text-xl font-bold">Page Entry</h2>
                  <select
                    value={editingContent.type}
                    onChange={(e) =>
                      setEditingContent({ ...editingContent, type: e.target.value as ContentType })
                    }
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                  >
                    <option value="about">About Page</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Title"
                    value={editingContent.title}
                    onChange={(e) => setEditingContent({ ...editingContent, title: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Short Summary"
                    value={editingContent.summary}
                    onChange={(e) => setEditingContent({ ...editingContent, summary: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                  />
                  <textarea
                    rows={5}
                    placeholder="Full Body Text"
                    value={editingContent.body}
                    onChange={(e) => setEditingContent({ ...editingContent, body: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                  />
                  <input
                    type="url"
                    placeholder="Official Resource URL (optional)"
                    value={editingContent.externalUrl || ''}
                    onChange={(e) => setEditingContent({ ...editingContent, externalUrl: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setContentFormOpen(false)} className="px-4 py-2 text-sm border rounded-lg">
                      Cancel
                    </button>
                    <button type="submit" className="px-5 py-2 text-sm rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-semibold">
                      Save Entry
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* DEDICATED SUB-ADMINS & ACTIVITY LOG PAGE (PRIMARY ADMIN ONLY) */}
        {section === 'subadmins' && (
          <div className="space-y-6">
            {!isPrimaryAdmin ? (
              <div className="max-w-md mx-auto rounded-2xl bg-white dark:bg-[#082644] border border-amber-500/35 p-6 sm:p-8 text-center space-y-3">
                <div className="mx-auto h-11 w-11 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                  {lang === 'bn' ? 'অ্যাক্সেস সীমাবদ্ধ' : 'Primary Admin Only'}
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {lang === 'bn'
                    ? 'সাব-অ্যাডমিন ম্যানেজমেন্ট ও লগ হিস্ট্রি শুধুমাত্র মেইন অ্যাডমিনের জন্য।'
                    : 'Sub-Admin management and activity logs are restricted to the Primary Admin.'}
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                      {t.subAdminsTitle} ({subAdmins.length})
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {lang === 'bn'
                        ? 'সাব-অ্যাডমিন যোগ, এডিট, ডিলিট এবং তাদের সম্পূর্ণ কাজের লগ হিস্ট্রি দেখুন।'
                        : 'Add, edit, or delete Sub-Admins and inspect their activity history.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSubErr('');
                      setSubAdminFormOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm px-4 py-2 transition-colors"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>{t.addSubAdmin}</span>
                  </button>
                </div>

                {/* Add Sub-Admin Card / Form */}
                {subAdminFormOpen && (
                  <form
                    onSubmit={handleCreateSubAdmin}
                    className="rounded-2xl bg-white dark:bg-[#082644] border border-sky-500/35 p-5 space-y-4 max-w-xl"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                        {t.addSubAdmin}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setSubAdminFormOpen(false)}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        aria-label="Close"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {subErr && (
                      <div className="rounded-lg bg-rose-500/12 border border-rose-500/30 px-3 py-2 text-xs text-rose-600 dark:text-rose-300">
                        {subErr}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder={lang === 'bn' ? 'নাম (ঐচ্ছিক)' : 'Display Name (optional)'}
                        value={subName}
                        onChange={(e) => setSubName(e.target.value)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder={lang === 'bn' ? 'Login ID বা ইমেইল' : 'Sub-Admin Login ID'}
                        value={subLoginId}
                        onChange={(e) => setSubLoginId(e.target.value)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="relative">
                      <input
                        type={subShowPwd ? 'text' : 'password'}
                        required
                        placeholder={lang === 'bn' ? 'পাসওয়ার্ড দিন' : 'Password'}
                        value={subPwd}
                        onChange={(e) => setSubPwd(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] pl-3 pr-10 py-2 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setSubShowPwd((p) => !p)}
                        aria-label={subShowPwd ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {subShowPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSubAdminFormOpen(false)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium"
                      >
                        {t.cancelBtn}
                      </button>
                      <button
                        type="submit"
                        className="rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold px-4 py-2 text-xs"
                      >
                        {t.addSubAdmin}
                      </button>
                    </div>
                  </form>
                )}

                {/* Active Sub-Admins Directory */}
                <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 overflow-x-auto">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                      {lang === 'bn' ? 'সাব-অ্যাডমিন তালিকা' : 'Active Sub-Admins'}
                    </h2>
                  </div>
                  {subAdmins.length === 0 ? (
                    <p className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                      {lang === 'bn' ? 'এখনও কোনো সাব-অ্যাডমিন যোগ করা হয়নি।' : 'No Sub-Admins added yet.'}
                    </p>
                  ) : (
                    <table className="w-full text-sm">
                      <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 text-left">
                        <tr>
                          <th className="p-3.5 font-semibold">Name</th>
                          <th className="p-3.5 font-semibold">Login ID</th>
                          <th className="p-3.5 font-semibold">Status</th>
                          <th className="p-3.5 font-semibold">Created</th>
                          <th className="p-3.5 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {subAdmins.map((sa) => (
                          <tr key={sa.id}>
                            <td className="p-3.5 font-semibold text-slate-900 dark:text-slate-100">{sa.name}</td>
                            <td className="p-3.5 font-mono text-xs text-sky-600 dark:text-sky-400">{sa.loginId}</td>
                            <td className="p-3.5 text-xs">
                              {sa.blocked ? (
                                <span className="text-rose-500 font-semibold">Blocked</span>
                              ) : (
                                <span className="text-emerald-600 dark:text-emerald-400 font-medium">Active</span>
                              )}
                            </td>
                            <td className="p-3.5 text-xs text-slate-500">{formatDateTime(sa.createdAt, lang)}</td>
                            <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                              <button
                                type="button"
                                onClick={() => openEditSubAdminModal(sa)}
                                aria-label={`Edit ${sa.loginId}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-sky-500 text-slate-700 dark:text-slate-200 px-2.5 py-1.5 text-xs font-medium"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span>{lang === 'bn' ? 'এডিট' : 'Edit'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingSubAdminTarget(sa)}
                                aria-label={`Delete ${sa.loginId}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 text-rose-500 hover:bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>{lang === 'bn' ? 'ডিলিট' : 'Delete'}</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Sub-Admin Activity / Log History with Edit & Delete on the right */}
                <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                      {t.activityLog} ({(state.subAdminLogs || []).length})
                    </h2>
                  </div>

                  {(state.subAdminLogs || []).length === 0 ? (
                    <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      {t.noSubAdminLogs}
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {(state.subAdminLogs || []).map((log) => {
                        const targetSub = subAdmins.find((s) => s.id === log.subAdminId);
                        return (
                          <div
                            key={log.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-[#05192D]/50 transition-colors"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                                  {targetSub ? targetSub.name : log.subAdminName}
                                </span>
                                <span className="font-mono text-xs text-sky-600 dark:text-sky-400">
                                  @{targetSub ? targetSub.loginId : log.subAdminLoginId}
                                </span>
                                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                  · {log.action}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 dark:text-slate-300 break-words">
                                {log.details}
                              </p>
                              <p className="text-[11px] font-mono text-slate-400">
                                {formatDateTime(log.createdAt, lang)}
                              </p>
                            </div>

                            {/* Edit & Delete Buttons on the right */}
                            <div className="flex items-center gap-2 shrink-0">
                              {targetSub ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditSubAdminModal(targetSub)}
                                    aria-label={`Edit sub-admin ${targetSub.loginId}`}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-sky-500 text-slate-700 dark:text-slate-200 px-2.5 py-1.5 text-xs font-medium"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                    <span>{lang === 'bn' ? 'এডিট' : 'Edit'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeletingSubAdminTarget(targetSub)}
                                    aria-label={`Delete sub-admin ${targetSub.loginId}`}
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 text-rose-500 hover:bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>{lang === 'bn' ? 'ডিলিট' : 'Delete'}</span>
                                  </button>
                                </>
                              ) : (
                                <span className="text-[11px] text-slate-400 italic">
                                  {lang === 'bn' ? 'অ্যাকাউন্ট ডিলিটেড' : 'Removed'}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Edit Sub-Admin Modal (Change Login ID & Password) */}
                {editingSubAdminTarget && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
                    <form
                      onSubmit={handleSaveEditedSubAdmin}
                      className="w-full max-w-md rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-700 shadow-2xl p-6 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                          {lang === 'bn'
                            ? `সাব-অ্যাডমিন এডিট (${editingSubAdminTarget.loginId})`
                            : `Edit Sub-Admin (${editingSubAdminTarget.loginId})`}
                        </h2>
                        <button
                          type="button"
                          onClick={() => setEditingSubAdminTarget(null)}
                          className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          aria-label="Close"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      {subModalErr && (
                        <div className="rounded-lg bg-rose-500/12 border border-rose-500/30 px-3 py-2 text-xs text-rose-600 dark:text-rose-300">
                          {subModalErr}
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {lang === 'bn' ? 'নতুন Login ID' : 'Login ID'}
                        </label>
                        <input
                          type="text"
                          required
                          value={subModalLoginId}
                          onChange={(e) => setSubModalLoginId(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3.5 py-2.5 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {lang === 'bn'
                            ? 'নতুন পাসওয়ার্ড (পরিবর্তন না করলে খালি রাখুন)'
                            : 'New Password (leave blank to keep current)'}
                        </label>
                        <div className="relative">
                          <input
                            type={subModalShowPwd ? 'text' : 'password'}
                            value={subModalPwd}
                            onChange={(e) => setSubModalPwd(e.target.value)}
                            placeholder={t.newPwd}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] pl-3.5 pr-10 py-2.5 text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setSubModalShowPwd((p) => !p)}
                            aria-label="Toggle password visibility"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            {subModalShowPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      {subModalPwd.length > 0 && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {t.confirmPwd}
                          </label>
                          <div className="relative">
                            <input
                              type={subModalShowPwd ? 'text' : 'password'}
                              value={subModalConfirmPwd}
                              onChange={(e) => setSubModalConfirmPwd(e.target.value)}
                              placeholder={t.confirmPwd}
                              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] pl-3.5 pr-10 py-2.5 text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => setSubModalShowPwd((p) => !p)}
                              aria-label={subModalShowPwd ? 'Hide password' : 'Show password'}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                            >
                              {subModalShowPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setEditingSubAdminTarget(null)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
                        >
                          {t.cancelBtn}
                        </button>
                        <button
                          type="submit"
                          className="rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold px-4 py-2 text-sm"
                        >
                          {lang === 'bn' ? 'সেভ করুন' : 'Save Changes'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Delete Sub-Admin Confirmation Modal: "Sure to delete sub-admin (admin id)?" */}
                {deletingSubAdminTarget && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
                    <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#082644] border border-rose-500/40 shadow-2xl p-6 space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                          <AlertTriangle className="h-5 w-5" />
                        </div>
                        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50 break-all">
                          {t.sureToDeleteSubAdmin} ({deletingSubAdminTarget.loginId})?
                        </h2>
                      </div>
                      <div className="flex justify-end gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => setDeletingSubAdminTarget(null)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
                        >
                          {t.cancelBtn}
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmDeleteSubAdmin}
                          className="rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold px-4 py-2 text-sm transition-colors"
                        >
                          {t.confirmDeleteBtn}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* USERS (WITH ALERT & DELETE CONFIRMATION ON THE RIGHT) */}
        {section === 'users' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                {t.users} ({state.users.filter((u) => (isPrimaryAdmin ? true : u.role !== 'admin')).length})
              </h1>
              {isPrimaryAdmin && (
                <button
                  type="button"
                  onClick={() => selectSection('subadmins')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 font-semibold text-xs px-3.5 py-2 transition-colors"
                >
                  <UserCheck className="h-4 w-4" />
                  <span>{t.subadmins}</span>
                </button>
              )}
            </div>

            {alertFeedbackMsg && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{alertFeedbackMsg}</span>
              </div>
            )}

            <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 text-left">
                  <tr>
                    <th className="p-3.5 font-semibold">Name</th>
                    <th className="p-3.5 font-semibold">Login ID / Email</th>
                    <th className="p-3.5 font-semibold">Role</th>
                    <th className="p-3.5 font-semibold">Status</th>
                    <th className="p-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {state.users
                    .filter((u) => (isPrimaryAdmin ? true : u.role !== 'admin'))
                    .map((u) => {
                      const roleLabel =
                        u.role === 'admin'
                          ? u.isPrimaryAdmin || u.id === 'usr-admin-default'
                            ? 'Primary Admin'
                            : 'Sub-Admin'
                          : 'Customer';

                      const canManageAccount =
                        u.id !== currentUser.id && !u.isPrimaryAdmin && u.id !== 'usr-admin-default';

                      return (
                        <tr key={u.id}>
                          <td className="p-3.5 font-medium text-slate-900 dark:text-slate-100">{u.name}</td>
                          <td className="p-3.5 text-xs text-slate-500 font-mono">
                            {u.loginId}
                            {u.email && u.email !== u.loginId ? ` (${u.email})` : ''}
                          </td>
                          <td className="p-3.5 text-xs font-semibold text-sky-600 dark:text-sky-400">
                            {roleLabel}
                          </td>
                          <td className="p-3.5 text-xs">
                            {u.blocked ? (
                              <span className="text-rose-500 font-semibold">Blocked</span>
                            ) : (
                              <span className="text-emerald-600 dark:text-emerald-400 font-medium">Active</span>
                            )}
                          </td>
                          <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                            {canManageAccount ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAlertTargetUser(u);
                                    setAlertMessageText('');
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 px-2.5 py-1.5 text-xs font-semibold"
                                >
                                  <Bell className="h-3.5 w-3.5" />
                                  <span>{t.alertBtn}</span>
                                </button>
                                {(isPrimaryAdmin || u.role !== 'admin') && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextBlocked = !u.blocked;
                                      onUpdateState((prev) => ({
                                        ...prev,
                                        users: prev.users.map((row) =>
                                          row.id === u.id ? { ...row, blocked: nextBlocked } : row
                                        ),
                                      }));
                                      logSubAdminAction(
                                        nextBlocked ? 'Blocked User' : 'Unblocked User',
                                        `${u.name} (@${u.loginId})`
                                      );
                                      void apiFetch(`/api/users/${encodeURIComponent(u.id)}/block`, {
                                        method: 'PATCH',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ blocked: nextBlocked }),
                                      }).catch(() => {});
                                      if (auth.currentUser) {
                                        void toggleUserBlockedInFirestore(u.id, nextBlocked);
                                      }
                                    }}
                                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                                      u.blocked
                                        ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                                        : 'border-rose-500/40 text-rose-600 dark:text-rose-400'
                                    }`}
                                  >
                                    {u.blocked ? 'Unblock' : 'Block'}
                                  </button>
                                )}
                                {(isPrimaryAdmin || u.role !== 'admin') && (
                                  <button
                                    type="button"
                                    onClick={() => setDeletingUserTarget(u)}
                                    aria-label={`Delete ${u.name}`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-500/10 align-middle"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </>
                            ) : (
                              <span className="text-xs text-slate-400">
                                {u.id === currentUser.id ? 'You' : 'Primary'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {/* Alert Message Modal for User */}
            {alertTargetUser && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
                <form
                  onSubmit={handleSendUserAlert}
                  className="w-full max-w-md rounded-2xl bg-white dark:bg-[#082644] border border-amber-500/40 shadow-2xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                        <Bell className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                          {t.sendAlertTitle}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {alertTargetUser.name} (@{alertTargetUser.loginId})
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAlertTargetUser(null)}
                      aria-label="Close"
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <textarea
                    rows={4}
                    required
                    value={alertMessageText}
                    onChange={(e) => setAlertMessageText(e.target.value)}
                    placeholder={t.alertPlaceholder}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3.5 py-2.5 text-sm"
                  />

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setAlertTargetUser(null)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
                    >
                      {t.cancelBtn}
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-4 py-2 text-sm transition-colors"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{t.sendAlertBtn}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Delete User Confirmation Modal: "Sure to delete?" */}
            {deletingUserTarget && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
                <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#082644] border border-rose-500/40 shadow-2xl p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                        {t.sureToDelete}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {deletingUserTarget.name} (@{deletingUserTarget.loginId})
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setDeletingUserTarget(null)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
                    >
                      {t.cancelBtn}
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmDeleteUser}
                      className="rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold px-4 py-2 text-sm transition-colors"
                    >
                      {t.confirmDeleteBtn}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MISSING APP NOTIFICATIONS (FROM CHATBOT) */}
        {section === 'notifications' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2.5">
                  <Bell className="h-6 w-6 text-amber-500" />
                  <span>{t.notifications} ({(state.notifications || []).length})</span>
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {lang === 'bn'
                    ? 'কাস্টমার চ্যাটবটে যে অ্যাপগুলো খুঁজে পায়নি তার রিয়েল-টাইম অ্যালার্ট।'
                    : 'Immediate alerts whenever a visitor asks App Bazar Chat Help for an app not yet in the catalog.'}
                </p>
              </div>
            </div>

            {(state.notifications || []).length === 0 ? (
              <p className="text-sm text-slate-500">
                {lang === 'bn' ? 'এখনো কোনো মিসিং অ্যাপ অ্যালার্ট নেই।' : 'No missing app alerts yet.'}
              </p>
            ) : (
              <div className="space-y-3">
                {(state.notifications || []).map((notif) => (
                  <div
                    key={notif.id}
                    className="rounded-xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display font-bold text-slate-900 dark:text-slate-100">
                          {notif.appName}
                        </p>
                        <span className="text-xs font-medium text-sky-600 dark:text-sky-400">
                          {notif.platform}
                        </span>
                        <span
                          className={`text-[11px] font-semibold uppercase ${
                            notif.status === 'resolved'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-500'
                          }`}
                        >
                          {notif.status}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300 break-words">
                        &ldquo;{notif.userQuery}&rdquo;
                      </p>
                      <p className="text-xs text-slate-500">{formatDate(notif.createdAt)}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const platformArg: Platform =
                            notif.platform === 'Cross-Platform' ? 'Windows' : notif.platform;
                          onChangeSection('software');
                          openNewSoftware(notif.appName, platformArg);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold px-3 py-1.5 text-xs transition-colors"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add App
                      </button>

                      {notif.status !== 'resolved' && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateState((prev) => ({
                              ...prev,
                              notifications: (prev.notifications || []).map((n) =>
                                n.id === notif.id ? { ...n, status: 'resolved' } : n
                              ),
                            }));
                            logSubAdminAction('Resolved Missing App Alert', notif.appName);
                            if (auth.currentUser) {
                              void updateNotificationStatusInFirestore(notif.id, 'resolved');
                            }
                            void apiFetch(`/api/notifications/${encodeURIComponent(notif.id)}`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ status: 'resolved' }),
                            }).catch(() => {});
                          }}
                          className="rounded-lg border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 px-3 py-1.5 text-xs font-medium"
                        >
                          Mark Resolved
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onUpdateState((prev) => ({
                            ...prev,
                            notifications: (prev.notifications || []).filter((n) => n.id !== notif.id),
                          }));
                          logSubAdminAction('Deleted Missing App Alert', notif.appName);
                          if (auth.currentUser) {
                            void deleteNotificationInFirestore(notif.id);
                          }
                          void apiFetch(`/api/notifications/${encodeURIComponent(notif.id)}`, {
                            method: 'DELETE',
                          }).catch(() => {});
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 text-rose-500 hover:bg-rose-500/10 px-3 py-1.5 text-xs font-medium"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MESSAGES & FEEDBACK WITH INLINE ADMIN REPLY */}
        {section === 'messages' && (
          <div className="space-y-5">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
              {t.messages} ({state.messages.length})
            </h1>
            {state.messages.length === 0 ? (
              <p className="text-sm text-slate-500">No feedback messages received yet.</p>
            ) : (
              <div className="space-y-4">
                {state.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-slate-900 dark:text-slate-100">{msg.name}</p>
                          <span className="text-xs text-slate-500">· {msg.subject}</span>
                          <span className="text-xs font-semibold capitalize text-sky-600 dark:text-sky-400">
                            · {msg.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">{formatDateTime(msg.createdAt, lang)}</p>
                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line break-words">
                          {msg.message}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {msg.status === 'unread' && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateState((prev) => ({
                                ...prev,
                                messages: prev.messages.map((m) =>
                                  m.id === msg.id ? { ...m, status: 'read' } : m
                                ),
                              }));
                              void apiFetch(`/api/contact/${encodeURIComponent(msg.id)}`, {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ status: 'read' }),
                              }).catch(() => {});
                              if (auth.currentUser) {
                                void updateMessageStatusInFirestore(msg.id, 'read');
                              }
                            }}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium"
                          >
                            Mark Read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateState((prev) => ({
                              ...prev,
                              messages: prev.messages.filter((m) => m.id !== msg.id),
                            }));
                            logSubAdminAction('Deleted Feedback', `${msg.name}: "${msg.message.slice(0, 50)}"`);
                            if (auth.currentUser) {
                              void deleteMessageInFirestore(msg.id);
                            }
                            void apiFetch(`/api/contact/${encodeURIComponent(msg.id)}`, {
                              method: 'DELETE',
                            }).catch(() => {});
                          }}
                          aria-label={`Delete message from ${msg.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 text-rose-500 hover:bg-rose-500/10 px-3 py-1.5 text-xs font-medium"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>

                    {/* Replies list */}
                    {msg.replies && msg.replies.length > 0 && (
                      <div className="ml-4 pl-3 border-l border-slate-200 dark:border-slate-700 space-y-2">
                        {msg.replies.map((r) => (
                          <div key={r.id} className="text-xs rounded-lg bg-slate-50 dark:bg-[#05192D] p-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-slate-900 dark:text-slate-100">
                                {r.authorRole === 'admin' ? 'App Bazar Admin ✓' : r.authorName}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {formatDateTime(r.createdAt, lang)}
                              </span>
                            </div>
                            <p className="text-slate-700 dark:text-slate-300 mt-1">
                              {r.mentionName && (
                                <span className="font-semibold text-sky-600 dark:text-sky-400 mr-1">
                                  @{r.mentionName}
                                </span>
                              )}
                              {r.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Inline Admin Reply Input */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleAdminFeedbackReply(msg.id, msg.name, msg.authorUserId);
                      }}
                      className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80"
                    >
                      <CornerDownRight className="h-4 w-4 text-sky-500 shrink-0" />
                      <input
                        type="text"
                        value={replyDrafts[msg.id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))
                        }
                        placeholder={
                          lang === 'bn'
                            ? `@${msg.name} কে অ্যাডমিন হিসেবে রিপ্লাই দিন...`
                            : `Reply as App Bazar Admin to @${msg.name}...`
                        }
                        className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-1.5 text-xs sm:text-sm"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs px-3.5 py-2 shrink-0"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{lang === 'bn' ? 'রিপ্লাই' : 'Reply'}</span>
                      </button>
                    </form>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SOFTWARE REQUESTS */}
        {section === 'requests' && (
          <div className="space-y-5">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
              Software Requests ({state.requests.length})
            </h1>
            {state.requests.length === 0 ? (
              <p className="text-sm text-slate-500">No software requests yet.</p>
            ) : (
              <div className="space-y-3">
                {state.requests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {req.softwareName} · <span className="text-xs font-normal text-slate-500">{req.platform}</span>
                      </p>
                      <p className="text-xs text-slate-500">
                        Requested by {req.userName} · {formatDate(req.createdAt)}
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">{req.reason}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span className="text-xs font-semibold capitalize text-amber-500 mr-1">{req.status}</span>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateState((prev) => ({
                            ...prev,
                            requests: prev.requests.map((r) =>
                              r.id === req.id ? { ...r, status: 'approved' } : r
                            ),
                          }));
                          logSubAdminAction('Approved Software Request', req.softwareName);
                          void apiFetch(`/api/requests/${encodeURIComponent(req.id)}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: 'approved' }),
                          }).catch(() => {});
                          if (auth.currentUser) {
                            void updateRequestStatusInFirestore(req.id, 'approved');
                          }
                        }}
                        className="rounded-lg border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 px-3 py-1 text-xs font-medium"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateState((prev) => ({
                            ...prev,
                            requests: prev.requests.map((r) =>
                              r.id === req.id ? { ...r, status: 'declined' } : r
                            ),
                          }));
                          logSubAdminAction('Declined Software Request', req.softwareName);
                          void apiFetch(`/api/requests/${encodeURIComponent(req.id)}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: 'declined' }),
                          }).catch(() => {});
                          if (auth.currentUser) {
                            void updateRequestStatusInFirestore(req.id, 'declined');
                          }
                        }}
                        className="rounded-lg border border-rose-500/40 text-rose-500 px-3 py-1 text-xs font-medium"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* WEBSITE SETTINGS */}
        {section === 'settings' && (
          <form onSubmit={handleSaveSettings} className="space-y-6 max-w-3xl">
            <div className="flex items-center justify-between gap-4">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                Website Settings
              </h1>
              {settingsSaved && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                  <CheckCircle2 className="h-4 w-4" /> Saved live
                </span>
              )}
            </div>

            <div
              className={`rounded-2xl bg-white dark:bg-[#082644] border p-6 space-y-4 transition-colors ${
                isEditingSettings
                  ? 'border-sky-500/70 ring-1 ring-sky-500/20'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Brand Name</label>
                  <input
                    type="text"
                    disabled={!isEditingSettings}
                    value={settingsDraft.brandName}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, brandName: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm disabled:opacity-70 disabled:cursor-not-allowed disabled:bg-slate-100 dark:disabled:bg-slate-900/50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Custom Logo URL (optional)</label>
                  <input
                    type="text"
                    disabled={!isEditingSettings}
                    value={settingsDraft.logoUrl}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, logoUrl: e.target.value })}
                    placeholder="Leave blank for default logo"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm disabled:opacity-70 disabled:cursor-not-allowed disabled:bg-slate-100 dark:disabled:bg-slate-900/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Hero Headline</label>
                <input
                  type="text"
                  disabled={!isEditingSettings}
                  value={settingsDraft.heroTitle}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, heroTitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm disabled:opacity-70 disabled:cursor-not-allowed disabled:bg-slate-100 dark:disabled:bg-slate-900/50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Hero Subtitle</label>
                <input
                  type="text"
                  disabled={!isEditingSettings}
                  value={settingsDraft.heroSubtitle}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, heroSubtitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm disabled:opacity-70 disabled:cursor-not-allowed disabled:bg-slate-100 dark:disabled:bg-slate-900/50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Hero Banner Image URL</label>
                <input
                  type="text"
                  disabled={!isEditingSettings}
                  value={settingsDraft.heroBannerUrl}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, heroBannerUrl: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm disabled:opacity-70 disabled:cursor-not-allowed disabled:bg-slate-100 dark:disabled:bg-slate-900/50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Chatbot Welcome Message</label>
                <input
                  type="text"
                  disabled={!isEditingSettings}
                  value={settingsDraft.chatbotWelcome}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, chatbotWelcome: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm disabled:opacity-70 disabled:cursor-not-allowed disabled:bg-slate-100 dark:disabled:bg-slate-900/50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Footer About Text</label>
                <textarea
                  rows={2}
                  disabled={!isEditingSettings}
                  value={settingsDraft.footerAbout}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, footerAbout: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm disabled:opacity-70 disabled:cursor-not-allowed disabled:bg-slate-100 dark:disabled:bg-slate-900/50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Footer Copyright</label>
                <input
                  type="text"
                  disabled={!isEditingSettings}
                  value={settingsDraft.copyrightText}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, copyrightText: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm disabled:opacity-70 disabled:cursor-not-allowed disabled:bg-slate-100 dark:disabled:bg-slate-900/50"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {(['facebook', 'instagram', 'twitter', 'whatsapp', 'telegram', 'github', 'youtube'] as const).map((key) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold mb-1 capitalize">
                      {key === 'twitter' ? 'X (Twitter)' : key} URL
                    </label>
                    <input
                      type="text"
                      disabled={!isEditingSettings}
                      placeholder="https://..."
                      value={settingsDraft.socialLinks[key] || ''}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          socialLinks: { ...settingsDraft.socialLinks, [key]: e.target.value },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm disabled:opacity-70 disabled:cursor-not-allowed disabled:bg-slate-100 dark:disabled:bg-slate-900/50"
                    />
                  </div>
                ))}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                {!isEditingSettings ? (
                  <button
                    key="btn-edit-settings"
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setSettingsDraft(state.settings);
                      setSettingsSaved(false);
                      setIsEditingSettings(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm px-6 py-2.5 transition-colors"
                  >
                    <Pencil className="h-4 w-4" />
                    <span>{lang === 'bn' ? 'এডিট সেটিংস' : 'Edit Settings'}</span>
                  </button>
                ) : (
                  <div key="settings-save-actions" className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      className="rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm px-6 py-2.5 transition-colors"
                    >
                      {lang === 'bn' ? 'সেভ সেটিংস' : 'Save Settings'}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSettingsDraft(state.settings);
                        setIsEditingSettings(false);
                      }}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-200 font-medium text-sm px-5 py-2.5 transition-colors"
                    >
                      {t.cancelBtn}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </form>
        )}

        {/* CHANGE PASSWORD (PRIMARY ADMIN: ALL IDS & PASSWORDS · SUB-ADMIN: OWN PASSWORD ONLY) */}
        {section === 'password' && (
          <div className="py-4">
            {!isPrimaryAdmin ? (
              <div className="max-w-md mx-auto rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xl shadow-slate-900/5 dark:shadow-black/30">
                <div className="text-center mb-6">
                  <div className="mx-auto h-11 w-11 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center mb-3">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                    {t.changePasswordTitle}
                  </h1>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'bn'
                      ? 'আপনার নিজের সাব-অ্যাডমিন অ্যাকাউন্টের পাসওয়ার্ড পরিবর্তন করুন।'
                      : 'Update your own Sub-Admin account password.'}
                  </p>
                </div>

                {pwdStatus && (
                  <div
                    className={`mb-4 rounded-lg px-3.5 py-2.5 text-xs ${
                      pwdStatus.type === 'ok'
                        ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-rose-500/12 text-rose-600 dark:text-rose-300 border border-rose-500/30'
                    }`}
                  >
                    {pwdStatus.msg}
                  </div>
                )}

                <form onSubmit={handleChangeSubAdminOwnPassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {lang === 'bn' ? 'আপনার Login ID' : 'Your Login ID'}
                    </label>
                    <input
                      type="text"
                      disabled
                      value={currentUser.loginId}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/60 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t.currentPwd}
                    </label>
                    <div className="relative">
                      <input
                        type={showPwdFields ? 'text' : 'password'}
                        required
                        placeholder={t.currentPwd}
                        value={currentPwd}
                        onChange={(e) => setCurrentPwd(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] pl-3.5 pr-10 py-2.5 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwdFields((p) => !p)}
                        aria-label={showPwdFields ? 'Hide passwords' : 'Show passwords'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {showPwdFields ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t.newPwd}
                    </label>
                    <div className="relative">
                      <input
                        type={showPwdFields ? 'text' : 'password'}
                        required
                        placeholder={t.newPwd}
                        value={newPwd}
                        onChange={(e) => setNewPwd(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] pl-3.5 pr-10 py-2.5 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwdFields((p) => !p)}
                        aria-label={showPwdFields ? 'Hide passwords' : 'Show passwords'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {showPwdFields ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t.confirmPwd}
                    </label>
                    <div className="relative">
                      <input
                        type={showPwdFields ? 'text' : 'password'}
                        required
                        placeholder={t.confirmPwd}
                        value={confirmPwd}
                        onChange={(e) => setConfirmPwd(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] pl-3.5 pr-10 py-2.5 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwdFields((p) => !p)}
                        aria-label={showPwdFields ? 'Hide passwords' : 'Show passwords'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {showPwdFields ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm py-2.5 transition-colors"
                  >
                    {t.updatePwd}
                  </button>
                </form>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl mx-auto">
                {/* Primary Admin Credentials */}
                <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xl shadow-slate-900/5 dark:shadow-black/30">
                  <div className="text-center mb-6">
                    <div className="mx-auto h-11 w-11 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center mb-3">
                      <KeyRound className="h-5 w-5" />
                    </div>
                    <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                      {t.changePasswordTitle}
                    </h1>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {t.changePasswordSub}
                    </p>
                  </div>

                  {pwdStatus && (
                    <div
                      className={`mb-4 rounded-lg px-3.5 py-2.5 text-xs ${
                        pwdStatus.type === 'ok'
                          ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/12 text-rose-600 dark:text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {pwdStatus.msg}
                    </div>
                  )}

                  <form onSubmit={handleChangePassword} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {t.loginIdLabel}
                      </label>
                      <input
                        type="text"
                        required
                        value={newLoginId}
                        onChange={(e) => setNewLoginId(e.target.value)}
                        placeholder="Admin ID"
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {t.currentPwd}
                      </label>
                      <div className="relative">
                        <input
                          type={showPwdFields ? 'text' : 'password'}
                          required
                          placeholder={t.currentPwd}
                          value={currentPwd}
                          onChange={(e) => setCurrentPwd(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] pl-3.5 pr-10 py-2.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPwdFields((p) => !p)}
                          aria-label={showPwdFields ? 'Hide passwords' : 'Show passwords'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          {showPwdFields ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {t.newPwd}
                      </label>
                      <div className="relative">
                        <input
                          type={showPwdFields ? 'text' : 'password'}
                          required
                          placeholder={t.newPwd}
                          value={newPwd}
                          onChange={(e) => setNewPwd(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] pl-3.5 pr-10 py-2.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPwdFields((p) => !p)}
                          aria-label={showPwdFields ? 'Hide passwords' : 'Show passwords'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          {showPwdFields ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {t.confirmPwd}
                      </label>
                      <div className="relative">
                        <input
                          type={showPwdFields ? 'text' : 'password'}
                          required
                          placeholder={t.confirmPwd}
                          value={confirmPwd}
                          onChange={(e) => setConfirmPwd(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] pl-3.5 pr-10 py-2.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPwdFields((p) => !p)}
                          aria-label={showPwdFields ? 'Hide passwords' : 'Show passwords'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          {showPwdFields ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm py-2.5 transition-colors"
                    >
                      {t.updatePwd}
                    </button>
                  </form>
                </div>

                {/* Sub-Admin Credentials Manager (Primary Admin ONLY) */}
                <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xl shadow-slate-900/5 dark:shadow-black/30">
                  <div className="text-center mb-6">
                    <div className="mx-auto h-11 w-11 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center mb-3">
                      <Users className="h-5 w-5" />
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                      {lang === 'bn' ? 'সাব-অ্যাডমিন আইডি ও পাসওয়ার্ড' : 'Sub-Admin ID & Password'}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {lang === 'bn'
                        ? 'শুধুমাত্র মেইন অ্যাডমিন যেকোনো সাব-অ্যাডমিনের আইডি ও পাসওয়ার্ড পরিবর্তন করতে পারবেন।'
                        : 'Only the Primary Admin can change any Sub-Admin login ID & password.'}
                    </p>
                  </div>

                  {subAdmins.length === 0 ? (
                    <div className="rounded-xl bg-slate-50 dark:bg-[#05192D] border border-slate-200 dark:border-slate-700 p-6 text-center space-y-3">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {lang === 'bn'
                          ? 'এখনও কোনো সাব-অ্যাডমিন তৈরি করা হয়নি।'
                          : 'No Sub-Admins added yet.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          selectSection('subadmins');
                          setSubAdminFormOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs px-4 py-2"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>{t.addSubAdmin}</span>
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleUpdateSubAdminCredentials} className="space-y-4">
                      {subPwdStatus && (
                        <div
                          className={`rounded-lg px-3.5 py-2.5 text-xs ${
                            subPwdStatus.type === 'ok'
                              ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                              : 'bg-rose-500/12 text-rose-600 dark:text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {subPwdStatus.msg}
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {lang === 'bn' ? 'সাব-অ্যাডমিন নির্বাচন করুন' : 'Select Sub-Admin'}
                        </label>
                        <select
                          value={selectedSubAdminId || subAdmins[0]?.id || ''}
                          onChange={(e) => {
                            const nextId = e.target.value;
                            setSelectedSubAdminId(nextId);
                            const picked = subAdmins.find((s) => s.id === nextId);
                            setSubEditLoginId(picked?.loginId || '');
                          }}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3.5 py-2.5 text-sm"
                        >
                          {subAdmins.map((sa) => (
                            <option key={sa.id} value={sa.id}>
                              {sa.name} ({sa.loginId})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {lang === 'bn' ? 'নতুন সাব-অ্যাডমিন Login ID' : 'Sub-Admin Login ID'}
                        </label>
                        <input
                          type="text"
                          required
                          value={
                            subEditLoginId ||
                            subAdmins.find((s) => s.id === (selectedSubAdminId || subAdmins[0]?.id))?.loginId ||
                            ''
                          }
                          onChange={(e) => setSubEditLoginId(e.target.value)}
                          placeholder="subadmin_id"
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3.5 py-2.5 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {t.newPwd}
                        </label>
                        <div className="relative">
                          <input
                            type={subEditShowPwd ? 'text' : 'password'}
                            required
                            placeholder={t.newPwd}
                            value={subEditPwd}
                            onChange={(e) => setSubEditPwd(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] pl-3.5 pr-10 py-2.5 text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setSubEditShowPwd((p) => !p)}
                            aria-label={subEditShowPwd ? 'Hide passwords' : 'Show passwords'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            {subEditShowPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {t.confirmPwd}
                        </label>
                        <div className="relative">
                          <input
                            type={subEditShowPwd ? 'text' : 'password'}
                            required
                            placeholder={t.confirmPwd}
                            value={subEditConfirmPwd}
                            onChange={(e) => setSubEditConfirmPwd(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] pl-3.5 pr-10 py-2.5 text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setSubEditShowPwd((p) => !p)}
                            aria-label={subEditShowPwd ? 'Hide passwords' : 'Show passwords'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            {subEditShowPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm py-2.5 transition-colors"
                      >
                        {lang === 'bn' ? 'সাব-অ্যাডমিন আইডি ও পাসওয়ার্ড সেভ করুন' : 'Update Sub-Admin Credentials'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* FIREBASE RULES & SETUP */}
        {section === 'firebase-guide' && <SetupGuideView compact />}
      </div>
    </div>
  );
}
