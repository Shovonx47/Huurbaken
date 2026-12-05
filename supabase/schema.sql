-- Huurbaken lead storage schema for Supabase Postgres.
-- Safe to run once and safe to re-run cleanly in the Supabase SQL Editor.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  locale text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  property_type text NOT NULL,
  occupancy text NOT NULL,
  units integer NOT NULL,
  city text NOT NULL,
  postcode text NOT NULL,
  monthly_rent_cents bigint NULL,
  timeframe text NULL,
  message text NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  contact_time text NULL,
  consent_version text NOT NULL,
  consent_at timestamptz NOT NULL,
  source jsonb NOT NULL DEFAULT '{}'::jsonb,
  estimate jsonb NULL,
  ip_hash text NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  notified_at timestamptz NULL,
  confirmation_sent_at timestamptz NULL,
  webhook_status text NULL
);

CREATE INDEX IF NOT EXISTS leads_created_at_idx ON public.leads (created_at DESC);
CREATE INDEX IF NOT EXISTS leads_status_idx ON public.leads (status);

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- Intentionally zero public RLS policies: only server-side service_role access is permitted.
