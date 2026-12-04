import { useState } from 'react';
import type { EquipmentCategory } from '../types/market.ts';
import { CATEGORY_LABELS_MN } from '../types/market.ts';

interface EquipmentImageProps {
  src: string;
  alt: string;
  category: EquipmentCategory;
  className?: string;
}

export function EquipmentImage({ src, alt, category, className = '' }: EquipmentImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-slate-100 text-slate-500 overflow-hidden select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          viewBox="0 0 320 240"
          className="w-full h-full opacity-80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id={`grid-${category}`} width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" stroke="#CBD5E1" strokeWidth="0.75" />
            </pattern>
          </defs>
          <rect width="320" height="240" fill={`url(#grid-${category})`} />
          <rect x="48" y="68" width="224" height="104" rx="4" stroke="#64748B" strokeWidth="1.5" fill="#F8FAFC" />
          <path d="M72 152 L112 96 L176 96 L216 152 Z" stroke="#334155" strokeWidth="1.75" fill="#E2E8F0" />
          <circle cx="96" cy="158" r="14" stroke="#1E293B" strokeWidth="2" fill="#CBD5E1" />
          <circle cx="224" cy="158" r="14" stroke="#1E293B" strokeWidth="2" fill="#CBD5E1" />
          <path d="M216 112 L256 112 L256 142 L216 142" stroke="#D97706" strokeWidth="2" />
          <line x1="64" y1="186" x2="256" y2="186" stroke="#94A3B8" strokeWidth="1" strokeDasharray="4 4" />
        </svg>
        <span className="absolute bottom-3 left-3 text-xs font-medium text-slate-600 bg-white/90 px-2 py-0.5 border border-slate-200 rounded">
          {CATEGORY_LABELS_MN[category]}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`object-cover w-full h-full ${className}`}
    />
  );
}
