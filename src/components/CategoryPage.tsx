import { useMemo, useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { getCategoryDesc, getCategoryName, Language, TRANSLATIONS } from '../lib/i18n';
import { AppPage, CategoryItem, Platform, SoftwareItem } from '../types';
import { SoftwareCard } from './SoftwareCard';
import { CategoryIcon } from './SoftwareIcon';

interface CategoryPageProps {
  categories: CategoryItem[];
  software: SoftwareItem[];
  lang: Language;
  initialCategorySlug?: string;
  initialPlatform?: Platform;
  favourites: string[];
  onToggleFavourite: (id: string) => void;
  onDownloadClick: (item: SoftwareItem) => void;
  onNavigate: (page: AppPage) => void;
}

const PLATFORMS: Array<'All' | Platform> = ['All', 'Windows', 'Android', 'Mac', 'Linux'];

export function CategoryPage({
  categories,
  software,
  lang,
  initialCategorySlug,
  initialPlatform,
  favourites,
  onToggleFavourite,
  onDownloadClick,
  onNavigate,
}: CategoryPageProps) {
  const tc = TRANSLATIONS[lang].category;
  const tm = TRANSLATIONS[lang].home;
  const tn = TRANSLATIONS[lang].nav;
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategorySlug || 'all');
  const [selectedPlatform, setSelectedPlatform] = useState<'All' | Platform>(initialPlatform || 'All');
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'popular'>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(10);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return software
      .filter((item) => {
        if (activeCategoryObj && item.categoryId !== activeCategoryObj.id) return false;
        if (selectedPlatform !== 'All' && !item.platforms.includes(selectedPlatform)) return false;
        if (q) {
          const hay = `${item.name} ${item.developer} ${item.shortDescription} ${item.tags.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'popular') return b.downloadCount - a.downloadCount;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [software, activeCategoryObj, selectedPlatform, sortBy, searchQuery]);

  const platformLabel = (p: 'All' | Platform) => {
    if (p === 'All') return tc.all;
    if (p === 'Windows') return tn.windows;
    if (p === 'Android') return tn.android;
    if (p === 'Mac') return tn.mac;
    return tn.linux;
  };

  const title = activeCategoryObj
    ? getCategoryName(activeCategoryObj, lang)
    : selectedPlatform !== 'All'
    ? lang === 'bn'
      ? `${platformLabel(selectedPlatform)} সফটওয়্যার`
      : `${selectedPlatform} Software`
    : tc.allSoftware;

  const subtitle = activeCategoryObj
    ? getCategoryDesc(activeCategoryObj, lang)
    : selectedPlatform !== 'All'
    ? lang === 'bn'
      ? `${platformLabel(selectedPlatform)}-এর জন্য ফ্রি ও ওপেন-সোর্স অ্যাপসমূহ।`
      : `Browse curated free and open-source apps verified to run on ${selectedPlatform}.`
    : '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <button
        type="button"
        onClick={() => onNavigate({ view: 'home' })}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 mb-6 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{tc.backHome}</span>
      </button>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800/80">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 flex items-center gap-3">
            {activeCategoryObj && (
              <CategoryIcon
                iconKey={activeCategoryObj.iconKey}
                className="h-6 w-6 text-sky-600 dark:text-sky-400"
              />
            )}
            <span>{title}</span>
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {subtitle}
          </p>
        </div>
        <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          {filtered.length} {filtered.length === 1 ? tc.program : tc.programs}
        </p>
      </div>

      {/* Controls Bar */}
      <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Platform Filter Tabs */}
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#082644] border border-slate-200/80 dark:border-slate-800"
          role="group"
          aria-label="Filter by platform"
        >
          {PLATFORMS.map((plat) => (
            <button
              key={plat}
              type="button"
              onClick={() => {
                setSelectedPlatform(plat);
                setVisibleLimit(10);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                selectedPlatform === plat
                  ? 'bg-white dark:bg-sky-500 text-slate-900 dark:text-slate-950 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {platformLabel(plat)}
            </button>
          ))}
        </div>

        {/* Search + Category + Sort */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tc.filterPlaceholder}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#082644] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <select
            aria-label="Category filter"
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setVisibleLimit(10);
            }}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#082644] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="all">{tc.allCategories}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {getCategoryName(cat, lang)}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort software"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'name' | 'popular')}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#082644] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="newest">{tc.sortNewest}</option>
            <option value="name">{tc.sortName}</option>
            <option value="popular">{tc.sortPopular}</option>
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="mt-14 text-center py-12 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
          <p className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {tc.noMatch}
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {tc.noMatchHint}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSelectedPlatform('All');
              setSearchQuery('');
            }}
            className="mt-4 rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 text-sm font-semibold px-4 py-2"
          >
            {tc.resetFilters}
          </button>
        </div>
      ) : (
        <>
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filtered.slice(0, visibleLimit).map((item) => (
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

          {filtered.length > visibleLimit && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + 10)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#082644] px-6 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-sky-500 transition-colors"
              >
                {tm.loadMore} ({filtered.length - visibleLimit} {tm.remaining})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
