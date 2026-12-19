interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ variant = 'dark', size = 'md' }: BrandLogoProps) {
  const iconSizes = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-2xl',
  };

  const primaryText = variant === 'light' ? 'text-white' : 'text-navy';
  const secondaryText = variant === 'light' ? 'text-electric-200' : 'text-electric';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconSizes[size]} shrink-0`}
        aria-hidden="true"
      >
        <rect
          width="44"
          height="44"
          rx="12"
          fill={variant === 'light' ? '#2878FF' : '#101B35'}
        />
        {/* Dos tarjetas que convergen formando un match */}
        <rect
          x="10"
          y="13"
          width="14"
          height="19"
          rx="4"
          transform="rotate(-10 10 13)"
          fill={variant === 'light' ? '#FFFFFF' : '#2878FF'}
          fillOpacity={variant === 'light' ? '0.92' : '0.95'}
        />
        <rect
          x="20"
          y="11"
          width="14"
          height="19"
          rx="4"
          transform="rotate(10 20 11)"
          fill="#FFFFFF"
          fillOpacity="0.98"
        />
        <path
          d="M17.5 23.2L20.8 26.4L27.5 19"
          stroke={variant === 'light' ? '#101B35' : '#2878FF'}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`font-display font-extrabold tracking-tight ${textSizes[size]} ${primaryText}`}>
        MATCH <span className={secondaryText}>LABORAL</span>
      </span>
    </span>
  );
}
