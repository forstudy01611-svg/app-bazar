import { useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, Globe, Search, X } from 'lucide-react';
import { isSafeUrl } from '../lib/crypto';
import { getCategoryDesc, getCategoryName, Language, TRANSLATIONS } from '../lib/i18n';
import { AppPage, CategoryItem, SiteSettings, SoftwareItem } from '../types';
import { SoftwareCard } from './SoftwareCard';
import { CategoryIcon, SoftwareIcon } from './SoftwareIcon';

function PlatformDeviceIcon({ platform }: { platform: 'Windows' | 'Android' | 'Mac' | 'Linux' }) {
  if (platform === 'Windows') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
        <path d="M3 5.5L10.5 4.4V11.3H3V5.5ZM11.5 4.2L21 2.8V11.3H11.5V4.2ZM3 12.3H10.5V19.3L3 18.2V12.3ZM11.5 12.3H21V21L11.5 19.5V12.3Z" />
      </svg>
    );
  }
  if (platform === 'Android') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
        <path d="M7.5 8.5C7.5 6.3 9.5 4.7 12 4.7C14.5 4.7 16.5 6.3 16.5 8.5H7.5ZM9.8 6.9C9.4 6.9 9.1 7.2 9.1 7.6C9.1 8 9.4 8.3 9.8 8.3C10.2 8.3 10.5 8 10.5 7.6C10.5 7.2 10.2 6.9 9.8 6.9ZM14.2 6.9C13.8 6.9 13.5 7.2 13.5 7.6C13.5 8 13.8 8.3 14.2 8.3C14.6 8.3 14.9 8 14.9 7.6C14.9 7.2 14.6 6.9 14.2 6.9ZM9.1 4.2L7.8 2.4C7.6 2.2 7.3 2.1 7.1 2.3C6.9 2.5 6.8 2.8 7 3L8.2 4.7C8.5 4.5 8.8 4.3 9.1 4.2ZM14.9 4.2C15.2 4.3 15.5 4.5 15.8 4.7L17 3C17.2 2.8 17.1 2.5 16.9 2.3C16.7 2.1 16.4 2.2 16.2 2.4L14.9 4.2ZM7.5 9.6H16.5V17.4C16.5 18 16 18.5 15.4 18.5H14.5V21C14.5 21.6 14 22 13.5 22C13 22 12.5 21.6 12.5 21V18.5H11.5V21C11.5 21.6 11 22 10.5 22C10 22 9.5 21.6 9.5 21V18.5H8.6C8 18.5 7.5 18 7.5 17.4V9.6ZM5.2 9.8C4.6 9.8 4.2 10.2 4.2 10.8V15.2C4.2 15.8 4.6 16.2 5.2 16.2C5.8 16.2 6.2 15.8 6.2 15.2V10.8C6.2 10.2 5.8 9.8 5.2 9.8ZM18.8 9.8C18.2 9.8 17.8 10.2 17.8 10.8V15.2C17.8 15.8 18.2 16.2 18.8 16.2C19.4 16.2 19.8 15.8 19.8 15.2V10.8C19.8 10.2 19.4 9.8 18.8 9.8Z" />
      </svg>
    );
  }
  if (platform === 'Mac') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
        <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
      <path d="M4 5C2.9 5 2 5.9 2 7V17C2 18.1 2.9 19 4 19H20C21.1 19 22 18.1 22 17V7C22 5.9 21.1 5 20 5H4ZM7.3 9.2L11.3 12L7.3 14.8L6.1 13.3L8.2 12L6.1 10.7L7.3 9.2ZM12 14.2H17.5V16H12V14.2Z" />
    </svg>
  );
}

interface HomePageProps {
  settings: SiteSettings;
  categories: CategoryItem[];
  software: SoftwareItem[];
  lang: Language;
  favourites: string[];
  onToggleFavourite: (id: string) => void;
  onDownloadClick: (item: SoftwareItem) => void;
  onNavigate: (page: AppPage) => void;
}

export function HomePage({
  settings,
  categories,
  software,
  lang,
  favourites,
  onToggleFavourite,
  onDownloadClick,
  onNavigate,
}: HomePageProps) {
  const th = TRANSLATIONS[lang].hero;
  const tm = TRANSLATIONS[lang].home;
  const tn = TRANSLATIONS[lang].nav;
  const tc = TRANSLATIONS[lang].content;
  const [query, setQuery] = useState('');
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});

  const heroTitle =
    lang === 'bn' && settings.heroTitle === 'Find your next download'
      ? th.defaultTitle
      : settings.heroTitle;
  const heroSubtitle =
    lang === 'bn' && settings.heroSubtitle === 'Explore free software and apps'
      ? th.defaultSubtitle
      : settings.heroSubtitle;

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.order - b.order),
    [categories]
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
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
      .slice(0, 12);
  }, [query, software]);

  const showBannerImg = settings.heroBannerUrl && isSafeUrl(settings.heroBannerUrl);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800/80 bg-[#051A2E]">
        {showBannerImg && (
          <img
            src={settings.heroBannerUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#051A2E]/80 via-[#051A2E]/70 to-[#05192D]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(248,88,0,0.20),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(32,208,200,0.18),transparent_55%)]"
        />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
          <h1
            className="font-display font-bold tracking-tight text-white text-balance"
            style={{ fontSize: 'clamp(2.25rem, 4.8vw, 3.75rem)', lineHeight: 1.08 }}
          >
            {heroTitle}
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto">
            {heroSubtitle}
          </p>

          {/* Instant Search Bar */}
          <div className="relative mt-8 max-w-2xl mx-auto text-left">
            <label htmlFor="home-search" className="sr-only">
              Search free software and apps
            </label>
            <div className="flex items-center rounded-xl bg-white dark:bg-[#082644] border border-slate-200/90 dark:border-slate-700/80 shadow-2xl shadow-black/30 focus-within:ring-2 focus-within:ring-sky-400">
              <Search className="h-5 w-5 text-slate-400 ml-4 shrink-0" />
              <input
                id="home-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={th.searchPlaceholder}
                className="w-full bg-transparent px-3.5 py-4 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="mr-2 h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Instant results dropdown */}
            {query.trim().length > 0 && (
              <div className="absolute left-0 right-0 mt-2 rounded-xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-700 shadow-2xl shadow-black/30 overflow-hidden z-30 max-h-[380px] overflow-y-auto">
                {searchResults.length === 0 ? (
                  <div className="px-5 py-8 text-center">
                    <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      {th.noResults} “{query.trim()}”
                    </p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {th.noResultsHint}
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {searchResults.map((item) => {
                      const cat = categories.find((c) => c.id === item.categoryId);
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setQuery('');
                              onNavigate({ view: 'detail', softwareId: item.id });
                            }}
                            className="w-full px-4 py-3 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-left"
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

          {/* Quick Platform Buttons with Device Icons on Top */}
          <div className="mt-7 flex flex-col items-center gap-3 text-sm text-slate-300">
            <span className="text-slate-300">{th.browsePlatform}</span>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {(['Windows', 'Android', 'Mac', 'Linux'] as const).map((plat) => (
                <button
                  key={plat}
                  type="button"
                  onClick={() => onNavigate({ view: 'category', platform: plat })}
                  className="inline-flex flex-col items-center justify-center gap-1.5 min-w-[78px] rounded-xl border border-white/20 bg-white/10 hover:bg-sky-500 hover:border-sky-400 text-white font-semibold text-xs px-3.5 py-2.5 shadow-sm transition-all active:scale-95"
                >
                  <PlatformDeviceIcon platform={plat} />
                  <span>
                    {plat === 'Windows'
                      ? tn.windows
                      : plat === 'Android'
                      ? tn.android
                      : plat === 'Mac'
                      ? tn.mac
                      : tn.linux}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* All Category Sections */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-14">
        {software.length === 0 ? (
          <section className="space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                {lang === 'bn' ? 'সফটওয়্যার ক্যাটাগরি' : 'Software Categories'}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {sortedCategories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => onNavigate({ view: 'category', categorySlug: category.slug })}
                  className="text-left rounded-xl bg-white dark:bg-[#082644] border border-slate-200/90 dark:border-slate-800/90 p-5 hover:border-sky-500/50 transition-all hover:-translate-y-0.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                      <CategoryIcon iconKey={category.iconKey} className="h-5 w-5" />
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    {getCategoryName(category, lang)}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {getCategoryDesc(category, lang)}
                  </p>
                </button>
              ))}
            </div>
          </section>
        ) : (
          sortedCategories.map((category) => {
            const items = software.filter((sw) => sw.categoryId === category.id);
            if (items.length === 0) return null;
            const isExpanded = Boolean(expandedCats[category.id]);
            const visibleItems = isExpanded ? items : items.slice(0, 10);
            const hasMore = items.length > 10 && !isExpanded;

            return (
              <section
                key={category.id}
                id={`section-${category.slug}`}
                className="scroll-mt-24"
              >
                <div className="flex items-end justify-between gap-4 mb-5">
                  <div>
                    <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 flex items-center gap-2.5">
                      <CategoryIcon
                        iconKey={category.iconKey}
                        className="h-5 w-5 text-sky-600 dark:text-sky-400"
                      />
                      <span>{getCategoryName(category, lang)}</span>
                    </h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      {getCategoryDesc(category, lang)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate({ view: 'category', categorySlug: category.slug })}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-500 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <span>{tm.viewAll}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {visibleItems.map((item) => (
                    <SoftwareCard
                      key={item.id}
                      item={item}
                      lang={lang}
                      isFavourite={favourites.includes(item.id)}
                      onToggleFavourite={onToggleFavourite}
                      onOpenDetail={(softwareId) => onNavigate({ view: 'detail', softwareId })}
                      onDownloadClick={onDownloadClick}
                    />
                  ))}
                </div>

                {hasMore && (
                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCats((prev) => ({ ...prev, [category.id]: true }))
                      }
                      className="inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#082644] px-5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-sky-500 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                    >
                      {tm.loadMore} ({items.length - 10} {tm.remaining})
                    </button>
                  </div>
                )}
              </section>
            );
          })
        )}

        {/* Webkino Showcase Banner */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#084070] via-[#072B4E] to-[#05192D] border border-sky-500/30 p-6 sm:p-8 shadow-xl shadow-slate-900/10 dark:shadow-black/30">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-sky-400/15 blur-2xl"
          />
          <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 text-white">
            <div className="flex items-start sm:items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
                <Globe className="h-6 w-6 text-sky-400" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                  {tc.visitWebkino}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                  {lang === 'bn'
                    ? 'আরও ওয়েব টুলস, আধুনিক টেমপ্লেট ও ওয়েব সার্ভিস দেখতে ঘুরে আসুন webkino.site থেকে।'
                    : 'Explore more modern web tools, templates & web services at webkino.site.'}
                </p>
              </div>
            </div>

            <a
              href="https://webkino.site"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm px-5 py-3 shrink-0 shadow-md shadow-sky-500/20 transition-colors"
            >
              <span>{tc.visitWebkino}</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
