import type {ComponentProps} from 'react';

import {Link} from '@/i18n/navigation';
import {cn} from '@/lib/utils';

type TextLinkProps = Omit<ComponentProps<typeof Link>, 'className'> & {
  className?: string;
};

/** Inline link: a stone hairline that is drawn over by an ink line on hover. */
export function TextLink({className, children, ...props}: TextLinkProps) {
  return (
    <Link
      {...props}
      className={cn(
        'group inline-flex items-center gap-1.5 font-medium text-ink transition-colors duration-300 ease-brand hover:text-ink-2',
        className,
      )}
    >
      <span className="relative">
        {children}
        <span aria-hidden className="absolute inset-x-0 -bottom-0.5 h-px bg-stone" />
        <span
          aria-hidden
          className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-current transition-transform duration-300 ease-brand group-hover:scale-x-100 group-focus-visible:scale-x-100"
        />
      </span>
    </Link>
  );
}
