'use client';

import {cva, type VariantProps} from 'class-variance-authority';
import {useRef, type ComponentProps, type ReactNode} from 'react';

import {Link} from '@/i18n/navigation';
import {cn} from '@/lib/utils';
import {useMagneticCta} from '@/motion/hooks';

/**
 * Buttons are rectangles with hairline borders and small radii. Primary buttons
 * sweep fill via CSS clip-path and exert a subtle fine-pointer magnetic pull.
 */
export const buttonVariants = cva(
  'group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-sm border text-center font-medium transition-colors duration-300 ease-brand disabled:cursor-not-allowed disabled:opacity-45',
  {
    variants: {
      variant: {
        primary: 'border-amber bg-amber text-ink hover:border-ink',
        secondary: 'border-stone bg-transparent text-ink hover:border-ink hover:bg-paper-2',
        ghost: 'border-transparent bg-transparent text-ink hover:bg-paper-2',
      },
      size: {
        sm: 'px-4 py-2 text-small',
        md: 'px-6 py-3 text-body',
        lg: 'px-7 py-4 text-lead',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

function ButtonInner({
  variant,
  disabled,
  children,
}: {
  variant?: 'primary' | 'secondary' | 'ghost' | null;
  disabled?: boolean;
  children: ReactNode;
}) {
  const isPrimary = (variant ?? 'primary') === 'primary';
  if (!isPrimary || disabled) {
    return <span className="relative z-10 inline-flex items-center gap-2">{children}</span>;
  }

  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-ink transition-[clip-path] duration-300 ease-brand [clip-path:inset(100%_0_0_0)] group-hover:[clip-path:inset(0_0_0_0)]"
      />
      <span className="relative z-10 inline-flex items-center gap-2 transition-colors duration-300 ease-brand group-hover:text-paper">
        {children}
      </span>
    </>
  );
}

type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants>;

export function Button({
  className,
  variant,
  size,
  type = 'button',
  disabled,
  children,
  ...props
}: ButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  useMagneticCta(ref, (variant ?? 'primary') === 'primary' && !disabled);

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={cn(buttonVariants({variant, size}), className)}
      {...props}
    >
      <ButtonInner variant={variant} disabled={disabled}>
        {children}
      </ButtonInner>
    </button>
  );
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, 'className'> &
  VariantProps<typeof buttonVariants> & {
    className?: string;
  };

/** The link form of a button: same variants, magnetic CTA and locale-aware navigation. */
export function ButtonLink({className, variant, size, children, ...props}: ButtonLinkProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  useMagneticCta(ref, (variant ?? 'primary') === 'primary');

  return (
    <Link ref={ref} className={cn(buttonVariants({variant, size}), className)} {...props}>
      <ButtonInner variant={variant}>{children}</ButtonInner>
    </Link>
  );
}
