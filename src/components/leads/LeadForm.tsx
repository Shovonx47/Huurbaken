'use client';

import {zodResolver} from '@hookform/resolvers/zod';
import {Turnstile, type TurnstileInstance, type TurnstileLangCode} from '@marsidev/react-turnstile';
import {AnimatePresence, m} from 'motion/react';
import {useFormatter, useLocale, useTranslations} from 'next-intl';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {useForm, useWatch} from 'react-hook-form';

import {issueLeadFormSessionAction, submitLeadAction} from '@/app/actions/leads';
import {Button} from '@/components/Button';
import {TrackedPhoneLink} from '@/components/TrackedContactLink';
import {LitWindowProgress} from '@/components/leads/LitWindowProgress';
import {COMPANY} from '@/content/company';
import {Link, useRouter} from '@/i18n/client-navigation';
import {ROUTES, type Locale} from '@/i18n/config';
import {trackEvent} from '@/lib/analytics';
import {clientEnv} from '@/lib/env-client';
import {
  CONTACT_TIME_OPTIONS,
  LEAD_DEFAULT_VALUES,
  OCCUPANCY_OPTIONS,
  PROPERTY_TYPES,
  STEP_FIELD_NAMES,
  TIMEFRAME_OPTIONS,
  leadFormSchema,
  type LeadFormValues,
  type LeadSourceData,
} from '@/lib/leads/schema';
import {cn} from '@/lib/utils';
import {useMotion} from '@/motion/MotionProvider';
import {MOTION_DURATION, MOTION_EASE} from '@/motion/tokens';

export const LEAD_DRAFT_STORAGE_KEY = 'huurbaken-lead-draft';

const STEP_TITLE_KEYS = ['property', 'details', 'contact'] as const;

type ServerErrorCode = 'tooFast' | 'turnstileFailed' | 'rateLimited' | 'validationFailed' | 'unavailable';

type ErrorSummaryItem = {
  field: keyof LeadFormValues;
  inputId: string;
  messageKey: string;
};

const FIELD_INPUT_IDS: Record<keyof LeadFormValues, string> = {
  propertyType: 'lead-propertyType-0',
  units: 'lead-units',
  city: 'lead-city',
  postcode: 'lead-postcode',
  occupancy: 'lead-occupancy-0',
  monthlyRentEur: 'lead-monthlyRentEur',
  timeframe: 'lead-timeframe',
  message: 'lead-message',
  name: 'lead-name',
  email: 'lead-email',
  phone: 'lead-phone',
  contactTime: 'lead-contactTime',
  consent: 'lead-consent',
};

const TURNSTILE_LOCALE_MAP: Record<Locale, TurnstileLangCode> = {
  nl: 'nl',
  en: 'en',
  de: 'de',
  fr: 'fr',
  it: 'it',
  es: 'es',
};

function findStepForField(fieldName: string): number {
  for (let i = 0; i < STEP_FIELD_NAMES.length; i += 1) {
    if ((STEP_FIELD_NAMES[i] as readonly string[]).includes(fieldName)) {
      return i;
    }
  }
  return 0;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

type LeadFormProps = {
  initialConfigured: boolean;
};

export function LeadForm({initialConfigured}: LeadFormProps) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const format = useFormatter();
  const t = useTranslations('leadForm');
  const tCommon = useTranslations('common');
  const {reducedMotion} = useMotion();

  const [step, setStep] = useState(0);
  const [stepDirection, setStepDirection] = useState<1 | -1>(1);
  const [isConfigured, setIsConfigured] = useState(
    initialConfigured && Boolean(clientEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY),
  );
  const [honeypot, setHoneypot] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [serverError, setServerError] = useState<ServerErrorCode | null>(null);
  const [errorSummary, setErrorSummary] = useState<ErrorSummaryItem[]>([]);
  const [liveMessage, setLiveMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [turnstileSize, setTurnstileSize] = useState<'flexible' | 'compact'>('flexible');

  const turnstileRef = useRef<TurnstileInstance | undefined>(undefined);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const idempotencyKeyRef = useRef<string>('');
  const startTokenRef = useRef<string>('');
  const startTokenPromiseRef = useRef<Promise<string | null> | null>(null);
  const sourceRef = useRef<LeadSourceData | undefined>(undefined);
  const formStartedRef = useRef(false);
  const submittingRef = useRef(false);
  const submittedRef = useRef(false);
  const draftHydratedRef = useRef(false);

  const {
    register,
    control,
    trigger,
    getValues,
    reset,
    setError,
    handleSubmit,
    formState: {errors},
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: LEAD_DEFAULT_VALUES,
    mode: 'onTouched',
  });

  const watchedAll = useWatch({control});
  const messageValue = watchedAll.message ?? '';
  const watchedPropertyType = watchedAll.propertyType;
  const watchedOccupancy = watchedAll.occupancy;

  const stepsMeta = useMemo(
    () =>
      STEP_TITLE_KEYS.map((key) => ({
        number: t(`steps.${key}.number`),
        title: t(`steps.${key}.title`),
      })),
    [t],
  );

  // Hydrate draft from sessionStorage, issue signed start token, and record UTM source metadata once.
  useEffect(() => {
    idempotencyKeyRef.current = generateIdempotencyKey();

    try {
      const params = new URLSearchParams(window.location.search);
      sourceRef.current = {
        landingPath: window.location.pathname,
        referrer: document.referrer ? document.referrer.slice(0, 500) : undefined,
        utmSource: params.get('utm_source')?.slice(0, 120) || undefined,
        utmMedium: params.get('utm_medium')?.slice(0, 120) || undefined,
        utmCampaign: params.get('utm_campaign')?.slice(0, 120) || undefined,
      };
    } catch {
      sourceRef.current = undefined;
    }

    try {
      const rawDraft = window.sessionStorage.getItem(LEAD_DRAFT_STORAGE_KEY);
      if (rawDraft) {
        const parsed = JSON.parse(rawDraft) as {step?: number; values?: Partial<LeadFormValues>};
        if (parsed.values && typeof parsed.values === 'object') {
          reset({
            ...LEAD_DEFAULT_VALUES,
            ...parsed.values,
            consent: false,
          });
        }
        if (typeof parsed.step === 'number' && parsed.step >= 0 && parsed.step <= 2) {
          queueMicrotask(() => setStep(parsed.step as number));
        }
      }
    } catch {
      // Ignore malformed draft
    } finally {
      draftHydratedRef.current = true;
    }

    startTokenPromiseRef.current = issueLeadFormSessionAction()
      .then((res) => {
        if (!res.ok) {
          setIsConfigured(false);
          return null;
        }
        startTokenRef.current = res.startToken;
        return res.startToken;
      })
      .catch(() => {
        return null;
      });
  }, [reset]);

  // Keep the Turnstile widget inside the form on the narrowest phones.
  useEffect(() => {
    const query = window.matchMedia('(max-width: 371px)');
    const update = () => setTurnstileSize(query.matches ? 'compact' : 'flexible');
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  // Persist non-consent draft values across reloads and locale switches until submitted.
  useEffect(() => {
    if (!draftHydratedRef.current || submittedRef.current) {
      return;
    }
    try {
      const {consent: _discardConsent, ...rest} = watchedAll;
      void _discardConsent;
      window.sessionStorage.setItem(
        LEAD_DRAFT_STORAGE_KEY,
        JSON.stringify({step, values: rest}),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [step, watchedAll]);

  const markFormStarted = useCallback(() => {
    if (formStartedRef.current) return;
    formStartedRef.current = true;
    trackEvent({event: 'form_start', locale});
  }, [locale]);

  const focusStepHeading = useCallback(() => {
    requestAnimationFrame(() => {
      stepHeadingRef.current?.focus();
    });
  }, []);

  const focusErrorSummary = useCallback(() => {
    requestAnimationFrame(() => {
      errorSummaryRef.current?.focus();
    });
  }, []);

  const resolveErrorText = useCallback(
    (messageKey: string | undefined): string => {
      if (!messageKey) return t('errors.genericRequired');
      try {
        return t(`errors.${messageKey}` as Parameters<typeof t>[0], {
          maxUnits: COMPANY.maxUnits,
          maxLength: COMPANY.maxMessageLength,
        });
      } catch {
        return t('errors.genericRequired');
      }
    },
    [t],
  );

  const collectStepSummary = useCallback(
    (targetStep: number): ErrorSummaryItem[] => {
      const stepFields = STEP_FIELD_NAMES[targetStep] as readonly (keyof LeadFormValues)[];
      const parsed = leadFormSchema.safeParse(getValues());
      if (parsed.success) return [];

      const seen = new Set<keyof LeadFormValues>();
      const items: ErrorSummaryItem[] = [];
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof LeadFormValues | undefined;
        if (!field || !stepFields.includes(field) || seen.has(field)) {
          continue;
        }
        seen.add(field);
        items.push({
          field,
          inputId: FIELD_INPUT_IDS[field],
          messageKey: issue.message,
        });
      }
      return items;
    },
    [getValues],
  );

  const handleNextStep = useCallback(async () => {
    markFormStarted();
    setServerError(null);
    const fields = STEP_FIELD_NAMES[step] as unknown as (keyof LeadFormValues)[];
    const valid = await trigger(fields, {shouldFocus: false});
    const summary = valid ? [] : collectStepSummary(step);

    if (!valid) {
      setErrorSummary(
        summary.length > 0
          ? summary
          : fields
              .filter((f) => Boolean(errors[f]?.message))
              .map((f) => ({
                field: f,
                inputId: FIELD_INPUT_IDS[f],
                messageKey: String(errors[f]?.message ?? 'genericRequired'),
              })),
      );
      setLiveMessage(t('errorSummaryTitle'));
      focusErrorSummary();
      return;
    }

    setErrorSummary([]);
    const nextStep = Math.min(2, step + 1);
    trackEvent({event: 'form_step_complete', step: step + 1, locale});
    setStepDirection(1);
    setStep(nextStep);
    setLiveMessage(t('stepAnnouncement', {current: nextStep + 1, total: 3, title: stepsMeta[nextStep].title}));
    focusStepHeading();
  }, [
    collectStepSummary,
    errors,
    focusErrorSummary,
    focusStepHeading,
    locale,
    markFormStarted,
    step,
    stepsMeta,
    t,
    trigger,
  ]);

  const handleBackStep = useCallback(() => {
    setErrorSummary([]);
    setServerError(null);
    const prevStep = Math.max(0, step - 1);
    setStepDirection(-1);
    setStep(prevStep);
    setLiveMessage(t('stepAnnouncement', {current: prevStep + 1, total: 3, title: stepsMeta[prevStep].title}));
    focusStepHeading();
  }, [focusStepHeading, step, stepsMeta, t]);

  const onValidSubmit = useCallback(
    async (values: LeadFormValues) => {
      if (submittingRef.current) return;
      setServerError(null);
      setErrorSummary([]);

      if (!turnstileToken) {
        setServerError('turnstileFailed');
        setLiveMessage(t('serverErrors.turnstileFailed'));
        focusErrorSummary();
        return;
      }

      submittingRef.current = true;
      setIsSubmitting(true);

      try {
        let tokenToUse = startTokenRef.current;
        if (!tokenToUse && startTokenPromiseRef.current) {
          tokenToUse = (await startTokenPromiseRef.current) ?? '';
        }

        const result = await submitLeadAction({
          locale,
          values,
          honeypot,
          startToken: tokenToUse,
          turnstileToken,
          idempotencyKey: idempotencyKeyRef.current || generateIdempotencyKey(),
          source: sourceRef.current,
          estimate: null,
        });

        if (result.ok) {
          submittedRef.current = true;
          try {
            window.sessionStorage.removeItem(LEAD_DRAFT_STORAGE_KEY);
          } catch {
            // Ignore storage removal errors
          }
          trackEvent({event: 'lead_submit', reference: result.reference, locale});
          router.push({
            pathname: ROUTES.thankYou,
            query: {ref: result.reference},
          });
          return;
        }

        if (result.formError === 'validationFailed' && result.fieldErrors) {
          const items: ErrorSummaryItem[] = [];
          let earliestStep = 2;
          for (const [field, msgKey] of Object.entries(result.fieldErrors)) {
            const key = field as keyof LeadFormValues;
            setError(key, {type: 'server', message: msgKey});
            earliestStep = Math.min(earliestStep, findStepForField(field));
            if (key in FIELD_INPUT_IDS) {
              items.push({field: key, inputId: FIELD_INPUT_IDS[key], messageKey: msgKey});
            }
          }
          if (earliestStep !== step) {
            setStep(earliestStep);
          }
          setErrorSummary(items);
          setServerError('validationFailed');
          setLiveMessage(t('errorSummaryTitle'));
          focusErrorSummary();
          return;
        }

        if (result.formError === 'turnstileFailed') {
          setTurnstileToken('');
          turnstileRef.current?.reset();
        }
        if (result.formError === 'unavailable') {
          setIsConfigured(false);
        }

        setServerError(result.formError);
        setLiveMessage(t(`serverErrors.${result.formError}`));
        focusErrorSummary();
      } catch {
        setServerError('unavailable');
        setLiveMessage(t('serverErrors.unavailable'));
        focusErrorSummary();
      } finally {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [
      focusErrorSummary,
      honeypot,
      locale,
      router,
      setError,
      step,
      t,
      turnstileToken,
    ],
  );

  const onInvalidSubmit = useCallback(() => {
    const summary = collectStepSummary(step);
    setErrorSummary(summary);
    setLiveMessage(t('errorSummaryTitle'));
    focusErrorSummary();
  }, [collectStepSummary, focusErrorSummary, step, t]);

  const handleFormKeyDown = useCallback(
    (event: KeyboardEvent<HTMLFormElement>) => {
      if (event.key !== 'Enter') return;
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.tagName === 'TEXTAREA' || target.tagName === 'BUTTON' || target.tagName === 'A') {
        return;
      }
      if (step < 2) {
        event.preventDefault();
        void handleNextStep();
      }
    },
    [handleNextStep, step],
  );

  if (!isConfigured || serverError === 'unavailable') {
    return (
      <div
        role="alert"
        className="rounded-sm border border-brick/40 bg-paper-2 p-6 text-ink sm:p-8"
      >
        <p className="font-display text-heading font-normal text-ink">
          {t('unavailable.title')}
        </p>
        <p className="mt-3 text-body text-ink-2">
          {t('unavailable.body', {phone: COMPANY.phone})}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-6">
          <div>
            <p className="text-eyebrow text-muted uppercase">{tCommon('phoneLabel')}</p>
            <TrackedPhoneLink
              placement="lead-form-unavailable"
              className="mt-1 inline-flex min-h-[44px] items-center text-lead font-medium text-ink underline decoration-stone underline-offset-4 hover:decoration-ink"
            />
          </div>
          <div>
            <p className="text-eyebrow text-muted uppercase">{tCommon('emailLabel')}</p>
            <a
              href={`mailto:${COMPANY.email}`}
              className="mt-1 inline-flex min-h-[44px] items-center text-lead font-medium text-ink underline decoration-stone underline-offset-4 hover:decoration-ink"
            >
              {COMPANY.email}
            </a>
          </div>
        </div>
      </div>
    );
  }

  const stepKey = STEP_TITLE_KEYS[step];
  const slideOffset = reducedMotion ? 0 : stepDirection * 18;
  const siteKey = clientEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

  return (
    <div className="rounded-sm border border-stone bg-paper-2/40 p-5 sm:p-8">
      <LitWindowProgress
        steps={stepsMeta}
        currentStep={step}
        ariaLabel={t('progressAriaLabel')}
      />

      <p className="sr-only" aria-live="polite">
        {liveMessage}
      </p>

      {(errorSummary.length > 0 || (serverError && serverError !== 'validationFailed')) && (
        <div
          ref={errorSummaryRef}
          tabIndex={-1}
          role="alert"
          aria-labelledby="lead-error-summary-heading"
          className="mb-6 rounded-sm border border-brick/50 bg-paper p-5 text-ink focus:outline-2 focus:outline-offset-2 focus:outline-ink"
        >
          <p id="lead-error-summary-heading" className="text-body font-medium text-brick">
            {serverError && serverError !== 'validationFailed'
              ? t(`serverErrors.${serverError}`)
              : t('errorSummaryTitle')}
          </p>
          {errorSummary.length > 0 ? (
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-small">
              {errorSummary.map((item) => (
                <li key={item.field}>
                  <a
                    href={`#${item.inputId}`}
                    onClick={(event) => {
                      event.preventDefault();
                      document.getElementById(item.inputId)?.focus();
                    }}
                    className="underline decoration-brick/60 underline-offset-2 hover:text-brick"
                  >
                    {resolveErrorText(item.messageKey)}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}

      <form
        noValidate
        onChange={markFormStarted}
        onKeyDown={handleFormKeyDown}
        onSubmit={(event) => {
          void handleSubmit(onValidSubmit, onInvalidSubmit)(event);
        }}
        className="relative"
      >
        {/* Honeypot field kept out of the tab order and away from assistive tech */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
        >
          <label htmlFor="lead-company-url">{t('honeypotLabel')}</label>
          <input
            id="lead-company-url"
            name="companyUrl"
            type="text"
            autoComplete="off"
            tabIndex={-1}
            value={honeypot}
            onChange={(event) => setHoneypot(event.target.value)}
          />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={step}
            initial={{opacity: reducedMotion ? 1 : 0, x: slideOffset}}
            animate={{opacity: 1, x: 0}}
            exit={{opacity: reducedMotion ? 1 : 0, x: -slideOffset}}
            transition={
              reducedMotion
                ? {duration: 0}
                : {duration: MOTION_DURATION.fast, ease: MOTION_EASE.tuplePower3Out}
            }
            className="space-y-6"
          >
            <div>
              <h2
                ref={stepHeadingRef}
                tabIndex={-1}
                className="font-display text-heading font-normal text-ink focus:outline-none"
              >
                {t(`steps.${stepKey}.heading`)}
              </h2>
              <p className="mt-1.5 text-small text-ink-2">{t(`steps.${stepKey}.lead`)}</p>
            </div>

            {step === 0 ? (
              <div className="space-y-6">
                <fieldset>
                  <legend className="text-small font-medium text-ink">
                    {t('fields.propertyType.label')}
                  </legend>
                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {PROPERTY_TYPES.map((option, index) => {
                      const id = index === 0 ? 'lead-propertyType-0' : `lead-propertyType-${option}`;
                      const checked = watchedPropertyType === option;
                      return (
                        <label
                          key={option}
                          htmlFor={id}
                          className={cn(
                            'flex min-h-[44px] cursor-pointer items-center gap-3 rounded-sm border px-4 py-3 text-small transition-colors duration-150 ease-brand focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink',
                            checked
                              ? 'border-ink bg-paper font-medium text-ink'
                              : 'border-stone bg-paper text-ink-2 hover:border-ink/50',
                          )}
                        >
                          <input
                            id={id}
                            type="radio"
                            value={option}
                            {...register('propertyType')}
                            className="size-4 shrink-0 accent-ink"
                          />
                          <span>{t(`fields.propertyType.options.${option}`)}</span>
                        </label>
                      );
                    })}
                  </div>
                  {errors.propertyType ? (
                    <p id="lead-propertyType-error" className="mt-1.5 text-small text-brick">
                      {resolveErrorText(errors.propertyType.message)}
                    </p>
                  ) : null}
                </fieldset>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="lead-units" className="block text-small font-medium text-ink">
                      {t('fields.units.label')}
                    </label>
                    <input
                      id="lead-units"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={COMPANY.maxUnits}
                      placeholder={t('fields.units.placeholder')}
                      aria-invalid={errors.units ? 'true' : undefined}
                      aria-describedby={errors.units ? 'lead-units-error' : undefined}
                      {...register('units')}
                      className="mt-1.5 min-h-[44px] w-full rounded-sm border border-stone bg-paper px-3.5 py-2.5 text-body text-ink placeholder:text-muted focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-ink"
                    />
                    {errors.units ? (
                      <p id="lead-units-error" className="mt-1.5 text-small text-brick">
                        {resolveErrorText(errors.units.message)}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label htmlFor="lead-postcode" className="block text-small font-medium text-ink">
                      {t('fields.postcode.label')}
                    </label>
                    <input
                      id="lead-postcode"
                      type="text"
                      autoComplete="postal-code"
                      placeholder={t('fields.postcode.placeholder')}
                      aria-invalid={errors.postcode ? 'true' : undefined}
                      aria-describedby={
                        errors.postcode ? 'lead-postcode-error' : 'lead-postcode-hint'
                      }
                      {...register('postcode')}
                      className="mt-1.5 min-h-[44px] w-full rounded-sm border border-stone bg-paper px-3.5 py-2.5 text-body text-ink placeholder:text-muted focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-ink"
                    />
                    <p id="lead-postcode-hint" className="mt-1 text-small text-muted">
                      {t('fields.postcode.hint')}
                    </p>
                    {errors.postcode ? (
                      <p id="lead-postcode-error" className="mt-1 text-small text-brick">
                        {resolveErrorText(errors.postcode.message)}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label htmlFor="lead-city" className="block text-small font-medium text-ink">
                    {t('fields.city.label')}
                  </label>
                  <input
                    id="lead-city"
                    type="text"
                    autoComplete="address-level2"
                    placeholder={t('fields.city.placeholder')}
                    aria-invalid={errors.city ? 'true' : undefined}
                    aria-describedby={errors.city ? 'lead-city-error' : undefined}
                    {...register('city')}
                    className="mt-1.5 min-h-[44px] w-full rounded-sm border border-stone bg-paper px-3.5 py-2.5 text-body text-ink placeholder:text-muted focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-ink"
                  />
                  {errors.city ? (
                    <p id="lead-city-error" className="mt-1.5 text-small text-brick">
                      {resolveErrorText(errors.city.message)}
                    </p>
                  ) : null}
                </div>

                <fieldset>
                  <legend className="text-small font-medium text-ink">
                    {t('fields.occupancy.label')}
                  </legend>
                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {OCCUPANCY_OPTIONS.map((option, index) => {
                      const id = index === 0 ? 'lead-occupancy-0' : `lead-occupancy-${option}`;
                      const checked = watchedOccupancy === option;
                      return (
                        <label
                          key={option}
                          htmlFor={id}
                          className={cn(
                            'flex min-h-[44px] cursor-pointer items-center gap-3 rounded-sm border px-4 py-3 text-small transition-colors duration-150 ease-brand focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink',
                            checked
                              ? 'border-ink bg-paper font-medium text-ink'
                              : 'border-stone bg-paper text-ink-2 hover:border-ink/50',
                          )}
                        >
                          <input
                            id={id}
                            type="radio"
                            value={option}
                            {...register('occupancy')}
                            className="size-4 shrink-0 accent-ink"
                          />
                          <span>{t(`fields.occupancy.options.${option}`)}</span>
                        </label>
                      );
                    })}
                  </div>
                  {errors.occupancy ? (
                    <p id="lead-occupancy-error" className="mt-1.5 text-small text-brick">
                      {resolveErrorText(errors.occupancy.message)}
                    </p>
                  ) : null}
                </fieldset>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="space-y-6">
                <div>
                  <label
                    htmlFor="lead-monthlyRentEur"
                    className="block text-small font-medium text-ink"
                  >
                    {t('fields.monthlyRentEur.label')}
                  </label>
                  <input
                    id="lead-monthlyRentEur"
                    type="text"
                    inputMode="decimal"
                    placeholder={t('fields.monthlyRentEur.placeholder')}
                    aria-invalid={errors.monthlyRentEur ? 'true' : undefined}
                    aria-describedby={
                      errors.monthlyRentEur
                        ? 'lead-monthlyRentEur-error'
                        : 'lead-monthlyRentEur-hint'
                    }
                    {...register('monthlyRentEur')}
                    className="mt-1.5 min-h-[44px] w-full rounded-sm border border-stone bg-paper px-3.5 py-2.5 text-body text-ink placeholder:text-muted focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-ink"
                  />
                  <p id="lead-monthlyRentEur-hint" className="mt-1 text-small text-muted">
                    {t('fields.monthlyRentEur.hint')}
                  </p>
                  {errors.monthlyRentEur ? (
                    <p id="lead-monthlyRentEur-error" className="mt-1 text-small text-brick">
                      {resolveErrorText(errors.monthlyRentEur.message)}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="lead-timeframe" className="block text-small font-medium text-ink">
                    {t('fields.timeframe.label')}
                  </label>
                  <select
                    id="lead-timeframe"
                    {...register('timeframe')}
                    className="mt-1.5 min-h-[44px] w-full rounded-sm border border-stone bg-paper px-3.5 py-2.5 text-body text-ink focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-ink"
                  >
                    <option value="">{t('fields.timeframe.placeholder')}</option>
                    {TIMEFRAME_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {t(`fields.timeframe.options.${option}`)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-4">
                    <label htmlFor="lead-message" className="block text-small font-medium text-ink">
                      {t('fields.message.label')}
                    </label>
                    <span className="font-mono text-small text-muted">
                      {t('fields.message.counter', {
                        count: format.number(messageValue.length, 'integer'),
                        max: format.number(COMPANY.maxMessageLength, 'integer'),
                      })}
                    </span>
                  </div>
                  <textarea
                    id="lead-message"
                    rows={4}
                    maxLength={COMPANY.maxMessageLength}
                    placeholder={t('fields.message.placeholder')}
                    aria-invalid={errors.message ? 'true' : undefined}
                    aria-describedby={errors.message ? 'lead-message-error' : undefined}
                    {...register('message')}
                    className="mt-1.5 w-full rounded-sm border border-stone bg-paper px-3.5 py-2.5 text-body text-ink placeholder:text-muted focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-ink"
                  />
                  {errors.message ? (
                    <p id="lead-message-error" className="mt-1 text-small text-brick">
                      {resolveErrorText(errors.message.message)}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-6">
                <div>
                  <label htmlFor="lead-name" className="block text-small font-medium text-ink">
                    {t('fields.name.label')}
                  </label>
                  <input
                    id="lead-name"
                    type="text"
                    autoComplete="name"
                    placeholder={t('fields.name.placeholder')}
                    aria-invalid={errors.name ? 'true' : undefined}
                    aria-describedby={errors.name ? 'lead-name-error' : undefined}
                    {...register('name')}
                    className="mt-1.5 min-h-[44px] w-full rounded-sm border border-stone bg-paper px-3.5 py-2.5 text-body text-ink placeholder:text-muted focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-ink"
                  />
                  {errors.name ? (
                    <p id="lead-name-error" className="mt-1.5 text-small text-brick">
                      {resolveErrorText(errors.name.message)}
                    </p>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="lead-email" className="block text-small font-medium text-ink">
                      {t('fields.email.label')}
                    </label>
                    <input
                      id="lead-email"
                      type="email"
                      autoComplete="email"
                      placeholder={t('fields.email.placeholder')}
                      aria-invalid={errors.email ? 'true' : undefined}
                      aria-describedby={errors.email ? 'lead-email-error' : undefined}
                      {...register('email')}
                      className="mt-1.5 min-h-[44px] w-full rounded-sm border border-stone bg-paper px-3.5 py-2.5 text-body text-ink placeholder:text-muted focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-ink"
                    />
                    {errors.email ? (
                      <p id="lead-email-error" className="mt-1.5 text-small text-brick">
                        {resolveErrorText(errors.email.message)}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label htmlFor="lead-phone" className="block text-small font-medium text-ink">
                      {t('fields.phone.label')}
                    </label>
                    <input
                      id="lead-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder={t('fields.phone.placeholder')}
                      aria-invalid={errors.phone ? 'true' : undefined}
                      aria-describedby={errors.phone ? 'lead-phone-error' : 'lead-phone-hint'}
                      {...register('phone')}
                      className="mt-1.5 min-h-[44px] w-full rounded-sm border border-stone bg-paper px-3.5 py-2.5 text-body text-ink placeholder:text-muted focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-ink"
                    />
                    <p id="lead-phone-hint" className="mt-1 text-small text-muted">
                      {t('fields.phone.hint')}
                    </p>
                    {errors.phone ? (
                      <p id="lead-phone-error" className="mt-1 text-small text-brick">
                        {resolveErrorText(errors.phone.message)}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label htmlFor="lead-contactTime" className="block text-small font-medium text-ink">
                    {t('fields.contactTime.label')}
                  </label>
                  <select
                    id="lead-contactTime"
                    {...register('contactTime')}
                    className="mt-1.5 min-h-[44px] w-full rounded-sm border border-stone bg-paper px-3.5 py-2.5 text-body text-ink focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-ink"
                  >
                    <option value="">{t('fields.contactTime.placeholder')}</option>
                    {CONTACT_TIME_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {t(`fields.contactTime.options.${option}`)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-3 rounded-sm border border-stone bg-paper p-4">
                  <label
                    htmlFor="lead-consent"
                    className="flex min-h-[44px] cursor-pointer items-start gap-3 text-small text-ink"
                  >
                    <input
                      id="lead-consent"
                      type="checkbox"
                      aria-invalid={errors.consent ? 'true' : undefined}
                      aria-describedby={errors.consent ? 'lead-consent-error' : 'lead-consent-note'}
                      {...register('consent')}
                      className="mt-1 size-5 shrink-0 accent-ink"
                    />
                    <span>
                      {t.rich('fields.consent.label', {
                        privacy: (chunks) => (
                          <Link
                            href={ROUTES.privacy}
                            className="font-medium text-ink underline decoration-stone underline-offset-4 hover:decoration-ink"
                          >
                            {chunks}
                          </Link>
                        ),
                      })}
                    </span>
                  </label>
                  <p id="lead-consent-note" className="pl-8 text-small text-muted">
                    {t('fields.consent.note', {
                      months: COMPANY.leadRetentionMonths,
                      privacyEmail: COMPANY.privacyEmail,
                    })}
                  </p>
                  {errors.consent ? (
                    <p id="lead-consent-error" className="pl-8 text-small text-brick">
                      {resolveErrorText(errors.consent.message)}
                    </p>
                  ) : null}
                </div>

                <div
                  id="lead-turnstile"
                  data-turnstile-ready={turnstileToken ? 'true' : 'false'}
                  className="pt-1"
                >
                  <Turnstile
                    key={turnstileSize}
                    ref={turnstileRef}
                    siteKey={siteKey}
                    options={{
                      language: TURNSTILE_LOCALE_MAP[locale],
                      theme: 'light',
                      size: turnstileSize,
                    }}
                    onSuccess={(token) => {
                      setTurnstileToken(token);
                      if (serverError === 'turnstileFailed') {
                        setServerError(null);
                      }
                    }}
                    onExpire={() => setTurnstileToken('')}
                    onError={() => setTurnstileToken('')}
                  />
                </div>
              </div>
            ) : null}
          </m.div>
        </AnimatePresence>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-stone pt-6">
          {step > 0 ? (
            <Button
              type="button"
              variant="secondary"
              onClick={handleBackStep}
              disabled={isSubmitting}
              className="min-h-[44px] w-full sm:w-auto"
            >
              {t('actions.back')}
            </Button>
          ) : (
            <span />
          )}

          {step < 2 ? (
            <Button type="button" onClick={handleNextStep} className="min-h-[44px] w-full sm:w-auto">
              {t('actions.next')}
            </Button>
          ) : (
            <Button type="submit" disabled={isSubmitting} className="min-h-[44px] w-full sm:w-auto">
              {isSubmitting ? t('actions.submitting') : t('actions.submit')}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
