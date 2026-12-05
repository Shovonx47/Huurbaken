import {parsePhoneNumberFromString} from 'libphonenumber-js';
import {z} from 'zod';

import {COMPANY} from '@/content/company';

export const PROPERTY_TYPES = [
  'single_apartment',
  'apartment_building',
  'mixed_use',
  'portfolio',
  'other',
] as const;

export const OCCUPANCY_OPTIONS = ['fully_rented', 'partly_rented', 'vacant'] as const;

export const TIMEFRAME_OPTIONS = [
  'asap',
  'within_3_months',
  '6_months_plus',
  'exploring',
] as const;

export const CONTACT_TIME_OPTIONS = ['morning', 'afternoon', 'evening', 'any'] as const;

export const AREA_TIERS = ['amsterdam', 'randstad', 'netherlands'] as const;
export const CONDITION_LEVELS = ['good', 'average', 'needs_work'] as const;

export type PropertyType = (typeof PROPERTY_TYPES)[number];
export type OccupancyOption = (typeof OCCUPANCY_OPTIONS)[number];
export type TimeframeOption = (typeof TIMEFRAME_OPTIONS)[number];
export type ContactTimeOption = (typeof CONTACT_TIME_OPTIONS)[number];
export type AreaTier = (typeof AREA_TIERS)[number];
export type ConditionLevel = (typeof CONDITION_LEVELS)[number];

/** Normalises a valid Dutch postcode (`1017eg` / `1017  EG`) into `1017 EG`. Returns `null` if invalid. */
export function normalizeDutchPostcode(raw: string): string | null {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  const match = /^([1-9]\d{3})([A-Z]{2})$/.exec(cleaned);
  if (!match) {
    return null;
  }
  return `${match[1]} ${match[2]}`;
}

/** Parses international or Dutch telephone numbers (default region NL) to E.164 format. */
export function normalizePhoneToE164(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  const parsed = parsePhoneNumberFromString(trimmed, 'NL');
  if (!parsed || !parsed.isValid()) {
    return null;
  }
  return parsed.format('E.164');
}

/**
 * Parses locale-formatted monthly euro rent input (`4.500`, `4,500.50`, `4500,50`)
 * into whole integer cents. Returns `null` when blank or `NaN` when invalid.
 */
export function parseEuroToCents(raw: string): number | null {
  const stripped = raw.replace(/[\s\u00a0€]/g, '');
  if (!stripped) {
    return null;
  }

  let normalized = stripped;
  const lastComma = stripped.lastIndexOf(',');
  const lastDot = stripped.lastIndexOf('.');

  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) {
      normalized = stripped.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = stripped.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    const decimals = stripped.length - lastComma - 1;
    normalized = decimals === 3 ? stripped.replace(/,/g, '') : stripped.replace(',', '.');
  } else if (lastDot !== -1) {
    const decimals = stripped.length - lastDot - 1;
    if (decimals === 3) {
      normalized = stripped.replace(/\./g, '');
    }
  }

  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    return Number.NaN;
  }

  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100_000_000) {
    return Number.NaN;
  }
  return Math.round(parsed * 100);
}

/** Strict reference format validator (`HB-` + 6 unambiguous uppercase chars). */
export const LEAD_REFERENCE_PATTERN = /^HB-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/;

export function isValidLeadReference(value: string | undefined): value is string {
  return Boolean(value && LEAD_REFERENCE_PATTERN.test(value));
}

export const leadEstimateSchema = z.object({
  areaTier: z.enum(AREA_TIERS),
  condition: z.enum(CONDITION_LEVELS),
  propertyType: z.enum(PROPERTY_TYPES),
  monthlyRentCents: z.number().int().nonnegative(),
  minEur: z.number().int().nonnegative(),
  maxEur: z.number().int().nonnegative(),
});

export type LeadEstimateData = z.infer<typeof leadEstimateSchema>;

export const leadSourceSchema = z.object({
  landingPath: z.string().max(300).optional(),
  referrer: z.string().max(500).optional(),
  utmSource: z.string().max(120).optional(),
  utmMedium: z.string().max(120).optional(),
  utmCampaign: z.string().max(120).optional(),
});

export type LeadSourceData = z.infer<typeof leadSourceSchema>;

/**
 * Single shared Zod schema used by both React Hook Form and Server Actions.
 * All validation messages are keys resolved via `next-intl` under `leadForm.errors`.
 */
export const leadFormSchema = z.object({
  propertyType: z.enum(PROPERTY_TYPES, {error: () => 'propertyTypeRequired'}),
  units: z
    .string({error: () => 'unitsRequired'})
    .trim()
    .min(1, 'unitsRequired')
    .refine(
      (val) => {
        if (!/^\d+$/.test(val)) return false;
        const n = Number.parseInt(val, 10);
        return n >= 1 && n <= COMPANY.maxUnits;
      },
      {message: 'unitsRange'},
    ),
  city: z.string({error: () => 'cityRequired'}).trim().min(2, 'cityRequired').max(120, 'cityRequired'),
  postcode: z
    .string({error: () => 'postcodeInvalid'})
    .trim()
    .refine((val) => normalizeDutchPostcode(val) !== null, {message: 'postcodeInvalid'}),
  occupancy: z.enum(OCCUPANCY_OPTIONS, {error: () => 'occupancyRequired'}),
  monthlyRentEur: z
    .string()
    .optional()
    .default('')
    .refine(
      (val) => {
        const cents = parseEuroToCents(val ?? '');
        return cents === null || (!Number.isNaN(cents) && cents >= 0);
      },
      {message: 'rentInvalid'},
    ),
  timeframe: z
    .union([z.enum(TIMEFRAME_OPTIONS), z.literal('')])
    .optional()
    .default(''),
  message: z
    .string()
    .optional()
    .default('')
    .refine((val) => (val ?? '').length <= COMPANY.maxMessageLength, {
      message: 'messageTooLong',
    }),
  name: z.string({error: () => 'nameRequired'}).trim().min(2, 'nameRequired').max(140, 'nameRequired'),
  email: z
    .string({error: () => 'emailInvalid'})
    .trim()
    .max(180, 'emailInvalid')
    .email('emailInvalid'),
  phone: z
    .string({error: () => 'phoneInvalid'})
    .trim()
    .refine((val) => normalizePhoneToE164(val) !== null, {message: 'phoneInvalid'}),
  contactTime: z
    .union([z.enum(CONTACT_TIME_OPTIONS), z.literal('')])
    .optional()
    .default(''),
  consent: z.boolean().refine((v) => v === true, {message: 'consentRequired'}),
});

export type LeadFormValues = z.input<typeof leadFormSchema>;
export type ValidatedLeadFormValues = z.output<typeof leadFormSchema>;

export const STEP_FIELD_NAMES = [
  ['propertyType', 'units', 'city', 'postcode', 'occupancy'],
  ['monthlyRentEur', 'timeframe', 'message'],
  ['name', 'email', 'phone', 'contactTime', 'consent'],
] as const;

export const LEAD_DEFAULT_VALUES: LeadFormValues = {
  propertyType: '' as PropertyType,
  units: '',
  city: '',
  postcode: '',
  occupancy: '' as OccupancyOption,
  monthlyRentEur: '',
  timeframe: '',
  message: '',
  name: '',
  email: '',
  phone: '',
  contactTime: '',
  consent: false,
};

export type NormalizedLeadSubmission = {
  propertyType: PropertyType;
  units: number;
  city: string;
  postcode: string;
  occupancy: OccupancyOption;
  monthlyRentCents: number | null;
  timeframe: TimeframeOption | null;
  message: string | null;
  name: string;
  email: string;
  phone: string;
  contactTime: ContactTimeOption | null;
};

/** Converts Zod-validated input values into canonical DB/email fields. */
export function normalizeLeadValues(data: ValidatedLeadFormValues): NormalizedLeadSubmission {
  const postcode = normalizeDutchPostcode(data.postcode);
  const phone = normalizePhoneToE164(data.phone);
  const rentCents = parseEuroToCents(data.monthlyRentEur ?? '');

  if (!postcode || !phone || Number.isNaN(rentCents)) {
    throw new Error('Cannot normalize unvalidated lead values');
  }

  return {
    propertyType: data.propertyType,
    units: Number.parseInt(data.units.trim(), 10),
    city: data.city.trim(),
    postcode,
    occupancy: data.occupancy,
    monthlyRentCents: rentCents,
    timeframe: data.timeframe ? data.timeframe : null,
    message: data.message?.trim() ? data.message.trim() : null,
    name: data.name.trim(),
    email: data.email.trim().toLowerCase(),
    phone,
    contactTime: data.contactTime ? data.contactTime : null,
  };
}
