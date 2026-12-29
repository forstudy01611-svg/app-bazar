import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import { generateId, hashPassword, randomSalt } from '../lib/crypto';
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

export function AuthPage({ lang, users, onSignIn, onCreateUser, onNavigate }: AuthPageProps) {
  const t = TRANSLATIONS[lang].auth;
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const normalizedEmail = normalizeLoginToEmail(identifier);
      if (!normalizedEmail || !password) {
        setError('Please enter your ID or email and password.');
        setSubmitting(false);
        return;
      }

      if (mode === 'signin') {
        const match = users.find(
          (u) =>
            u.email.toLowerCase() === normalizedEmail ||
            u.loginId.toLowerCase() === identifier.trim().toLowerCase()
        );
        if (!match) {
          setError('No account found with that ID or email.');
          setSubmitting(false);
          return;
        }
        if (match.blocked) {
          setError('This account has been blocked by an administrator.');
          setSubmitting(false);
          return;
        }
        const computed = await hashPassword(password, match.passwordSalt);
        if (computed !== match.passwordHash) {
          setError('Incorrect password. Please try again.');
          setSubmitting(false);
          return;
        }
        onSignIn(match);
      } else {
        // Every new self-signup MUST be a customer
        if (name.trim().length < 2) {
          setError('Please enter your full name.');
          setSubmitting(false);
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setSubmitting(false);
          return;
        }
        const exists = users.some((u) => u.email.toLowerCase() === normalizedEmail);
        if (exists) {
          setError('An account with this email already exists. Please sign in.');
          setSubmitting(false);
          return;
        }

        const salt = randomSalt();
        const passwordHash = await hashPassword(password, salt);
        const newUser: UserAccount = {
          id: generateId('usr'),
          loginId: normalizedEmail,
          email: normalizedEmail,
          name: name.trim(),
          role: 'customer',
          blocked: false,
          mustChangePassword: false,
          passwordHash,
          passwordSalt: salt,
          favourites: [],
          createdAt: new Date().toISOString(),
          authProvider: 'password',
        };
        onCreateUser(newUser);
        onSignIn(newUser);
      }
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
                placeholder="Your name"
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
              placeholder={mode === 'signin' ? 'sazzad or you@email.com' : 'you@email.com'}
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
      </div>
    </div>
  );
}
