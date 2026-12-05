import {ROUTES, type RoutePath} from '@/i18n/config';
import type {Messages} from '@/i18n/messages';

export type NavItem = {
  href: RoutePath;
  /** Key inside the `nav` namespace; typed, so a renamed key fails to compile. */
  key: keyof Messages['nav'];
};

/** Primary navigation, shared by the header, the mobile menu and the footer. */
export const NAV_ITEMS: readonly NavItem[] = [
  {href: ROUTES.howItWorks, key: 'howItWorks'},
  {href: ROUTES.whyHuurbaken, key: 'whyHuurbaken'},
  {href: ROUTES.faq, key: 'faq'},
  {href: ROUTES.about, key: 'about'},
];
