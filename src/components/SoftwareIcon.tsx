import { useEffect, useState } from 'react';
import {
  Archive,
  Code2,
  FileText,
  Gamepad2,
  Globe,
  Image as ImageIcon,
  MessageSquare,
  Share2,
  Terminal,
  Video,
  Wrench,
} from 'lucide-react';
import { isSafeUrl } from '../lib/crypto';

const CATEGORY_COLORS: Record<string, string> = {
  'cat-browsers': 'bg-sky-500/12 text-sky-600 dark:text-sky-300 border-sky-500/20',
  'cat-messaging': 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 border-indigo-500/20',
  'cat-audio-video': 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-300 border-cyan-500/20',
  'cat-file-transfer': 'bg-teal-500/12 text-teal-600 dark:text-teal-300 border-teal-500/20',
  'cat-photos-design': 'bg-blue-500/12 text-blue-600 dark:text-blue-300 border-blue-500/20',
  'cat-office': 'bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/20',
  'cat-compression': 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'cat-developer-tools': 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  'cat-system-utilities': 'bg-sky-600/12 text-sky-700 dark:text-sky-300 border-sky-600/20',
  'cat-games': 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/20',
  'cat-linux': 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/20',
};

export function CategoryIcon({
  iconKey,
  className = 'h-4 w-4',
}: {
  iconKey: string;
  className?: string;
}) {
  switch (iconKey) {
    case 'globe':
      return <Globe className={className} />;
    case 'message':
      return <MessageSquare className={className} />;
    case 'video':
      return <Video className={className} />;
    case 'transfer':
      return <Share2 className={className} />;
    case 'image':
      return <ImageIcon className={className} />;
    case 'file':
      return <FileText className={className} />;
    case 'archive':
      return <Archive className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
    case 'gamepad':
      return <Gamepad2 className={className} />;
    case 'terminal':
      return <Terminal className={className} />;
    default:
      return <Globe className={className} />;
  }
}

interface SoftwareIconProps {
  name: string;
  iconUrl?: string;
  categoryId: string;
  size?: 'sm' | 'md' | 'lg';
}

export function SoftwareIcon({ name, iconUrl, categoryId, size = 'md' }: SoftwareIconProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [iconUrl]);

  const canShowImg = Boolean(iconUrl && isSafeUrl(iconUrl) && !failed);
  const palette =
    CATEGORY_COLORS[categoryId] || 'bg-sky-500/12 text-sky-600 dark:text-sky-300 border-sky-500/20';

  const dimensions =
    size === 'sm'
      ? 'h-10 w-10 text-sm rounded-lg'
      : size === 'lg'
      ? 'h-16 w-16 text-xl rounded-2xl'
      : 'h-12 w-12 text-base rounded-xl';

  const initials = name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (canShowImg) {
    return (
      <div
        className={`${dimensions} shrink-0 overflow-hidden bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 flex items-center justify-center p-1.5`}
      >
        <img
          src={iconUrl}
          alt={`${name} icon`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`${dimensions} ${palette} shrink-0 border font-display font-bold tracking-tight flex items-center justify-center select-none`}
      aria-hidden="true"
    >
      {initials || 'AB'}
    </div>
  );
}
