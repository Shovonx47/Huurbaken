import Image from 'next/image';

import {cn} from '@/lib/utils';

const SOURCES = {
  light: '/brand/huurbaken-logo.svg',
  dark: '/brand/huurbaken-logo-dark.svg',
  symbolLight: '/brand/huurbaken-symbol.svg',
  symbolDark: '/brand/huurbaken-symbol-dark.svg',
} as const;

const LOCKUP = {width: 304, height: 64} as const;
const SYMBOL = {width: 64, height: 64} as const;

type LogoProps = {
  /** `light` for paper backgrounds, `dark` for the ink sections. */
  variant?: 'light' | 'dark';
  symbolOnly?: boolean;
  /** Accessible name; pass an empty string for a purely decorative mark. */
  label: string;
  className?: string;
};

/**
 * The H-house mark: walls and crossbar form an H, the window is lit amber.
 * Artwork lives in /public/brand and is never redrawn in code.
 */
export function Logo({variant = 'light', symbolOnly = false, label, className}: LogoProps) {
  const source = symbolOnly
    ? variant === 'dark'
      ? SOURCES.symbolDark
      : SOURCES.symbolLight
    : variant === 'dark'
      ? SOURCES.dark
      : SOURCES.light;

  const {width, height} = symbolOnly ? SYMBOL : LOCKUP;

  return (
    <Image
      src={source}
      alt={label}
      width={width}
      height={height}
      unoptimized
      loading="eager"
      className={cn(symbolOnly ? 'h-10 w-10' : 'h-8 w-auto', className)}
    />
  );
}
