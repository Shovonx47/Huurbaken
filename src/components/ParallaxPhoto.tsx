'use client';

import Image, {type StaticImageData} from 'next/image';
import {useRef} from 'react';

import {cn} from '@/lib/utils';
import {usePhotoRevealParallax} from '@/motion/hooks';

type ParallaxPhotoProps = {
  src: StaticImageData;
  alt: string;
  sizes: string;
  aspectClassName?: string;
  className?: string;
};

/**
 * Editorial photograph frame featuring an architectural clip-path reveal,
 * subtle 1.15->1 zoom settle, and <=6% transform-only scroll parallax.
 */
export function ParallaxPhoto({
  src,
  alt,
  sizes,
  aspectClassName = 'aspect-[4/3]',
  className,
}: ParallaxPhotoProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);

  usePhotoRevealParallax(wrapRef, mediaRef);

  return (
    <div
      ref={wrapRef}
      className={cn(
        'relative overflow-hidden rounded-sm border border-stone bg-paper-2',
        aspectClassName,
        className,
      )}
    >
      <div ref={mediaRef} className="relative h-full w-full">
        <Image src={src} alt={alt} fill placeholder="blur" sizes={sizes} className="object-cover" />
      </div>
    </div>
  );
}
