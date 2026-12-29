import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Heart,
  History,
  LogOut,
  PlusCircle,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { formatDate, formatDateTime } from '../lib/crypto';
import { Language, TRANSLATIONS } from '../lib/i18n';
import {
  AppPage,
  CustomerSection,
  DownloadRecord,
  Platform,
  SoftwareItem,
  SoftwareRequest,
  UserAccount,
} from '../types';
import { SoftwareCard } from './SoftwareCard';

interface CustomerDashboardProps {
  lang: Language;
  user: UserAccount;
  section: CustomerSection;
  onChangeSection: (section: CustomerSection) => void;
  software: SoftwareItem[];
  downloads: DownloadRecord[];
  requests: SoftwareRequest[];
  onUpdateProfile: (name: string) => void;
  onToggleFavourite: (softwareId: string) => void;
  onDownloadClick: (item: SoftwareItem) => void;
  onClearHistory: () => void;
  onSubmitRequest: (req: {
    softwareName: string;
    platform: Platform;
    officialUrl: string;
    reason: string;
  }) => void;
  onNavigate: (page: AppPage) => void;
  onLogout: () => void;
  onDeleteSelfAccount: () => void;
}

export function CustomerDashboard({
  lang,
  user,
  section,
  onChangeSection,
  software,
  downloads,
  requests,
  onUpdateProfile,
  onToggleFavourite,
  onDownloadClick,
  onClearHistory,
  onSubmitRequest,
  onNavigate,
  onLogout,
  onDeleteSelfAccount,
}: CustomerDashboardProps) {
  const t = TRANSLATIONS[lang].customer;
  const [nameDraft, setNameDraft] = useState(user.name);
  const [profileSaved, setProfileSaved] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const [reqName, setReqName] = useState('');
  const [reqPlatform, setReqPlatform] = useState<Platform>('Windows');
  const [reqUrl, setReqUrl] = useState('');
  const [reqReason, setReqReason] = useState('');
  const [reqSaved, setReqSaved] = useState(false);

  const favouriteItems = software.filter((item) => user.favourites.includes(item.id));
  const myDownloads = downloads
    .filter((d) => d.userId === user.id)
    .sort((a, b) => new Date(b.downloadedAt).getTime() - new Date(a.downloadedAt).getTime());
  const myRequests = requests
    .filter((r) => r.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const navItems: Array<{ id: CustomerSection; label: string; icon: React.ReactNode }> = [
    { id: 'profile', label: t.profile, icon: <UserIcon className="h-4 w-4" /> },
    { id: 'favourites', label: `${t.favourites} (${favouriteItems.length})`, icon: <Heart className="h-4 w-4" /> },
    { id: 'history', label: t.history, icon: <History className="h-4 w-4" /> },
    { id: 'requests', label: t.requests, icon: <PlusCircle className="h-4 w-4" /> },
  ];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameDraft.trim()) return;
    onUpdateProfile(nameDraft.trim());
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (reqName.trim().length < 2) return;
    onSubmitRequest({
      softwareName: reqName.trim(),
      platform: reqPlatform,
      officialUrl: reqUrl.trim(),
      reason: reqReason.trim(),
    });
    setReqName('');
    setReqUrl('');
    setReqReason('');
    setReqSaved(true);
    setTimeout(() => setReqSaved(false), 2500);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-4 space-y-4">
          <div className="px-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <p className="font-display text-base font-bold text-slate-900 dark:text-slate-50 truncate">
              {user.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
            <p className="mt-1 text-[11px] font-medium text-sky-600 dark:text-sky-400">
              {t.accountType}
            </p>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeSection(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  section === item.id
                    ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>{t.logout}</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 space-y-6">
          {section === 'profile' && (
            <section className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                {t.yourProfile}
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {lang === 'bn'
                  ? 'আপনার নাম আপডেট করুন। রোল অনুমতি শুধুমাত্র অ্যাডমিন পরিবর্তন করতে পারবেন।'
                  : 'Update your display name. Role permissions can only be managed by administrators.'}
              </p>

              <form onSubmit={handleSaveProfile} className="mt-6 max-w-md space-y-4">
                <div>
                  <label htmlFor="cust-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.displayName}
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    required
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {TRANSLATIONS[lang].auth.email}
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user.email}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/60 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    className="rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-semibold text-sm px-5 py-2.5"
                  >
                    {t.saveProfile}
                  </button>
                  {profileSaved && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      {t.saved}
                    </span>
                  )}
                </div>
              </form>

              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-rose-600 dark:text-rose-400">
                    {t.deleteAccount}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.deleteAccountSub}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 font-semibold text-xs px-4 py-2 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.deleteAccount}</span>
                </button>
              </div>

              {deleteConfirmOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
                  <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#082644] border border-rose-500/40 shadow-2xl p-6 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                        <AlertTriangle className="h-5 w-5" />
                      </div>
                      <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                        {t.sureToDelete}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {t.deleteAccountSub}
                    </p>
                    <div className="flex justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmOpen(false)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
                      >
                        {t.cancelBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteConfirmOpen(false);
                          onDeleteSelfAccount();
                        }}
                        className="rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold px-4 py-2 text-sm transition-colors"
                      >
                        {t.confirmDeleteBtn}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {section === 'favourites' && (
            <section className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                {t.favourites}
              </h1>
              {favouriteItems.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#082644] border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {t.favEmpty}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate({ view: 'home' })}
                    className="mt-4 rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 text-sm font-semibold px-4 py-2"
                  >
                    {t.browseSoftware}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {favouriteItems.map((item) => (
                    <SoftwareCard
                      key={item.id}
                      lang={lang}
                      item={item}
                      isFavourite={true}
                      onToggleFavourite={onToggleFavourite}
                      onOpenDetail={(softwareId) => onNavigate({ view: 'detail', softwareId })}
                      onDownloadClick={onDownloadClick}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {section === 'history' && (
            <section className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6">
              <div className="flex items-center justify-between gap-4 mb-5">
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                  {t.history}
                </h1>
                {myDownloads.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t.clearHistory}
                  </button>
                )}
              </div>

              {myDownloads.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  {t.historyEmpty}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 text-left">
                      <tr>
                        <th className="pb-2.5 pr-4 font-semibold">{t.software}</th>
                        <th className="pb-2.5 pr-4 font-semibold">{t.platform}</th>
                        <th className="pb-2.5 font-semibold text-right">{t.date}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {myDownloads.map((rec) => (
                        <tr key={rec.id}>
                          <td className="py-3 pr-4">
                            <button
                              type="button"
                              onClick={() => onNavigate({ view: 'detail', softwareId: rec.softwareId })}
                              className="font-medium text-slate-900 dark:text-slate-100 hover:text-sky-600 dark:hover:text-sky-400"
                            >
                              {rec.softwareName}
                            </button>
                          </td>
                          <td className="py-3 pr-4 text-slate-600 dark:text-slate-400">{rec.platform}</td>
                          <td className="py-3 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                            {formatDateTime(rec.downloadedAt, lang)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {section === 'requests' && (
            <div className="space-y-6">
              <section className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6">
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                  {t.requestTitle}
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {lang === 'bn'
                    ? 'কোনো প্রয়োজনীয় ওপেন-সোর্স অ্যাপ খুঁজে পাচ্ছেন না? অফিসিয়াল ওয়েবসাইট জমা দিন, অ্যাডমিন পর্যালোচনা করবেন।'
                    : 'Missing a useful open-source app? Submit the official website and our admins will review it.'}
                </p>

                {reqSaved && (
                  <div className="mt-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
                    {lang === 'bn'
                      ? 'রিকোয়েস্ট জমা হয়েছে! নিচে স্ট্যাটাস দেখতে পারবেন।'
                      : 'Request submitted! You can track its status below.'}
                  </div>
                )}

                <form onSubmit={handleRequestSubmit} className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      required
                      placeholder="Software Name (e.g. HandBrake)"
                      value={reqName}
                      onChange={(e) => setReqName(e.target.value)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                    />
                    <select
                      aria-label="Platform"
                      value={reqPlatform}
                      onChange={(e) => setReqPlatform(e.target.value as Platform)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value="Windows">Windows</option>
                      <option value="Android">Android</option>
                      <option value="Mac">Mac</option>
                      <option value="Linux">Linux</option>
                    </select>
                  </div>
                  <input
                    type="url"
                    placeholder="Official Developer Website (https://...)"
                    value={reqUrl}
                    onChange={(e) => setReqUrl(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                  <textarea
                    rows={3}
                    placeholder="Why should it be added?"
                    value={reqReason}
                    onChange={(e) => setReqReason(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-semibold text-sm px-5 py-2.5"
                  >
                    {t.submitRequest}
                  </button>
                </form>
              </section>

              <section className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50 mb-4">
                  {t.yourRequests}
                </h2>
                {myRequests.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {lang === 'bn' ? 'এখনও কোনো রিকোয়েস্ট নেই।' : 'No requests yet.'}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {myRequests.map((r) => (
                      <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {r.softwareName} · <span className="font-normal text-slate-500">{r.platform}</span>
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{r.reason || 'Submitted'}</p>
                        </div>
                        <span
                          className={`text-xs font-semibold capitalize ${
                            r.status === 'approved'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : r.status === 'declined'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
