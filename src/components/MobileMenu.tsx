'use client';

import {Dialog} from '@base-ui/react/dialog';
import {Menu as MenuIcon, X} from 'lucide-react';
import {m} from 'motion/react';
import {useTranslations} from 'next-intl';
import {useEffect, useState} from 'react';

import {ButtonLink, buttonVariants} from '@/components/Button';
import {Container} from '@/components/Container';
import {LanguageSwitcher} from '@/components/LanguageSwitcher';
import {Logo} from '@/components/Logo';
import {COMPANY} from '@/content/company';
import {ROUTES} from '@/i18n/config';
import {Link, usePathname} from '@/i18n/navigation';
import {NAV_ITEMS} from '@/lib/nav';
import {cn} from '@/lib/utils';
import {useMotion} from '@/motion/MotionProvider';
import {MOTION_EASE} from '@/motion/tokens';

type MobileMenuProps = {
  className?: string;
};

/**
 * Full-screen navigation below the lg breakpoint. Locks Lenis scroll when open,
 * reveals cleanly with a circular clip-path from the top-right trigger and
 * staggers navigation items and language buttons via `motion`.
 */
export function MobileMenu({className}: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const t = useTranslations('common');
  const tNav = useTranslations('nav');
  const {stopScroll, startScroll} = useMotion();

  useEffect(() => {
    if (isOpen) {
      stopScroll();
    } else {
      startScroll();
    }
    return () => {
      startScroll();
    };
  }, [isOpen, stopScroll, startScroll]);

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Trigger
        className={cn(
          buttonVariants({variant: 'ghost', size: 'sm'}),
          'min-h-11 min-w-11 justify-center px-2',
          className,
        )}
        aria-label={t('menuOpen')}
      >
        <MenuIcon aria-hidden className="size-5" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-paper transition-opacity duration-300 ease-brand data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Viewport className="fixed inset-0 z-50">
          <Dialog.Popup className="fixed inset-0 h-dvh w-full overflow-y-auto overscroll-contain bg-paper text-ink transition-[clip-path,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] [clip-path:circle(150%_at_calc(100%_-_2.25rem)_2rem)] data-ending-style:opacity-90 data-ending-style:[clip-path:circle(0px_at_calc(100%_-_2.25rem)_2rem)] data-starting-style:opacity-90 data-starting-style:[clip-path:circle(0px_at_calc(100%_-_2.25rem)_2rem)]">
            <Container className="flex min-h-full flex-col py-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Dialog.Title className="sr-only">{t('menu')}</Dialog.Title>

              <div className="flex h-12 items-center justify-between">
                <Logo label={t('brand', {name: COMPANY.name})} className="h-7 w-auto" />
                <Dialog.Close
                  className={cn(
                    buttonVariants({variant: 'ghost', size: 'sm'}),
                    'min-h-11 min-w-11 justify-center px-2',
                  )}
                  aria-label={t('menuClose')}
                >
                  <X aria-hidden className="size-5" />
                </Dialog.Close>
              </div>

              <nav aria-label={tNav('primaryLabel')} className="mt-6 border-t border-stone sm:mt-8">
                <ul>
                  {NAV_ITEMS.map((item, idx) => {
                    const isActive = pathname === item.href;

                    return (
                      <m.li
                        key={item.href}
                        initial={{opacity: 0, y: 12}}
                        animate={{opacity: 1, y: 0}}
                        transition={{
                          duration: 0.35,
                          delay: 0.08 + idx * 0.05,
                          ease: MOTION_EASE.tupleExpoOut,
                        }}
                        className="border-b border-stone"
                      >
                        <Link
                          href={item.href}
                          onClick={() => setIsOpen(false)}
                          aria-current={isActive ? 'page' : undefined}
                          className={cn(
                            'block py-4 font-display text-heading',
                            isActive ? 'text-ink underline underline-offset-4' : 'text-ink',
                          )}
                        >
                          {tNav(item.key)}
                        </Link>
                      </m.li>
                    );
                  })}
                </ul>
              </nav>

              <m.div
                initial={{opacity: 0, y: 12}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.38, delay: 0.28, ease: MOTION_EASE.tupleExpoOut}}
                className="mt-10"
              >
                <LanguageSwitcher variant="list" onSelect={() => setIsOpen(false)} />
              </m.div>

              <div className="mt-auto pt-10">
                <ButtonLink
                  href={ROUTES.getAnOffer}
                  size="md"
                  className="w-full"
                  onClick={() => setIsOpen(false)}
                >
                  {t('ctaOffer')}
                </ButtonLink>
              </div>
            </Container>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
