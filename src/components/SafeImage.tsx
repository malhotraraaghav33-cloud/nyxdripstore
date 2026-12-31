import { memo, useEffect, useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  objectPosition?: string;
  loading?: 'eager' | 'lazy';
  decoding?: 'async' | 'sync' | 'auto';
  fetchPriority?: 'high' | 'low' | 'auto';
  fallbackTitle?: string;
}

export const SafeImage = memo(function SafeImage({
  src,
  alt,
  className = '',
  objectPosition = '50% 50%',
  loading = 'lazy',
  decoding = 'async',
  fetchPriority,
  fallbackTitle,
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#19191B] via-[#090909] to-[#241319] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="mb-3 text-[#898B91]/70"
        >
          <path
            d="M18 3L21 15L33 18L21 21L18 33L15 21L3 18L15 15L18 3Z"
            stroke="currentColor"
            strokeWidth="1"
          />
          <circle
            cx="18"
            cy="18"
            r="10"
            stroke="#BFC2C7"
            strokeOpacity="0.4"
            strokeWidth="0.6"
            strokeDasharray="2 3"
          />
        </svg>
        <span className="font-display text-xs tracking-[0.22em] text-[#E8E4DC]/80">
          {fallbackTitle || 'NYXDRIPSTORE'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      style={{ objectPosition }}
      className={className}
    />
  );
});
