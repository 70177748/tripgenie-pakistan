import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showTagline = false,
  className = '',
}) => {
  const iconDim = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';
  const titleSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className={`${iconDim} shrink-0 drop-shadow-md`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="brandPinGrad" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="60%" stopColor="#059669" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <linearGradient id="brandGoldGrad" x1="20" y1="12" x2="48" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>
        <path
          d="M32 4C18.745 4 8 14.745 8 28c0 15.2 19.6 30.2 22.7 32.5a2.2 2.2 0 0 0 2.6 0C36.4 58.2 56 43.2 56 28 56 14.745 45.255 4 32 4Z"
          fill="url(#brandPinGrad)"
        />
        <circle cx="32" cy="27" r="16" fill="#0B1324" />
        <circle cx="39" cy="19" r="3.5" fill="url(#brandGoldGrad)" />
        <path
          d="M17 34l9-12 5.5 6.5L37 21l10 13H17Z"
          fill="#FFFFFF"
          fillOpacity="0.96"
        />
        <path
          d="M26 22l2.5 3.5L26 27l-2.5-1.5L26 22Zm11-1 3 4-3 1.5-2.5-1.5L37 21Z"
          fill="#38BDF8"
        />
      </svg>

      <div className="leading-tight">
        <div className={`${titleSize} font-extrabold tracking-tight flex items-center gap-1`}>
          <span className="text-[var(--tg-text-primary)]">TripGenie</span>
          <span className="text-emerald-500">Pakistan</span>
        </div>
        {showTagline && (
          <p className="text-[10px] uppercase tracking-[0.18em] font-semibold text-amber-500">
            Explore • Reserve • Experience
          </p>
        )}
      </div>
    </div>
  );
};
