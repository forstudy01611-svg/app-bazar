import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import { hashPassword } from '../lib/crypto';
import {
  signInWithEmailPasswordFirebase,
  signInWithGooglePopup,
  signOutFirebase,
  signUpWithEmailPasswordFirebase,
  syncUserProfileOnAuth,
} from '../lib/firebase';
import { Language, TRANSLATIONS } from '../lib/i18n';
import { normalizeLoginToEmail } from '../lib/store';
import { AppPage, UserAccount } from '../types';

interface AuthPageProps {
  lang: Language;
  users: UserAccount[];
  onSignIn: (user: UserAccount) => void;
  onCreateUser: (user: UserAccount) => void;
  onNavigate: (page: AppPage) => void;
}

function formatFirebaseAuthError(err: unknown, lang: Language): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
    return lang === 'bn' ? 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।' : 'Invalid email or password.';
  }
  if (code === 'auth/user-not-found') {
    return lang === 'bn'
      ? 'এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি।'
      : 'No account found with this email.';
  }
  if (code === 'auth/email-already-in-use') {
    return lang === 'bn'
      ? 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে। অনুগ্রহ করে সাইন ইন করুন।'
      : 'An account with this email already exists. Please sign in.';
  }
  if (code === 'auth/weak-password') {
    return lang === 'bn'
      ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
      : 'Password must be at least 6 characters.';
  }
  if (code === 'auth/invalid-email') {
    return lang === 'bn'
      ? 'সঠিক ইমেইল ঠিকানা লিখুন।'
      : 'Please enter a valid email address.';
  }
  if (code === 'auth/operation-not-allowed') {
    return lang === 'bn'
      ? 'Firebase Console → Authentication → Sign-in method থেকে এই সাইন-ইন পদ্ধতি চালু করুন।'
      : 'Enable this sign-in provider in Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/unauthorized-domain') {
    return lang === 'bn'
      ? `Firebase Console → Authentication → Settings → Authorized domains-এ "${host}" যোগ করুন।`
      : `Add "${host}" to Authorized domains in Firebase Console → Authentication → Settings.`;
  }
  if (code === 'auth/popup-closed-by-user') {
    return lang === 'bn'
      ? 'গুগল সাইন-ইন পপআপ বন্ধ করা হয়েছে।'
      : 'Google sign-in popup was closed.';
  }
  if (code === 'auth/popup-blocked') {
    return lang === 'bn'
      ? 'ব্রাউজার পপআপ ব্লক করেছে; অনুগ্রহ করে পপআপ অনুমতি দিন।'
      : 'Popup was blocked by your browser. Please allow popups.';
  }
  if (code === 'auth/too-many-requests') {
    return lang === 'bn'
      ? 'অনেকবার চেষ্টা করা হয়েছে, কিছুক্ষণ পর আবার চেষ্টা করুন।'
      : 'Too many attempts. Please try again later.';
  }

  return err instanceof Error && err.message
    ? err.message
    : lang === 'bn'
    ? 'সাইন ইন করা যায়নি। আবার চেষ্টা করুন।'
    : 'Authentication failed. Please try again.';
}

export function AuthPage({ lang, users, onSignIn, onCreateUser, onNavigate }: AuthPageProps) {
  const t = TRANSLATIONS[lang].auth;
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const mergeAndSignIn = (synced: UserAccount) => {
    const existing = users.find((u) => u.id === synced.id);
    const merged: UserAccount = existing
      ? {
          ...existing,
          ...synced,
          name: existing.name || synced.name,
          favourites:
            existing.favourites && existing.favourites.length > 0
              ? existing.favourites
              : synced.favourites,
          blocked: existing.blocked,
          role: existing.role,
        }
      : synced;
    onCreateUser(merged);
    onSignIn(merged);
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setSubmitting(true);
    try {
      const cred = await signInWithGooglePopup();
      const synced = await syncUserProfileOnAuth(cred.user);
      const existing = users.find((u) => u.id === synced.id);
      if (existing?.blocked) {
        await signOutFirebase().catch(() => {});
        setError(
          lang === 'bn'
            ? 'অ্যাডমিন দ্বারা এই অ্যাকাউন্টটি ব্লক করা হয়েছে।'
            : 'This account has been blocked by an administrator.'
        );
        return;
      }
      mergeAndSignIn(synced);
    } catch (err) {
      setError(formatFirebaseAuthError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const rawId = identifier.trim();
      const normalizedEmail = normalizeLoginToEmail(rawId);
      if (!normalizedEmail || !password) {
        setError(
          lang === 'bn'
            ? 'অনুগ্রহ করে আপনার আইডি বা ইমেইল এবং পাসওয়ার্ড দিন।'
            : 'Please enter your ID or email and password.'
        );
        return;
      }

      if (mode === 'signin') {
        const match = users.find(
          (u) =>
            u.email.toLowerCase() === normalizedEmail ||
            u.loginId.toLowerCase() === rawId.toLowerCase()
        );

        // Local admin / sub-admin / legacy local password account check first
        if (match && match.passwordHash && match.passwordSalt) {
          if (match.blocked) {
            setError(
              lang === 'bn'
                ? 'অ্যাডমিন দ্বারা এই অ্যাকাউন্টটি ব্লক করা হয়েছে।'
                : 'This account has been blocked by an administrator.'
            );
            return;
          }
          const computed = await hashPassword(password, match.passwordSalt);
          if (computed === match.passwordHash) {
            onSignIn(match);
            return;
          }
          if (match.role === 'admin' || !rawId.includes('@')) {
            setError(
              lang === 'bn'
                ? 'পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।'
                : 'Incorrect password. Please try again.'
            );
            return;
          }
        }

        if (!rawId.includes('@')) {
          setError(
            lang === 'bn'
              ? 'এই আইডি বা ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি।'
              : 'No account found with that ID or email.'
          );
          return;
        }

        // Authenticate customer via Firebase Auth
        const cred = await signInWithEmailPasswordFirebase(normalizedEmail, password);
        const synced = await syncUserProfileOnAuth(cred.user);
        const existingByUid = users.find((u) => u.id === synced.id);
        if (existingByUid?.blocked) {
          await signOutFirebase().catch(() => {});
          setError(
            lang === 'bn'
              ? 'অ্যাডমিন দ্বারা এই অ্যাকাউন্টটি ব্লক করা হয়েছে।'
              : 'This account has been blocked by an administrator.'
          );
          return;
        }
        mergeAndSignIn(synced);
      } else {
        // Every new self-signup MUST be a customer via Firebase Auth
        if (name.trim().length < 2) {
          setError(
            lang === 'bn'
              ? 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।'
              : 'Please enter your full name.'
          );
          return;
        }
        if (password.length < 6) {
          setError(
            lang === 'bn'
              ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
              : 'Password must be at least 6 characters.'
          );
          return;
        }

        const cred = await signUpWithEmailPasswordFirebase(normalizedEmail, password, name.trim());
        const synced = await syncUserProfileOnAuth(cred.user);
        mergeAndSignIn({ ...synced, name: name.trim() });
      }
    } catch (err) {
      setError(formatFirebaseAuthError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-12">
      <button
        type="button"
        onClick={() => onNavigate({ view: 'home' })}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t.backHome}</span>
      </button>

      <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xl shadow-slate-900/5 dark:shadow-black/30">
        <div className="text-center mb-6">
          <div className="mx-auto h-11 w-11 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center mb-3">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            {mode === 'signin' ? t.signInTitle : t.signUpTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {mode === 'signin' ? t.signInSub : t.signUpSub}
          </p>
        </div>

        {/* Mode toggle */}
        <div className="grid grid-cols-2 p-1 rounded-lg bg-slate-100 dark:bg-[#05192D] border border-slate-200/80 dark:border-slate-800 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
            }}
            className={`py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'signin'
                ? 'bg-white dark:bg-[#0C3359] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {t.signInTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'signup'
                ? 'bg-white dark:bg-[#0C3359] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {t.signUpTab}
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.fullName}
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lang === 'bn' ? 'আপনার নাম' : 'Your name'}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-id" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {mode === 'signin' ? t.userIdOrEmail : t.email}
            </label>
            <input
              id="auth-id"
              type={mode === 'signup' ? 'email' : 'text'}
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={mode === 'signin' ? 'User ID or you@email.com' : 'you@email.com'}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.password}
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] pl-3.5 pr-10 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm py-2.5 px-4 transition-colors disabled:opacity-60"
          >
            {submitting ? '...' : mode === 'signin' ? t.signInBtn : t.createBtn}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700/80" />
          <span>{t.or}</span>
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700/80" />
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogleSignIn}
          className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#05192D] hover:border-sky-500 text-slate-800 dark:text-slate-100 font-semibold text-sm py-2.5 px-4 transition-colors disabled:opacity-60"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
            />
            <path
              fill="#34A853"
              d="M3.6 7.5l3.2 2.4C7.7 7.6 9.7 6.2 12 6.2c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 8.2 2.5 4.9 4.7 3.6 7.5z"
            />
            <path
              fill="#FBBC05"
              d="M12 21.5c2.6 0 4.8-.9 6.4-2.4l-3-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.4 3 4.6 5.4 8.8 5.4z"
            />
            <path
              fill="#4285F4"
              d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.1 2.5-2.1 3.2l3 2.4c1.8-1.6 2.7-4 2.7-7.9z"
            />
          </svg>
          <span>{t.googleBtn}</span>
        </button>
      </div>
    </div>
  );
}
