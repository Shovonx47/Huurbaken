'use client';

import {useTranslations} from 'next-intl';
import {useEffect, useState} from 'react';

import {ButtonLink} from '@/components/Button';
import {Container} from '@/components/Container';
import {LanguageSwitcher} from '@/components/LanguageSwitcher';
import {Logo} from '@/components/Logo';
import {MobileMenu} from '@/components/MobileMenu';
import {COMPANY} from '@/content/company';
import {ROUTES} from '@/i18n/config';
import {Link, usePathname} from '@/i18n/navigation';
import {NAV_ITEMS} from '@/lib/nav';
import {cn} from '@/lib/utils';

export function Header() {
  const t = useTranslations('common');
  const tNav = useTranslations('nav');
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const update = () => setIsScrolled(window.scrollY > 4);

    update();
    window.addEventListener('scroll', update, {passive: true});

    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b bg-paper transition-colors duration-300 ease-brand',
        isScrolled ? 'border-stone' : 'border-transparent',
      )}
    >
      <Container className="flex h-16 items-center justify-between gap-3 sm:gap-4 lg:h-20">
        <Link href={ROUTES.home} className="shrink-0">
          <Logo label={t('brand', {name: COMPANY.name})} className="h-7 w-auto lg:h-8" />
        </Link>

        <nav aria-label={tNav('primaryLabel')} className="hidden items-center gap-5 xl:flex xl:gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative py-2 text-small font-medium transition-colors duration-300 ease-brand',
                  'after:absolute after:inset-x-0 after:-bottom-px after:h-px after:origin-left after:bg-ink after:transition-transform after:duration-300 after:ease-brand',
                  isActive
                    ? 'text-ink after:scale-x-100'
                    : 'text-ink-2 after:scale-x-0 hover:text-ink hover:after:scale-x-100',
                )}
              >
                {tNav(item.key)}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <LanguageSwitcher className="hidden xl:inline-flex" />
          <ButtonLink
            href={ROUTES.getAnOffer}
            size="sm"
            className="hidden min-h-11 sm:inline-flex"
            aria-label={t('ctaOffer')}
            aria-current={pathname === ROUTES.getAnOffer ? 'page' : undefined}
          >
            {t('ctaOffer')}
          </ButtonLink>
          <MobileMenu className="xl:hidden" />
        </div>
      </Container>
    </header>
  );
}
