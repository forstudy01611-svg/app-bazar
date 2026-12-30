import { useState } from 'react';
import { AlertTriangle, Download, Heart, Info } from 'lucide-react';
import { detectVisitorDevice, getAvailableDownloadPlatforms, getDownloadUrlForPlatform } from '../lib/crypto';
import { Language, TRANSLATIONS } from '../lib/i18n';
import { SoftwareItem } from '../types';
import { SoftwareIcon } from './SoftwareIcon';

interface SoftwareCardProps {
  item: SoftwareItem;
  lang: Language;
  isFavourite: boolean;
  onToggleFavourite: (id: string) => void;
  onOpenDetail: (id: string) => void;
  onDownloadClick: (item: SoftwareItem) => void;
}

export function SoftwareCard({
  item,
  lang,
  isFavourite,
  onToggleFavourite,
  onOpenDetail,
  onDownloadClick,
}: SoftwareCardProps) {
  const [showMobileDesc, setShowMobileDesc] = useState(false);
  const [deviceWarning, setDeviceWarning] = useState<string | null>(null);
  const t = TRANSLATIONS[lang].card;

  const visitorDevice = detectVisitorDevice();
  const availablePlatforms = getAvailableDownloadPlatforms(item);
  const deviceSupported =
    visitorDevice === 'Unknown' ||
    (item.platforms.includes(visitorDevice as SoftwareItem['platforms'][number]) &&
      Boolean(getDownloadUrlForPlatform(item, visitorDevice)));

  const isAndroidBlocked = visitorDevice === 'Android' && !deviceSupported;

  return (
    <article className="group relative flex flex-col justify-between rounded-xl bg-white dark:bg-[#082644] border border-slate-200/90 dark:border-slate-800/90 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-500/50 dark:hover:border-sky-400/50 hover:shadow-lg hover:shadow-slate-900/5 dark:hover:shadow-black/30">
      {/* Top row: icon + title + new label + favourite */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => onOpenDetail(item.id)}
            className="flex items-start gap-3 text-left min-w-0 flex-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-lg"
          >
            <SoftwareIcon
              name={item.name}
              iconUrl={item.iconUrl}
              categoryId={item.categoryId}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100 truncate group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                  {item.name}
                </h3>
                {item.isNew && (
                  <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-sky-600 dark:text-sky-300 bg-sky-500/12 px-1.5 py-0.5 rounded">
                    {t.newBadge}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                {item.developer}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onToggleFavourite(item.id)}
            aria-label={isFavourite ? `Remove ${item.name} from favourites` : `Save ${item.name} to favourites`}
            aria-pressed={isFavourite}
            className={`shrink-0 h-8 w-8 rounded-lg flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              isFavourite
                ? 'text-rose-500 bg-rose-500/10'
                : 'text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavourite ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Metadata line: version · arch · size (unboxed clean typography) */}
        <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
          <span className="truncate max-w-[140px]" title={item.version}>
            {item.version.replace(' (placeholder)', '')}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
          <span>{item.architecture}</span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
          <span className="truncate" title={item.size}>
            {item.size.replace(' (placeholder)', '')}
          </span>
        </div>

        {/* Platforms unboxed text row */}
        <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
          {item.platforms.join(' · ')}
        </div>

        {/* Short description: revealed smoothly on hover (desktop) or tap info toggle (mobile) */}
        <div className="mt-3 relative">
          <div className="flex items-center justify-between gap-2 md:hidden mb-1">
            <button
              type="button"
              onClick={() => setShowMobileDesc((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400"
              aria-expanded={showMobileDesc}
            >
              <Info className="h-3.5 w-3.5" />
              {showMobileDesc ? t.hideSummary : t.tapSummary}
            </button>
          </div>
          <p
            className={`text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2 transition-opacity duration-200 ${
              showMobileDesc
                ? 'block opacity-100'
                : 'hidden md:block md:opacity-80 md:group-hover:opacity-100'
            }`}
          >
            {item.shortDescription}
          </p>
        </div>
      </div>

      {/* Action footer */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isAndroidBlocked}
            onClick={() => {
              if (!deviceSupported) {
                const availList = availablePlatforms.length > 0 ? availablePlatforms : item.platforms;
                setDeviceWarning(
                  lang === 'bn'
                    ? `এটি আপনার এই ডিভাইসের (${visitorDevice}) জন্য নেই।${availList.length > 0 ? ` (${availList.join(', ')})` : ''}`
                    : `Not available for your device (${visitorDevice}).${availList.length > 0 ? ` (${availList.join(', ')})` : ''}`
                );
              } else {
                setDeviceWarning(null);
              }
              onDownloadClick(item);
            }}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold text-xs py-2.5 px-3 whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#082644] ${
              isAndroidBlocked
                ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                : 'bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
            }`}
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>
              {isAndroidBlocked
                ? lang === 'bn'
                  ? 'Android ভার্সন নেই'
                  : 'No Android Version'
                : t.downloadNow}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onOpenDetail(item.id)}
            className="shrink-0 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-transparent text-slate-700 dark:text-slate-300 text-xs font-medium py-2.5 px-3 whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {t.details}
          </button>
        </div>
        {(isAndroidBlocked || deviceWarning) && (
          <p className="flex items-start gap-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 px-2.5 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>
              {isAndroidBlocked
                ? lang === 'bn'
                  ? 'Android ডিভাইস থেকে শুধু Android ভার্সন ডাউনলোড করা যাবে।'
                  : 'Android users can only download Android versions.'
                : deviceWarning}
            </span>
          </p>
        )}
      </div>
    </article>
  );
}
