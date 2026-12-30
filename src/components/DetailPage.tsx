import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  Heart,
  ShieldCheck,
} from 'lucide-react';
import {
  detectVisitorDevice,
  formatCount,
  formatDate,
  getAvailableDownloadPlatforms,
  getDownloadUrlForPlatform,
  sanitizeExternalUrl,
} from '../lib/crypto';
import { getCategoryName, Language, TRANSLATIONS } from '../lib/i18n';
import { AppPage, CategoryItem, Platform, SoftwareItem } from '../types';
import { SoftwareCard } from './SoftwareCard';
import { SoftwareIcon } from './SoftwareIcon';

interface DetailPageProps {
  item: SoftwareItem;
  categories: CategoryItem[];
  allSoftware: SoftwareItem[];
  lang: Language;
  isFavourite: boolean;
  onToggleFavourite: (id: string) => void;
  onDownloadClick: (item: SoftwareItem, targetPlatform?: Platform) => void;
  onNavigate: (page: AppPage) => void;
}

export function DetailPage({
  item,
  categories,
  allSoftware,
  lang,
  isFavourite,
  onToggleFavourite,
  onDownloadClick,
  onNavigate,
}: DetailPageProps) {
  const td = TRANSLATIONS[lang].detail;
  const tc = TRANSLATIONS[lang].card;
  const [copied, setCopied] = useState(false);
  const category = categories.find((c) => c.id === item.categoryId);
  const related = allSoftware
    .filter((sw) => sw.categoryId === item.categoryId && sw.id !== item.id)
    .slice(0, 4);

  const safeOfficialUrl = sanitizeExternalUrl(item.officialUrl);
  const visitorDevice = detectVisitorDevice();
  const availablePlatforms = getAvailableDownloadPlatforms(item);
  const isCurrentDeviceSupported =
    visitorDevice === 'Unknown' ||
    (item.platforms.includes(visitorDevice as Platform) &&
      Boolean(getDownloadUrlForPlatform(item, visitorDevice)));

  const preferredDownloadUrl =
    getDownloadUrlForPlatform(item, visitorDevice) ||
    (availablePlatforms[0] ? getDownloadUrlForPlatform(item, availablePlatforms[0]) : '') ||
    item.directDownloadUrl ||
    (safeOfficialUrl !== '#' ? safeOfficialUrl : '');

  const handleCopyLink = () => {
    const fallbackUrl = typeof window !== 'undefined' ? window.location.href : '';
    const linkToCopy = preferredDownloadUrl || fallbackUrl;
    const shareText = `${item.name} — ${linkToCopy}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareText).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-6">
        <button
          type="button"
          onClick={() => onNavigate({ view: 'home' })}
          className="inline-flex items-center gap-1 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{td.home}</span>
        </button>
        {category && (
          <>
            <span>/</span>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'category', categorySlug: category.slug })}
              className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
            >
              {getCategoryName(category, lang)}
            </button>
          </>
        )}
        <span>/</span>
        <span className="text-slate-900 dark:text-slate-200 font-medium">{item.name}</span>
      </div>

      {/* Main split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <SoftwareIcon
                name={item.name}
                iconUrl={item.iconUrl}
                categoryId={item.categoryId}
                size="lg"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
                    {item.name}
                  </h1>
                  {item.isNew && (
                    <span className="text-xs font-semibold uppercase tracking-wide text-sky-600 dark:text-sky-300 bg-sky-500/12 px-2 py-0.5 rounded">
                      {tc.newBadge}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {td.developedBy} <span className="font-medium text-slate-900 dark:text-slate-200">{item.developer}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{item.license}</span>
                </p>
              </div>
            </div>

            <p className="mt-6 text-base leading-relaxed text-slate-700 dark:text-slate-200">
              {item.description}
            </p>

            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                {td.systemReq}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {item.systemRequirements}
              </p>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                {td.keywords}
              </h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {item.tags.join(' · ')}
              </p>
            </div>
          </div>
        </div>

        {/* Sticky action panel */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="space-y-3">
            {!isCurrentDeviceSupported && (
              <div className="flex items-start gap-2 rounded-xl bg-amber-500/12 border border-amber-500/35 px-3.5 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p>
                    {td.notForThisDevice} ({visitorDevice})।
                  </p>
                  {(availablePlatforms.length > 0 || item.platforms.length > 0) && (
                    <p className="mt-0.5 text-[11px] opacity-90">
                      {td.availableForLabel}{' '}
                      {(availablePlatforms.length > 0 ? availablePlatforms : item.platforms).join(', ')}
                    </p>
                  )}
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={visitorDevice === 'Android' && !isCurrentDeviceSupported}
              onClick={() => onDownloadClick(item)}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-xl font-semibold text-sm py-3.5 px-4 transition-colors ${
                visitorDevice === 'Android' && !isCurrentDeviceSupported
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                  : 'bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
              }`}
            >
              <Download className="h-4 w-4" />
              <span>
                {visitorDevice === 'Android' && !isCurrentDeviceSupported
                  ? lang === 'bn'
                    ? 'Android ভার্সন নেই'
                    : 'Android Version Unavailable'
                  : td.downloadNow}
              </span>
            </button>

            {item.platforms.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {item.platforms.map((plat) => {
                  const hasUrl = Boolean(getDownloadUrlForPlatform(item, plat));
                  const lockedOnAndroid = visitorDevice === 'Android' && plat !== 'Android';
                  return (
                    <button
                      key={plat}
                      type="button"
                      disabled={lockedOnAndroid}
                      onClick={() => onDownloadClick(item, plat)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold py-2 px-2.5 transition-colors ${
                        lockedOnAndroid
                          ? 'border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 bg-slate-100/60 dark:bg-slate-900/40 cursor-not-allowed opacity-60'
                          : hasUrl
                            ? 'border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 hover:border-amber-400/50'
                      }`}
                    >
                      <Download className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {plat}
                        {lockedOnAndroid
                          ? lang === 'bn'
                            ? ' (লক)'
                            : ' (Locked)'
                          : !hasUrl
                            ? lang === 'bn'
                              ? ' (নেই)'
                              : ' (N/A)'
                            : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onToggleFavourite(item.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border text-sm font-medium py-2.5 px-3 transition-colors ${
                  isFavourite
                    ? 'border-rose-400/50 bg-rose-500/10 text-rose-500'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <Heart className={`h-4 w-4 ${isFavourite ? 'fill-current' : ''}`} />
                <span>{isFavourite ? td.saved : td.favourite}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 text-sm font-medium py-2.5 px-3 transition-colors"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? td.copied : td.copyLink}</span>
              </button>
            </div>
          </div>

          <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            <div className="py-2.5 flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{td.version}</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100 text-right">{item.version}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{td.architecture}</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100 text-right">{item.architecture}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{td.fileSize}</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100 text-right">{item.size}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{td.platforms}</dt>
              <dd className="text-slate-900 dark:text-slate-100 text-right">{item.platforms.join(', ')}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{td.downloadClicks}</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100 text-right">
                {formatCount(item.downloadCount)}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{td.listed}</dt>
              <dd className="text-slate-900 dark:text-slate-100 text-right">{formatDate(item.createdAt)}</dd>
            </div>
          </dl>

          <div className="flex items-start gap-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3 text-xs text-slate-600 dark:text-slate-300">
            <ShieldCheck className="h-4 w-4 text-sky-500 shrink-0 mt-0.5" />
            <span>
              {td.directNote}{' '}
              <span className="font-mono break-all">{safeOfficialUrl}</span>.
            </span>
          </div>
        </aside>
      </div>

      {/* Related Software */}
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50 mb-5">
            {td.related} {category ? getCategoryName(category, lang) : ''}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((rel) => (
              <SoftwareCard
                key={rel.id}
                item={rel}
                lang={lang}
                isFavourite={false}
                onToggleFavourite={onToggleFavourite}
                onOpenDetail={(softwareId) => onNavigate({ view: 'detail', softwareId })}
                onDownloadClick={onDownloadClick}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
