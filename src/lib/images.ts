import type {StaticImageData} from 'next/image';

import type {Messages} from '@/i18n/messages';

import brickFacadeAmberBlinds from '../../public/images/brick-facade-amber-blinds.jpg';
import duskApartmentWindows from '../../public/images/dusk-apartment-windows.jpg';
import duskLitBrickWindow from '../../public/images/dusk-lit-brick-window.jpg';
import gruenderzeitCornerFacade from '../../public/images/gruenderzeit-corner-facade.jpg';
import nineteenthCenturyBrickFacade from '../../public/images/nineteenth-century-brick-facade.jpg';
import ochreBalconyApartmentFacade from '../../public/images/ochre-balcony-apartment-facade.jpg';
import ochreResidentialWindows from '../../public/images/ochre-residential-windows.jpg';
import sandstoneAltbauWindows from '../../public/images/sandstone-altbau-windows.jpg';

export type SiteImageKey = keyof Messages['images'];

/**
 * Static image imports keyed identically to `messages/*.json` -> `images`.
 * Keeping them here preserves blur placeholder generation and makes it trivial
 * to verify each photograph is used at most once across the site.
 */
export const SITE_IMAGES: Record<SiteImageKey, StaticImageData> = {
  nineteenthCenturyBrickFacade,
  gruenderzeitCornerFacade,
  sandstoneAltbauWindows,
  ochreResidentialWindows,
  ochreBalconyApartmentFacade,
  brickFacadeAmberBlinds,
  duskLitBrickWindow,
  duskApartmentWindows,
};
