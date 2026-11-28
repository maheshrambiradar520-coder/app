import React, { useState } from 'react';
import { Shirt } from 'lucide-react';

interface BrandLogoProps {
  dark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

// Bespoke Lumière-inspired Parisian atelier wordmark for ReWear AI
export const BrandLogo: React.FC<BrandLogoProps> = ({ dark = false, size = 'md' }) => {
  const dims = size === 'sm' ? 'h-5 w-5' : size === 'lg' ? 'h-9 w-9' : 'h-6 w-6';
  const stroke = dark ? '#F8F7F4' : '#111111';
  const accent = dark ? '#C5A46D' : '#176B4D';
  const gold = '#C5A46D';

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        className={dims}
        aria-hidden="true"
      >
        {/* Delicate atelier outer ring */}
        <circle
          cx="18"
          cy="18"
          r="14"
          stroke={gold}
          strokeOpacity="0.65"
          strokeWidth="1.2"
        />
        {/* Minimalist circular fashion arc */}
        <path
          d="M18 6C11.373 6 6 11.373 6 18C6 24.627 11.373 30 18 30C23.3 30 27.8 26.55 29.4 21.75"
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Sculpted emerald diamond centerpiece */}
        <path
          d="M18 11.5L22.2 18L18 24.5L13.8 18L18 11.5Z"
          fill={accent}
        />
        <circle cx="27.2" cy="10.2" r="2" fill={gold} />
      </svg>
      <span
        className={`font-editorial italic font-semibold tracking-tight leading-none ${
          size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-xl' : 'text-[26px]'
        } ${dark ? 'text-[#F6F3EC]' : 'text-[#191715]'}`}
      >
        ReWear
      </span>
    </span>
  );
};

interface FashionImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  aspectClass?: string;
}

export const FashionImage: React.FC<FashionImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  aspectClass = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EFECE4] to-[#E2DBD0] text-[#282420] p-4 text-center ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <Shirt className="w-7 h-7 opacity-40 mb-2" />
        <span className="text-xs font-medium opacity-75 line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${aspectClass} ${className}`}
      loading="lazy"
    />
  );
};
