'use client';

import {Dialog} from '@base-ui/react/dialog';
import {Menu as MenuIcon, X} from 'lucide-react';
import {useTranslations} from 'next-intl';
import {useState} from 'react';

import {buttonVariants} from '@/components/Button';
import {ButtonLink} from '@/components/Button';
import {Container} from '@/components/Container';
import {LanguageSwitcher} from '@/components/LanguageSwitcher';
import {Logo} from '@/components/Logo';
import {COMPANY} from '@/content/company';
import {ROUTES} from '@/i18n/config';
import {Link} from '@/i18n/navigation';
import {NAV_ITEMS} from '@/lib/nav';
import {cn} from '@/lib/utils';

type MobileMenuProps = {
  className?: string;
};

/**
 * Full-screen navigation below the lg breakpoint. Base UI Dialog supplies the
 * focus trap, ESC handling and scroll lock; the long German labels get a whole
 * row each instead of being squeezed into a header bar.
 */
export function MobileMenu({className}: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const t = useTranslations('common');
  const tNav = useTranslations('nav');

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Trigger
        className={cn(buttonVariants({variant: 'ghost', size: 'sm'}), 'px-2', className)}
        aria-label={t('menuOpen')}
      >
        <MenuIcon aria-hidden className="size-5" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-paper transition-opacity duration-300 ease-brand data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Viewport className="fixed inset-0 z-50">
          <Dialog.Popup className="fixed inset-0 h-dvh w-full overflow-y-auto bg-paper text-ink transition-opacity duration-300 ease-brand data-ending-style:opacity-0 data-starting-style:opacity-0">
            <Container className="flex min-h-full flex-col py-4">
              <Dialog.Title className="sr-only">{t('menu')}</Dialog.Title>

              <div className="flex h-12 items-center justify-between">
                <Logo label={t('brand', {name: COMPANY.name})} className="h-7 w-auto" />
                <Dialog.Close
                  className={cn(buttonVariants({variant: 'ghost', size: 'sm'}), 'px-2')}
                  aria-label={t('menuClose')}
                >
                  <X aria-hidden className="size-5" />
                </Dialog.Close>
              </div>

              <nav aria-label={tNav('primaryLabel')} className="mt-8 border-t border-stone">
                <ul>
                  {NAV_ITEMS.map((item) => (
                    <li key={item.href} className="border-b border-stone">
                      <Link
                        href={item.href}
                        onClick={() => setIsOpen(false)}
                        aria-current={undefined}
                        className="block py-4 font-display text-heading text-ink"
                      >
                        {tNav(item.key)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="mt-10">
                <LanguageSwitcher variant="list" onSelect={() => setIsOpen(false)} />
              </div>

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
