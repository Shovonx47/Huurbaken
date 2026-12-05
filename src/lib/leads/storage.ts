import 'server-only';

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

import {createClient} from '@supabase/supabase-js';

import type {ValidatedServerEnv} from '@/lib/env';
import type {LeadEstimateData, LeadSourceData, NormalizedLeadSubmission} from '@/lib/leads/schema';

export type StoredLeadRecord = {
  id: string;
  reference: string;
  created_at: string;
  locale: string;
  status: 'new';
  property_type: NormalizedLeadSubmission['propertyType'];
  occupancy: NormalizedLeadSubmission['occupancy'];
  units: number;
  city: string;
  postcode: string;
  monthly_rent_cents: number | null;
  timeframe: NormalizedLeadSubmission['timeframe'];
  message: string | null;
  name: string;
  email: string;
  phone: string;
  contact_time: NormalizedLeadSubmission['contactTime'];
  consent_version: string;
  consent_at: string;
  source: LeadSourceData;
  estimate: LeadEstimateData | null;
  ip_hash: string;
  idempotency_key: string;
  notified_at: string | null;
  confirmation_sent_at: string | null;
  webhook_status: string | null;
};

let fileNoticeLogged = false;
let fileLockChain: Promise<void> = Promise.resolve();

function withFileLock<T>(task: () => Promise<T>): Promise<T> {
  const next = fileLockChain.then(task, task);
  fileLockChain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export function resolveDataDirectory(env: ValidatedServerEnv): string {
  const raw = env.leadDataDir;
  if (!raw) {
    return path.resolve(/*turbopackIgnore: true*/ process.cwd(), '.data');
  }
  return path.isAbsolute(raw)
    ? path.normalize(raw)
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), raw);
}

function getLeadsFilePath(env: ValidatedServerEnv): string {
  const dataDir = resolveDataDirectory(env);
  if (!fileNoticeLogged) {
    fileNoticeLogged = true;
    console.info(
      'Lead storage using local NDJSON file mode (.data/leads.ndjson); set LEAD_STORAGE=supabase for production Postgres.',
    );
  }
  return path.join(dataDir, 'leads.ndjson');
}

async function readNdjsonRecords(filePath: string): Promise<StoredLeadRecord[]> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => JSON.parse(line) as StoredLeadRecord);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}

function getSupabaseAdminClient(env: ValidatedServerEnv) {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error('Supabase configuration is missing');
  }
  return createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: {persistSession: false, autoRefreshToken: false},
  });
}

export interface LeadRepository {
  findByIdempotencyKey: (key: string) => Promise<StoredLeadRecord | null>;
  referenceExists: (reference: string) => Promise<boolean>;
  insertLead: (record: Omit<StoredLeadRecord, 'id' | 'created_at' | 'status'>) => Promise<StoredLeadRecord>;
  updateStatuses: (
    reference: string,
    patch: Partial<Pick<StoredLeadRecord, 'notified_at' | 'confirmation_sent_at' | 'webhook_status'>>,
  ) => Promise<void>;
}

export function createLeadRepository(env: ValidatedServerEnv): LeadRepository {
  if (env.leadStorage === 'file') {
    return {
      async findByIdempotencyKey(key: string) {
        return withFileLock(async () => {
          const filePath = getLeadsFilePath(env);
          const rows = await readNdjsonRecords(filePath);
          return rows.find((row) => row.idempotency_key === key) ?? null;
        });
      },

      async referenceExists(reference: string) {
        return withFileLock(async () => {
          const filePath = getLeadsFilePath(env);
          const rows = await readNdjsonRecords(filePath);
          return rows.some((row) => row.reference === reference);
        });
      },

      async insertLead(record) {
        return withFileLock(async () => {
          const filePath = getLeadsFilePath(env);
          await fs.mkdir(path.dirname(filePath), {recursive: true});
          const full: StoredLeadRecord = {
            id: crypto.randomUUID(),
            created_at: new Date().toISOString(),
            status: 'new',
            ...record,
          };
          await fs.appendFile(filePath, `${JSON.stringify(full)}\n`, 'utf8');
          return full;
        });
      },

      async updateStatuses(reference, patch) {
        return withFileLock(async () => {
          const filePath = getLeadsFilePath(env);
          const rows = await readNdjsonRecords(filePath);
          let changed = false;
          const updated = rows.map((row) => {
            if (row.reference !== reference) return row;
            changed = true;
            return {...row, ...patch};
          });
          if (changed) {
            await fs.writeFile(
              filePath,
              updated.map((row) => JSON.stringify(row)).join('\n') + '\n',
              'utf8',
            );
          }
        });
      },
    };
  }

  const supabase = getSupabaseAdminClient(env);

  return {
    async findByIdempotencyKey(key: string) {
      const {data, error} = await supabase
        .from('leads')
        .select('*')
        .eq('idempotency_key', key)
        .maybeSingle();
      if (error) {
        throw new Error(`Supabase lookup failed (${error.code ?? 'DB_ERR'})`);
      }
      return (data as StoredLeadRecord | null) ?? null;
    },

    async referenceExists(reference: string) {
      const {data, error} = await supabase
        .from('leads')
        .select('reference')
        .eq('reference', reference)
        .maybeSingle();
      if (error) {
        throw new Error(`Supabase reference check failed (${error.code ?? 'DB_ERR'})`);
      }
      return Boolean(data);
    },

    async insertLead(record) {
      const {data, error} = await supabase
        .from('leads')
        .insert(record)
        .select('*')
        .single();
      if (error || !data) {
        throw new Error(`Supabase insert failed (${error?.code ?? 'DB_ERR'})`);
      }
      return data as StoredLeadRecord;
    },

    async updateStatuses(reference, patch) {
      const {error} = await supabase.from('leads').update(patch).eq('reference', reference);
      if (error) {
        console.error(`Failed to update lead status for ${reference} (${error.code ?? 'DB_ERR'})`);
      }
    },
  };
}
