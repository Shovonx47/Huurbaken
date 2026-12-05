import type {ReactNode} from 'react';

import {cn} from '@/lib/utils';

type ContainerProps = {
  children: ReactNode;
  className?: string;
};

/** 1280px content width with fluid gutters. */
export function Container({children, className}: ContainerProps) {
  return <div className={cn('mx-auto w-full max-w-content px-gutter', className)}>{children}</div>;
}
