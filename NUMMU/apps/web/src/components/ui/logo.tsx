'use client';

import React from 'react';
import Image from 'next/image';
import { ASSETS } from '@/lib/constants/assets';
import { useTheme } from '@/contexts/theme-context';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  theme?: 'light' | 'dark';
}

const HEIGHT: Record<NonNullable<LogoProps['size']>, number> = {
  sm: 28,
  md: 36,
  lg: 48,
};

export function Logo({ className = '', size = 'md', theme }: LogoProps) {
  const { isDark } = useTheme();
  const h = HEIGHT[size];
  const useDarkVariant = theme === 'dark' || (theme === undefined && isDark);

  return (
    <div className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}>
      <Image
        src={ASSETS.brand.icon.src}
        alt={ASSETS.brand.icon.alt}
        width={h}
        height={h}
        priority
        className="object-contain rounded-lg shrink-0"
      />
      <div className="flex flex-col leading-none">
        <span
          className={`font-black tracking-tight ${
            useDarkVariant ? 'text-white' : 'text-[#082c1c]'
          } ${
            size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg'
          }`}
        >
          NUMU
        </span>
        <span
          className={`text-[7px] sm:text-[8px] font-extrabold tracking-widest uppercase mt-0.5 ${
            useDarkVariant ? 'text-emerald-400' : 'text-[#0b5c39]'
          }`}
        >
          Learn &bull; Build &bull; Grow
        </span>
      </div>
    </div>
  );
}
