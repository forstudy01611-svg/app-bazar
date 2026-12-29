import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  CornerDownRight,
  ExternalLink,
  Globe,
  GraduationCap,
  Heart,
  LogIn,
  MessageSquare,
  Newspaper,
  Send,
  Trash2,
} from 'lucide-react';
import { formatDate, formatDateTime, isSafeUrl, sanitizeExternalUrl } from '../lib/crypto';
import { Language, TRANSLATIONS } from '../lib/i18n';
import { AppPage, ContactMessage, ContentEntry, ContentType, SiteSettings, UserAccount } from '../types';
import { Logo } from './Logo';

interface ContentListPageProps {
  lang: Language;
  type: Exclude<ContentType, 'about'>;
  entries: ContentEntry[];
}

export function ContentListPage({ lang, type, entries }: ContentListPageProps) {
  const t = TRANSLATIONS[lang].content;
  const [selected, setSelected] = useState<ContentEntry | null>(null);
  const filtered = entries.filter((e) => e.type === type);

  const meta = {
    ebook: {
      title: t.ebooksTitle,
      subtitle: t.ebooksSub,
      icon: <BookOpen className="h-6 w-6 text-sky-600 dark:text-sky-400" />,
      actionLabel: t.openBook,
    },
    course: {
      title: t.coursesTitle,
      subtitle: t.coursesSub,
      icon: <GraduationCap className="h-6 w-6 text-sky-600 dark:text-sky-400" />,
      actionLabel: t.goCourse,
    },
    blog: {
      title: t.blogTitle,
      subtitle: t.blogSub,
      icon: <Newspaper className="h-6 w-6 text-sky-600 dark:text-sky-400" />,
      actionLabel: t.readSource,
    },
  }[type];

  if (selected) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <button
          type="button"
          onClick={() => setSelected(null)}
          className="text-sm font-medium text-sky-600 dark:text-sky-400 hover:underline mb-6"
        >
          ← {t.backTo} {meta.title}
        </button>

        <article className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 overflow-hidden">
          {selected.coverUrl && isSafeUrl(selected.coverUrl) && (
            <img
              src={selected.coverUrl}
              alt={selected.title}
              referrerPolicy="no-referrer"
              className="w-full h-64 object-cover"
            />
          )}
          <div className="p-6 sm:p-8 space-y-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              <span>{selected.author}</span>
              <span aria-hidden="true"> · </span>
              <span>{formatDate(selected.publishedAt)}</span>
              {selected.metaLabel && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>{selected.metaLabel}</span>
                </>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
              {selected.title}
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {selected.body}
            </p>
            {selected.externalUrl && (
              <div className="pt-4">
                <a
                  href={sanitizeExternalUrl(selected.externalUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm px-5 py-2.5 transition-colors"
                >
                  <span>{meta.actionLabel}</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            )}
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="pb-6 border-b border-slate-200 dark:border-slate-800/80">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 flex items-center gap-3">
          {meta.icon}
          <span>{meta.title}</span>
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          {meta.subtitle}
        </p>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-12 text-center text-sm text-slate-500 dark:text-slate-400">
          {t.empty}
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="flex flex-col rounded-xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 overflow-hidden hover:border-sky-500/50 transition-colors"
            >
              {entry.coverUrl && isSafeUrl(entry.coverUrl) && (
                <div className="aspect-[4/3] bg-slate-900 overflow-hidden">
                  <img
                    src={entry.coverUrl}
                    alt={entry.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {entry.metaLabel || formatDate(entry.publishedAt)}
                  </p>
                  <h2 className="mt-1.5 font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                    {entry.title}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {entry.summary}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSelected(entry)}
                    className="flex-1 rounded-lg bg-slate-900 dark:bg-sky-500/15 hover:bg-slate-800 dark:hover:bg-sky-500/25 text-white dark:text-sky-300 text-xs font-semibold py-2.5 px-3 transition-colors"
                  >
                    {t.readDetails}
                  </button>
                  {entry.externalUrl && (
                    <a
                      href={sanitizeExternalUrl(entry.externalUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-500 text-xs font-medium py-2.5 px-3"
                      aria-label={meta.actionLabel}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function AboutPage({
  lang,
  aboutEntry,
  settings,
  onNavigate,
}: {
  lang: Language;
  aboutEntry?: ContentEntry;
  settings: SiteSettings;
  onNavigate: (page: AppPage) => void;
}) {
  const tc = TRANSLATIONS[lang].content;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 overflow-hidden">
        {aboutEntry?.coverUrl && isSafeUrl(aboutEntry.coverUrl) && (
          <img
            src={aboutEntry.coverUrl}
            alt="About App Bazar"
            referrerPolicy="no-referrer"
            className="w-full h-56 object-cover"
          />
        )}
        <div className="p-6 sm:p-10 space-y-5">
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-slate-50">
            {lang === 'bn' ? `${settings.brandName} সম্পর্কে` : aboutEntry?.title || `About Us — ${settings.brandName}`}
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 font-medium">
            {aboutEntry?.summary || settings.footerAbout}
          </p>
          <div className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {aboutEntry?.body || settings.footerAbout}
          </div>
          <div className="pt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'contact' })}
              className="rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm px-5 py-2.5 transition-colors"
            >
              {tc.contactTitle}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom CTA: Visit webkino.site / webkino.site ঘুরে আসুন */}
      <div className="rounded-2xl bg-gradient-to-r from-[#084070] to-[#05192D] border border-sky-500/30 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-white">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
            <Globe className="h-5 w-5 text-sky-400" />
          </div>
          <div>
            <p className="font-display text-lg font-bold">{tc.visitWebkino}</p>
            <p className="text-xs sm:text-sm text-slate-300">
              {lang === 'bn'
                ? 'আরও ওয়েব টুলস, টেমপ্লেট ও সার্ভিস দেখতে ভিজিট করুন webkino.site'
                : 'Explore more templates, tools & web services at webkino.site'}
            </p>
          </div>
        </div>
        <a
          href="https://webkino.site"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm px-5 py-2.5 shrink-0 transition-colors"
        >
          <span>{tc.visitWebkino}</span>
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}

export function AdvertisePage({
  lang,
  settings,
  onNavigate,
}: {
  lang: Language;
  settings: SiteSettings;
  onNavigate: (page: AppPage) => void;
}) {
  const t = TRANSLATIONS[lang].content;
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6 sm:p-10 space-y-5">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-slate-50">
          {t.advertiseTitle} {settings.brandName}
        </h1>
        <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
          {settings.advertiseText}
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => onNavigate({ view: 'contact' })}
            className="rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-semibold text-sm px-5 py-2.5"
          >
            {t.sponsorCta}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ContactPage({
  lang,
  comments = [],
  likedIds = [],
  settings,
  currentUser,
  onSubmitMessage,
  onSubmitReply,
  onDeleteMessage,
  onToggleLike,
  onNavigate,
}: {
  lang: Language;
  comments?: ContactMessage[];
  likedIds?: string[];
  settings?: SiteSettings;
  currentUser?: UserAccount | null;
  onSubmitMessage: (msg: {
    name: string;
    email: string;
    subject: string;
    message: string;
    authorRole?: 'admin' | 'customer' | 'visitor';
    authorUserId?: string;
  }) => void;
  onSubmitReply?: (
    parentMessageId: string,
    reply: {
      authorName: string;
      authorUserId?: string;
      authorRole: 'admin' | 'customer' | 'visitor';
      mentionName?: string;
      message: string;
    }
  ) => void;
  onDeleteMessage?: (messageId: string) => void;
  onToggleLike?: (messageId: string) => void;
  onNavigate?: (page: AppPage) => void;
}) {
  const t = TRANSLATIONS[lang].content;
  const isAdmin = currentUser?.role === 'admin';
  const autoAuthorName = isAdmin
    ? 'App Bazar Admin'
    : currentUser
    ? currentUser.loginId || currentUser.name
    : '';

  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [signInPrompt, setSignInPrompt] = useState(false);

  // Inline reply state
  const [replyingTo, setReplyingTo] = useState<{ commentId: string; mentionName: string } | null>(
    null
  );
  const [replyText, setReplyText] = useState('');
  const [replySignInPrompt, setReplySignInPrompt] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(false);
    setError('');

    if (!currentUser) {
      setSignInPrompt(true);
      return;
    }

    setSignInPrompt(false);
    if (message.trim().length < 2) {
      setError(
        lang === 'bn'
          ? 'অনুগ্রহ করে আপনার মেসেজ লিখুন।'
          : 'Please write your feedback message.'
      );
      return;
    }

    onSubmitMessage({
      name: autoAuthorName,
      email: isAdmin ? 'admin@appbazar.local' : currentUser.email,
      subject: 'User Feedback',
      message: message.trim(),
      authorRole: isAdmin ? 'admin' : 'customer',
      authorUserId: currentUser.id,
    });
    setMessage('');
    setSubmitted(true);
  };

  const handleReplySubmit = (e: React.FormEvent, commentId: string, mentionName: string) => {
    e.preventDefault();
    if (!currentUser) {
      setReplySignInPrompt(true);
      return;
    }
    if (!onSubmitReply) return;
    const cleanMsg = replyText.trim();
    if (!cleanMsg) return;

    setReplySignInPrompt(false);
    onSubmitReply(commentId, {
      authorName: autoAuthorName,
      authorUserId: currentUser.id,
      authorRole: isAdmin ? 'admin' : 'customer',
      mentionName,
      message: cleanMsg,
    });
    setReplyText('');
    setReplyingTo(null);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-2">
          <MessageSquare className="h-6 w-6 text-sky-600 dark:text-sky-400" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
            {t.contactTitle}
          </h1>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-5">{t.contactSub}</p>

        {currentUser && (
          <p className="mb-4 text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.postingAs}:{' '}
            <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
              {autoAuthorName}
            </span>
          </p>
        )}

        {submitted && (
          <div className="mb-5 flex items-center gap-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{t.messageSent}</span>
          </div>
        )}

        {signInPrompt && !currentUser && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-500/12 border border-amber-500/35 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
            <span className="font-medium">{t.signInRequired}</span>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ view: 'auth' })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs px-3.5 py-1.5 transition-colors shrink-0"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{t.signInNow}</span>
              </button>
            )}
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-lg bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="feedback-message"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {t.message}
            </label>
            <textarea
              id="feedback-message"
              rows={4}
              maxLength={2000}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (error) setError('');
              }}
              placeholder={lang === 'bn' ? 'আপনার মতামত বা মেসেজ লিখুন...' : 'Write a comment or feedback...'}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm px-6 py-2.5 transition-colors"
          >
            <Send className="h-4 w-4" />
            <span>{t.sendMessage}</span>
          </button>
        </form>
      </div>

      {/* Facebook-style Community Feedback Comment Box with Love Icon, Delete (Owner/Admin), Replies & @Mentions */}
      <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
            {t.commentsHeading} ({comments.length})
          </h2>
        </div>

        {comments.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
            {t.noCommentsYet}
          </p>
        ) : (
          <div className="space-y-5">
            {comments.map((c) => {
              const isCommentAdmin = c.authorRole === 'admin';
              const initial = (c.name || 'U').trim().charAt(0).toUpperCase();
              const replies = c.replies || [];
              const likeCount = c.likesCount ?? 0;
              const isLiked = likedIds.includes(c.id);
              const canDelete = Boolean(
                onDeleteMessage &&
                  (isAdmin || (currentUser && c.authorUserId && c.authorUserId === currentUser.id))
              );

              return (
                <div key={c.id} className="space-y-3">
                  {/* Top-level Comment */}
                  <div className="flex items-start gap-3">
                    {isCommentAdmin ? (
                      <div className="h-9 w-9 rounded-full overflow-hidden border border-sky-500/40 bg-white dark:bg-[#05192D] flex items-center justify-center shrink-0">
                        <Logo
                          brandName={settings?.brandName || 'App Bazar'}
                          logoUrl={settings?.logoUrl}
                          size="sm"
                        />
                      </div>
                    ) : (
                      <div className="h-9 w-9 rounded-full bg-sky-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                        {initial}
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="inline-block max-w-full rounded-2xl bg-slate-100 dark:bg-[#05192D] px-4 py-2.5 border border-slate-200/70 dark:border-slate-700/70">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {isCommentAdmin ? t.adminBadge : c.name}
                          </p>
                          {isCommentAdmin && (
                            <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400">
                              ✓ Official
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5 whitespace-pre-line break-words">
                          {c.message}
                        </p>
                      </div>

                      <div className="mt-1.5 ml-2 flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
                        {/* Love / Like icon button with count */}
                        <button
                          type="button"
                          onClick={() => onToggleLike && onToggleLike(c.id)}
                          aria-label={`${t.loveLabel} (${likeCount})`}
                          aria-pressed={isLiked}
                          className={`inline-flex items-center gap-1 font-semibold transition-colors ${
                            isLiked
                              ? 'text-rose-500'
                              : 'text-slate-500 dark:text-slate-400 hover:text-rose-500'
                          }`}
                        >
                          <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                          <span className="tabular-nums">{likeCount}</span>
                        </button>

                        {/* Reply button */}
                        <button
                          type="button"
                          onClick={() => {
                            setReplySignInPrompt(false);
                            setReplyingTo({
                              commentId: c.id,
                              mentionName: isCommentAdmin ? t.adminBadge : c.name,
                            });
                          }}
                          className="font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                        >
                          {t.replyBtn}
                        </button>

                        {/* Delete button — only shown for the comment author or Admin */}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteMessage?.(c.id)}
                            aria-label={`${t.deleteBtn} feedback from ${c.name}`}
                            className="inline-flex items-center gap-1 font-semibold text-rose-500 hover:underline"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>{t.deleteBtn}</span>
                          </button>
                        )}

                        <span>{formatDateTime(c.createdAt, lang)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Nested Replies */}
                  {replies.length > 0 && (
                    <div className="ml-8 sm:ml-11 pl-3 border-l border-slate-200 dark:border-slate-700/80 space-y-3">
                      {replies.map((r) => {
                        const isReplyAdmin = r.authorRole === 'admin';
                        const rInit = (r.authorName || 'U').trim().charAt(0).toUpperCase();
                        return (
                          <div key={r.id} className="flex items-start gap-2.5">
                            {isReplyAdmin ? (
                              <div className="h-8 w-8 rounded-full overflow-hidden border border-sky-500/40 bg-white dark:bg-[#05192D] flex items-center justify-center shrink-0">
                                {settings?.logoUrl ? (
                                  <img
                                    src={settings.logoUrl}
                                    alt={t.adminBadge}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <span className="text-xs font-bold text-sky-600">AB</span>
                                )}
                              </div>
                            ) : (
                              <div className="h-8 w-8 rounded-full bg-slate-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                                {rInit}
                              </div>
                            )}

                            <div className="flex-1 min-w-0">
                              <div
                                className={`inline-block max-w-full rounded-2xl px-3.5 py-2 border ${
                                  isReplyAdmin
                                    ? 'bg-sky-500/10 border-sky-500/30 dark:bg-sky-500/15'
                                    : 'bg-slate-100 dark:bg-[#05192D] border-slate-200/70 dark:border-slate-700/70'
                                }`}
                              >
                                <p className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                                  <span>{isReplyAdmin ? t.adminBadge : r.authorName}</span>
                                  {isReplyAdmin && (
                                    <span className="text-[10px] text-sky-600 dark:text-sky-400">
                                      · App Bazar
                                    </span>
                                  )}
                                </p>
                                <p className="text-sm text-slate-700 dark:text-slate-200 mt-0.5 whitespace-pre-line break-words">
                                  {r.mentionName && (
                                    <span className="font-semibold text-sky-600 dark:text-sky-400 mr-1.5">
                                      @{r.mentionName}
                                    </span>
                                  )}
                                  {r.message}
                                </p>
                              </div>
                              <div className="mt-1 ml-2 flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReplySignInPrompt(false);
                                    setReplyingTo({
                                      commentId: c.id,
                                      mentionName: isReplyAdmin ? t.adminBadge : r.authorName,
                                    });
                                  }}
                                  className="font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                                >
                                  {t.replyBtn}
                                </button>
                                <span>{formatDateTime(r.createdAt, lang)}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Inline Reply Composer (No Name Box — Auto User ID) */}
                  {replyingTo?.commentId === c.id && (
                    <form
                      onSubmit={(e) => handleReplySubmit(e, c.id, replyingTo.mentionName)}
                      noValidate
                      className="ml-8 sm:ml-11 rounded-xl bg-slate-50 dark:bg-[#05192D] border border-slate-200 dark:border-slate-700 p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <CornerDownRight className="h-3.5 w-3.5 text-sky-500" />
                          <span>
                            {lang === 'bn' ? 'মেনশন:' : 'Replying to'}{' '}
                            <strong className="text-sky-600 dark:text-sky-400">
                              @{replyingTo.mentionName}
                            </strong>
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setReplyingTo(null)}
                          className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          Cancel
                        </button>
                      </div>

                      {replySignInPrompt && !currentUser && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-500/12 border border-amber-500/35 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                          <span>{t.signInRequired}</span>
                          {onNavigate && (
                            <button
                              type="button"
                              onClick={() => onNavigate({ view: 'auth' })}
                              className="rounded-md bg-sky-600 text-white font-semibold px-2.5 py-1 text-[11px]"
                            >
                              {t.signInNow}
                            </button>
                          )}
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          autoFocus
                          maxLength={1000}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder={t.replyPlaceholder}
                          className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#082644] px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs px-3.5 py-2 shrink-0"
                        >
                          {t.postReply}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
