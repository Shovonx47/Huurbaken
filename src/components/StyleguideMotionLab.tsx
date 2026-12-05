'use client';

import {useTranslations} from 'next-intl';

import {Button} from '@/components/Button';
import {Heading} from '@/components/Heading';
import {useMotion} from '@/motion/MotionProvider';
import type {QualityTier} from '@/three/detect';

const TIERS: readonly (QualityTier | 'auto')[] = ['auto', 'low', 'med', 'high'];

/** Interactive Motion & WebGL sandbox rendered inside `/styleguide` (`noindex`). */
export function StyleguideMotionLab() {
  const t = useTranslations('styleguide.motion');
  const {
    reducedMotion,
    setUserReducedMotion,
    qualityTier,
    forcedQuality,
    setForcedQuality,
    showStats,
    setShowStats,
    replayIntro,
    previewTransition,
  } = useMotion();

  const tierLabel = (tier: QualityTier | 'auto') => {
    if (tier === 'auto') return t('qualityAuto');
    if (tier === 'low') return t('qualityLow');
    if (tier === 'med') return t('qualityMed');
    return t('qualityHigh');
  };

  return (
    <div className="space-y-8 rounded-sm border border-stone bg-paper-2 p-6 sm:p-8">
      <div>
        <Heading as="h2" size="heading">
          {t('title')}
        </Heading>
        <p className="mt-2 max-w-[60ch] text-body text-ink-2">{t('description')}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" size="sm" onClick={replayIntro} disabled={reducedMotion}>
          {t('replayIntro')}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => previewTransition('route')}
          disabled={reducedMotion}
        >
          {t('routeTransition')}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => previewTransition('language')}
          disabled={reducedMotion}
        >
          {t('languageTransition')}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          aria-pressed={reducedMotion}
          onClick={() => setUserReducedMotion(!reducedMotion)}
        >
          {t('reduceMotionToggle')}
        </Button>
        {process.env.NODE_ENV !== 'production' ? (
          <Button
            variant="secondary"
            size="sm"
            aria-pressed={showStats}
            onClick={() => setShowStats(!showStats)}
          >
            {t('statsLabel')}
          </Button>
        ) : null}
      </div>

      <div className="border-t border-stone pt-6">
        <p className="flex items-center gap-2 text-eyebrow text-ink-2 uppercase">
          <span>{t('qualityLabel')}</span>
          <span className="font-mono text-ink">{qualityTier}</span>
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {TIERS.map((tier) => (
            <Button
              key={tier}
              variant={forcedQuality === tier ? 'primary' : 'secondary'}
              size="sm"
              aria-pressed={forcedQuality === tier}
              onClick={() => setForcedQuality(tier)}
            >
              {tierLabel(tier)}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
