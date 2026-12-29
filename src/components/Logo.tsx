import { useEffect, useState } from 'react';
import { isSafeUrl } from '../lib/crypto';

interface LogoProps {
  brandName: string;
  logoUrl?: string;
  size?: 'sm' | 'md';
}

export function Logo({ brandName, logoUrl, size = 'md' }: LogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoUrl]);

  const showImage = logoUrl && isSafeUrl(logoUrl) && !imgFailed;
  const dim = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      {showImage ? (
        <span className={`${dim} inline-flex items-center justify-center rounded-xl overflow-hidden shrink-0 ring-1 ring-black/10 dark:ring-white/10`}>
          <img
            src={logoUrl}
            alt={brandName}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover scale-[1.12]"
          />
        </span>
      ) : (
        <span
          className={`${dim} inline-flex items-center justify-center rounded-xl bg-[#F85800] ring-1 ring-black/10 dark:ring-white/10 shrink-0`}
          aria-hidden="true"
        >
          {/* Original App Bazar fallback mark matching uploaded logo colors */}
          <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none">
            <circle cx="18" cy="18" r="10.5" fill="#20D0C8" stroke="#C8E8F8" strokeWidth="2" />
            <circle cx="18" cy="18" r="10.5" stroke="#084070" strokeWidth="2.2" />
            <path
              d="M18 12.5V21.5M18 21.5L14 17.5M18 21.5L22 17.5"
              stroke="#084070"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      )}
      <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
        {brandName || 'App Bazar'}
      </span>
    </span>
  );
}
