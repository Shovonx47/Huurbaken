import type { ReactNode } from 'react';

import {ButtonLink} from '@/components/Button';
import {Container} from '@/components/Container';
import {Eyebrow} from '@/components/Eyebrow';
import {Heading} from '@/components/Heading';
import {TrackedPhoneLink} from '@/components/TrackedContactLink';
import {ROUTES} from '@/i18n/config';
import {cn} from '@/lib/utils';
import {BeaconScene} from '@/three/BeaconScene';

type CtaBandProps = {
  eyebrow: string;
  heading: ReactNode;
  body: string;
  ctaLabel: string;
  phoneLabel: string;
  beaconVariant?: 'full' | 'compact';
  tone?: 'ink' | 'paper2';
};

/**
 * Closing call-to-action band backed by the sweeping night skyline and beacon
 * scene (`full` on home, `compact` on inner content pages).
 */
export function CtaBand({
  eyebrow,
  heading,
  body,
  ctaLabel,
  phoneLabel,
  beaconVariant = 'compact',
  tone = 'ink',
}: CtaBandProps) {
  const isDark = tone === 'ink';

  return (
    <section
      className={cn(
        'relative overflow-hidden border-t',
        isDark ? 'border-paper/15 bg-ink text-paper' : 'border-stone bg-paper-2 text-ink',
      )}
    >
      {isDark ? (
        <>
          <BeaconScene variant={beaconVariant} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/60 to-transparent"
          />
        </>
      ) : null}

      <Container className="relative py-[var(--spacing-section)]">
        <Eyebrow tone={isDark ? 'paper' : 'paper2'}>{eyebrow}</Eyebrow>
        <Heading as="h2" size="title" tone={isDark ? 'paper' : 'ink'} className="mt-5 max-w-[18ch]">
          {heading}
        </Heading>
        <p className={cn('mt-6 max-w-[52ch] text-lead', isDark ? 'text-stone' : 'text-ink-2')}>
          {body}
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-6">
          <ButtonLink href={ROUTES.getAnOffer} size="lg" className="w-full justify-center sm:w-auto">
            {ctaLabel}
          </ButtonLink>
          <div className="space-y-0.5">
            <p className={cn('text-eyebrow uppercase', isDark ? 'text-stone' : 'text-ink-2')}>
              {phoneLabel}
            </p>
            <TrackedPhoneLink
              placement="cta-band"
              className={cn(
                'text-lead font-medium transition-colors duration-300 ease-brand',
                isDark ? 'text-paper hover:text-amber' : 'text-ink hover:text-ink-2',
              )}
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
