import { useMemo, useState } from 'react';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { formatDateTime } from '../lib/crypto';
import { getCategoryName, Language, TRANSLATIONS } from '../lib/i18n';
import { AppPage, CategoryItem, SiteSettings, SoftwareItem, UserAccount, UserNotification } from '../types';
import { Logo } from './Logo';
import { CategoryIcon, SoftwareIcon } from './SoftwareIcon';

interface HeaderProps {
  settings: SiteSettings;
  categories: CategoryItem[];
  software: SoftwareItem[];
  userNotifications?: UserNotification[];
  onMarkNotificationsRead?: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  currentUser: UserAccount | null;
  onLogout: () => void;
}

export function Header({
  settings,
  categories,
  software,
  userNotifications = [],
  onMarkNotificationsRead,
  theme,
  onToggleTheme,
  lang,
  onChangeLang,
  currentPage,
  onNavigate,
  currentUser,
  onLogout,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileCatsOpen, setMobileCatsOpen] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [navQuery, setNavQuery] = useState('');
  const t = TRANSLATIONS[lang].nav;
  const th = TRANSLATIONS[lang].hero;

  const unreadNotifCount = userNotifications.filter((n) => !n.read).length;

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.order - b.order),
    [categories]
  );

  const searchResults = useMemo(() => {
    const q = navQuery.trim().toLowerCase();
    if (!q) return [];
    return software
      .filter((item) => {
        const hay = [
          item.name,
          item.developer,
          item.shortDescription,
          item.platforms.join(' '),
          item.tags.join(' '),
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 10);
  }, [navQuery, software]);

  const go = (page: AppPage) => {
    onNavigate(page);
    setMobileOpen(false);
    setCatDropdownOpen(false);
    setSearchOpen(false);
    setNotifOpen(false);
    setNavQuery('');
  };

  const isActive = (key: string): boolean => {
    if (key === 'categories') return currentPage.view === 'category';
    if (key === 'about') return currentPage.view === 'about' || currentPage.view === 'blog';
    return currentPage.view === key;
  };

  const linkClass = (active: boolean) =>
    `relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
      active
        ? 'text-sky-600 dark:text-sky-400 after:content-[""] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-0.5 after:bg-sky-500 after:rounded-full'
        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#05192D]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-6">
        {/* Left: Logo */}
        <button
          type="button"
          onClick={() => go({ view: 'home' })}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-lg"
          aria-label={`${settings.brandName} home`}
        >
          <Logo brandName={settings.brandName} logoUrl={settings.logoUrl} />
        </button>

        {/* Center: Navigation Links (Desktop) */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="Primary navigation">
          {/* Categories with Hover Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setCatDropdownOpen(true)}
            onMouseLeave={() => setCatDropdownOpen(false)}
          >
            <button
              type="button"
              onClick={() => go({ view: 'category' })}
              aria-expanded={catDropdownOpen}
              className={`${linkClass(isActive('categories'))} inline-flex items-center gap-1`}
            >
              <span>{t.categories}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-80" />
            </button>

            {catDropdownOpen && (
              <div className="absolute left-0 top-full pt-2 w-[480px] z-50">
                <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-700 shadow-2xl shadow-black/30 p-3">
                  <div className="flex items-center justify-between px-2 pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {t.categories} ({sortedCategories.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => go({ view: 'category' })}
                      className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                    >
                      {t.allCategories}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {sortedCategories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => go({ view: 'category', categorySlug: cat.slug })}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#0C3359] hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                      >
                        <CategoryIcon iconKey={cat.iconKey} className="h-4 w-4 text-sky-500 shrink-0" />
                        <span className="truncate font-medium">{getCategoryName(cat, lang)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => go({ view: 'about' })}
            className={linkClass(isActive('about'))}
          >
            {t.about}
          </button>
          <button
            type="button"
            onClick={() => go({ view: 'contact' })}
            className={linkClass(isActive('contact'))}
          >
            {t.contact}
          </button>
        </nav>

        {/* Right: Search Icon + Language EN/BN + Theme toggle + Sign In / Account + Mobile Menu */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label={t.search}
            aria-expanded={searchOpen}
            className={`h-9 w-9 rounded-lg flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              searchOpen
                ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Search className="h-[18px] w-[18px]" />
          </button>

          <div
            className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-[#082644] border border-slate-200 dark:border-slate-700/80 p-0.5"
            role="group"
            aria-label="Language mode"
          >
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-2 py-1 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
                lang === 'en'
                  ? 'bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('bn')}
              aria-pressed={lang === 'bn'}
              className={`px-2 py-1 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
                lang === 'bn'
                  ? 'bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              BN
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>

          {/* Notification Bell Icon (red dot for unread admin/feedback replies) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={t.notificationsTitle}
              aria-expanded={notifOpen}
              className="relative h-9 w-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadNotifCount > 0 && (
                <span
                  aria-label={`${unreadNotifCount} unread notifications`}
                  className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#05192D]"
                />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-700 shadow-2xl shadow-black/30 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
                    {t.notificationsTitle} {unreadNotifCount > 0 ? `(${unreadNotifCount})` : ''}
                  </span>
                  {unreadNotifCount > 0 && onMarkNotificationsRead && (
                    <button
                      type="button"
                      onClick={onMarkNotificationsRead}
                      className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                    >
                      {t.markAllRead}
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                  {userNotifications.length === 0 ? (
                    <p className="px-4 py-6 text-xs text-center text-slate-500 dark:text-slate-400">
                      {t.noNotifications}
                    </p>
                  ) : (
                    userNotifications.slice(0, 15).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          if (onMarkNotificationsRead) onMarkNotificationsRead();
                          if (n.kind !== 'admin-alert') {
                            go({ view: 'contact' });
                          } else {
                            setNotifOpen(false);
                          }
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-[#0C3359] transition-colors ${
                          !n.read ? 'bg-sky-500/5' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {n.fromName}{' '}
                            {n.kind === 'admin-alert' ? t.adminNoticeLabel : t.repliedLabel}
                          </span>
                          {!n.read && <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />}
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 line-clamp-3">
                          “{n.replyText}”
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          {formatDateTime(n.createdAt, lang)}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {currentUser ? (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  go(
                    currentUser.role === 'admin'
                      ? { view: 'admin', section: 'overview' }
                      : { view: 'customer', section: 'profile' }
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-xs sm:text-sm px-3.5 py-2 whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                {currentUser.role === 'admin' ? (
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                ) : (
                  <UserIcon className="h-4 w-4 shrink-0" />
                )}
                <span>{currentUser.role === 'admin' ? t.adminPanel : t.dashboard}</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                aria-label={t.logout}
                title={t.logout}
                className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => go({ view: 'auth' })}
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm px-4 py-2 whitespace-nowrap shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {t.signIn}
            </button>
          )}

          {/* Hamburger button (mobile / tablet) */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden h-10 w-10 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar below Navbar */}
      {searchOpen && (
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#07213B] px-4 sm:px-6 py-3">
          <div className="max-w-3xl mx-auto relative">
            <div className="flex items-center rounded-xl bg-white dark:bg-[#05192D] border border-slate-200 dark:border-slate-700 shadow-lg focus-within:ring-2 focus-within:ring-sky-500">
              <Search className="h-4 w-4 text-slate-400 ml-3.5 shrink-0" />
              <input
                type="search"
                autoFocus
                value={navQuery}
                onChange={(e) => setNavQuery(e.target.value)}
                placeholder={th.searchPlaceholder}
                className="w-full bg-transparent px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setNavQuery('');
                  setSearchOpen(false);
                }}
                aria-label="Close search"
                className="mr-2 h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {navQuery.trim().length > 0 && (
              <div className="mt-2 rounded-xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-700 shadow-2xl max-h-80 overflow-y-auto">
                {searchResults.length === 0 ? (
                  <p className="px-4 py-4 text-sm text-slate-500 dark:text-slate-400 text-center">
                    {th.noResults} “{navQuery.trim()}”
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {searchResults.map((item) => {
                      const cat = categories.find((c) => c.id === item.categoryId);
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => go({ view: 'detail', softwareId: item.id })}
                            className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-left"
                          >
                            <SoftwareIcon
                              name={item.name}
                              iconUrl={item.iconUrl}
                              categoryId={item.categoryId}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {item.name}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {cat ? getCategoryName(cat, lang) : 'Software'} · {item.platforms.join(', ')}
                              </p>
                            </div>
                            <span className="text-xs font-medium text-sky-600 dark:text-sky-400 shrink-0">
                              {th.view}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile / Tablet slide-down menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#07213B] px-4 py-4 space-y-1 max-h-[80vh] overflow-y-auto">
          {/* Categories tap-to-expand list on Phone & Tablet */}
          <button
            type="button"
            onClick={() => setMobileCatsOpen((prev) => !prev)}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
          >
            <span>{t.categories}</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${mobileCatsOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {mobileCatsOpen && (
            <div className="pl-3 pr-1 pb-2 space-y-1">
              <button
                type="button"
                onClick={() => go({ view: 'category' })}
                className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-sky-600 dark:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800/80"
              >
                {t.allCategories}
              </button>
              {sortedCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => go({ view: 'category', categorySlug: cat.slug })}
                  className="w-full flex items-center gap-2.5 text-left px-3 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                >
                  <CategoryIcon iconKey={cat.iconKey} className="h-4 w-4 text-sky-500 shrink-0" />
                  <span>{getCategoryName(cat, lang)}</span>
                </button>
              ))}
            </div>
          )}

          <div className="h-px bg-slate-100 dark:bg-slate-800 my-2" />
          {[
            { label: t.about, page: { view: 'about' } as AppPage },
            { label: t.contact, page: { view: 'contact' } as AppPage },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => go(item.page)}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
            >
              {item.label}
            </button>
          ))}
          <div className="h-px bg-slate-100 dark:bg-slate-800 my-2" />
          {currentUser ? (
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  go(
                    currentUser.role === 'admin'
                      ? { view: 'admin', section: 'overview' }
                      : { view: 'customer', section: 'profile' }
                  )
                }
                className="w-full rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-semibold text-sm py-2.5 px-4"
              >
                {currentUser.role === 'admin' ? t.adminPanel : t.dashboard}
              </button>
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  setMobileOpen(false);
                }}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium text-sm py-2.5 px-4"
              >
                {t.logout}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => go({ view: 'auth' })}
              className="w-full mt-1 rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-semibold text-sm py-2.5 px-4"
            >
              {t.signInUp}
            </button>
          )}
        </div>
      )}
    </header>
  );
}
