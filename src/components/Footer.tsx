import { sanitizeExternalUrl } from '../lib/crypto';
import { Language, TRANSLATIONS } from '../lib/i18n';
import { AppPage, SiteSettings } from '../types';
import { Logo } from './Logo';

interface FooterProps {
  settings: SiteSettings;
  lang: Language;
  onNavigate: (page: AppPage) => void;
}

export function FacebookIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#1877F2" />
      <path
        d="M15.12 13.06l.48-3.13h-3V7.9c0-.86.42-1.69 1.77-1.69h1.37V3.55s-1.24-.21-2.43-.21c-2.48 0-4.1 1.5-4.1 4.22v2.37H6.45v3.13h2.76V22h3.39v-8.94h2.52z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function InstagramIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FD5949" />
          <stop offset="50%" stopColor="#D6249F" />
          <stop offset="100%" stopColor="#285AEB" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#ig-grad)" />
      <circle cx="12" cy="12" r="4.2" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
      <circle cx="17.2" cy="6.8" r="1.15" fill="#FFFFFF" />
    </svg>
  );
}

export function XIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#0F1419" />
      <path
        d="M16.95 5.5h2.2l-4.8 5.49 5.65 7.51h-4.43l-3.47-4.53-3.97 4.53H5.93l5.13-5.87L5.64 5.5h4.54l3.13 4.14L16.95 5.5zm-.77 11.68h1.22L9.53 6.75H8.22l7.96 10.43z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function WhatsAppOfficialIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#25D366" />
      <path
        d="M17.23 14.37c-.28-.14-1.66-.82-1.92-.91-.26-.1-.45-.14-.64.14-.19.28-.73.91-.9 1.1-.16.19-.33.21-.61.07-.28-.14-1.19-.44-2.27-1.4-.84-.75-1.41-1.67-1.57-1.95-.17-.28-.02-.43.12-.57.13-.13.28-.33.42-.49.14-.16.19-.28.28-.47.09-.19.05-.35-.02-.49-.07-.14-.64-1.54-.88-2.1-.23-.55-.47-.48-.64-.49h-.54c-.19 0-.49.07-.75.35-.26.28-.99.97-.99 2.36s1.01 2.74 1.15 2.93c.14.19 1.99 3.04 4.83 4.26.68.29 1.21.47 1.62.6.68.22 1.3.19 1.79.11.55-.08 1.66-.68 1.89-1.33.23-.65.23-1.21.16-1.33-.07-.12-.26-.19-.54-.33z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function TelegramOfficialIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#26A5E4" />
      <path
        d="M17.34 7.36l-1.9 8.96c-.14.63-.52.78-1.05.49l-2.9-2.14-1.4 1.35c-.16.16-.29.29-.59.29l.21-2.96 5.39-4.87c.23-.21-.05-.32-.36-.12l-6.66 4.19-2.87-.9c-.62-.19-.63-.62.13-.92l11.21-4.32c.52-.19.97.12.77.95z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function Footer({ settings, lang, onNavigate }: FooterProps) {
  const t = TRANSLATIONS[lang].footer;
  const tn = TRANSLATIONS[lang].nav;

  const officialSocials = [
    {
      label: 'Facebook',
      url: settings.socialLinks.facebook || 'https://facebook.com',
      icon: <FacebookIcon className="h-5 w-5 shrink-0" />,
    },
    {
      label: 'Instagram',
      url: settings.socialLinks.instagram || 'https://instagram.com',
      icon: <InstagramIcon className="h-5 w-5 shrink-0" />,
    },
    {
      label: 'X',
      url: settings.socialLinks.twitter || 'https://x.com',
      icon: <XIcon className="h-5 w-5 shrink-0" />,
    },
    {
      label: 'WhatsApp',
      url: settings.socialLinks.whatsapp || 'https://wa.me/8801993438786',
      icon: <WhatsAppOfficialIcon className="h-5 w-5 shrink-0" />,
    },
    {
      label: 'Telegram',
      url: settings.socialLinks.telegram || 'https://t.me',
      icon: <TelegramOfficialIcon className="h-5 w-5 shrink-0" />,
    },
  ].filter((s) => s.url && s.url.trim().length > 0);

  return (
    <footer className="mt-16 border-t border-slate-200 dark:border-neutral-800 bg-white text-slate-900 dark:bg-black dark:text-white transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'home' })}
              className="focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-lg"
            >
              <Logo brandName={settings.brandName} logoUrl={settings.logoUrl} size="sm" />
            </button>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-neutral-300 max-w-md">
              {settings.footerAbout}
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              {t.directory}
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-neutral-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'category', platform: 'Windows' })}
                  className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                >
                  {tn.windows}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'category', platform: 'Android' })}
                  className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                >
                  {tn.android}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'category', platform: 'Mac' })}
                  className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                >
                  {tn.mac}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'category', platform: 'Linux' })}
                  className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                >
                  {tn.linux}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              {t.company}
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-neutral-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'about' })}
                  className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                >
                  {tn.about}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'contact' })}
                  className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                >
                  {tn.contact}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'advertise' })}
                  className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                >
                  {t.advertise}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              {t.community}
            </h3>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {officialSocials.map((s) => (
                <a
                  key={s.label}
                  href={sanitizeExternalUrl(s.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  title={s.label}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-neutral-100 hover:border-sky-500 transition-colors"
                >
                  {s.icon}
                  <span>{s.label}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom-left color-mode-aware bar (White in Light Mode, Black in Dark Mode) */}
        <div className="mt-10 pt-6 border-t border-slate-200 dark:border-neutral-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white text-slate-900 dark:bg-black dark:text-white px-4 py-2.5 shadow-sm">
            <p className="font-semibold">{settings.copyrightText}</p>
            <p className="text-[11px] text-slate-600 dark:text-neutral-400 mt-0.5">{t.tagline}</p>
          </div>
          <div className="flex items-center gap-3">
            {officialSocials.map((s) => (
              <a
                key={`bottom-${s.label}`}
                href={sanitizeExternalUrl(s.url)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                title={s.label}
                className="hover:scale-110 transition-transform"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
