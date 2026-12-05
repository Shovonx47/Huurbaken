/**
 * Supabase connectivity & `leads` table verification script.
 * Usage: `npm run supabase:check`
 * Loads `.env.local` without printing secret values.
 */

import {existsSync} from 'node:fs';
import {join} from 'node:path';

import {createClient} from '@supabase/supabase-js';

function loadEnvLocal() {
  const envPath = join(process.cwd(), '.env.local');
  if (existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath);
  }
}

async function main() {
  loadEnvLocal();

  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
    console.error('Supabase check failed: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing.');
    process.exitCode = 1;
    return;
  }

  const supabase = createClient(url, serviceKey, {
    auth: {persistSession: false, autoRefreshToken: false},
  });

  const {error: selectError} = await supabase.from('leads').select('id').limit(1);

  if (selectError) {
    const code = selectError.code ?? '';
    const msg = selectError.message ?? '';
    if (
      code === 'PGRST205' ||
      code === '42P01' ||
      /could not find the table/i.test(msg) ||
      /relation .*leads.* does not exist/i.test(msg)
    ) {
      console.log('leads table missing: run supabase/schema.sql in the Supabase SQL Editor');
      return;
    }
    console.error(`Supabase connection check failed (${code || 'ERR'}): ${msg}`);
    process.exitCode = 1;
    return;
  }

  const probeRef = `HB-TST${Date.now().toString(36).slice(-3).toUpperCase()}`;
  const probeKey = `supabase-check-${Date.now()}`;

  const {data: inserted, error: insertError} = await supabase
    .from('leads')
    .insert({
      reference: probeRef,
      locale: 'nl',
      status: 'new',
      property_type: 'apartment_building',
      occupancy: 'fully_rented',
      units: 1,
      city: 'Amsterdam',
      postcode: '1017 EG',
      monthly_rent_cents: 100000,
      timeframe: 'exploring',
      message: 'Automated supabase:check probe row (safe to delete)',
      name: 'Supabase Check',
      email: 'probe-check@example.invalid',
      phone: '+31208943120',
      contact_time: null,
      consent_version: 'probe',
      consent_at: new Date().toISOString(),
      source: {probe: true},
      estimate: null,
      ip_hash: 'probe-hash',
      idempotency_key: probeKey,
    })
    .select('id, reference')
    .single();

  if (insertError || !inserted) {
    console.error(`Supabase insert test failed (${insertError?.code ?? 'ERR'})`);
    process.exitCode = 1;
    return;
  }

  const {data: fetched, error: readBackError} = await supabase
    .from('leads')
    .select('id, reference')
    .eq('id', inserted.id)
    .single();

  if (readBackError || !fetched || fetched.reference !== probeRef) {
    console.error(`Supabase read-back test failed (${readBackError?.code ?? 'ERR'})`);
    process.exitCode = 1;
    return;
  }

  const {error: deleteError} = await supabase.from('leads').delete().eq('id', inserted.id);
  if (deleteError) {
    console.error(`Supabase cleanup failed (${deleteError.code ?? 'ERR'})`);
    process.exitCode = 1;
    return;
  }

  console.log('OK');
}

main().catch((err) => {
  console.error('Supabase check failed:', err instanceof Error ? err.message : 'Unexpected error');
  process.exitCode = 1;
});
