/**
 * Secret scan. Reads the sensitive values from `.env.local` (never printing
 * them) and verifies that none of them appears anywhere in the working tree.
 * It also checks that .gitignore covers the generated and local files and that
 * .env.example contains no real-looking values.
 *
 * Usage: npm run check:secrets
 */
import fs from 'node:fs';
import path from 'node:path';

const SENSITIVE_KEYS = [
  'SMTP_PASS',
  'SUPABASE_SERVICE_ROLE_KEY',
  'TURNSTILE_SECRET_KEY',
  'UPSTASH_REDIS_REST_TOKEN',
  'IP_HASH_SECRET',
];

const EXCLUDED_DIRECTORIES = new Set([
  'node_modules',
  '.next',
  '.git',
  '.data',
  'test-results',
  'playwright-report',
  '.vercel',
  '.freebuff',
]);

const EXCLUDED_FILES = new Set(['.env.local']);

const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.avif',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.pdf',
  '.zip',
]);

const GITIGNORE_REQUIREMENTS = ['/node_modules', '/test-results/', '/playwright-report/', '/.next/', '/.data/', '.env.local', '*.tsbuildinfo'];

function readEnvFile(): Map<string, string> {
  const file = '.env.local';
  if (!fs.existsSync(file)) {
    throw new Error('.env.local is missing');
  }

  const values = new Map<string, string>();
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (match && match[2].trim().length >= 8) {
      values.set(match[1], match[2].trim());
    }
  }
  return values;
}

function walk(directory: string, files: string[] = []): string[] {
  for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
    if (entry.name.startsWith('.') && entry.isDirectory() && EXCLUDED_DIRECTORIES.has(entry.name)) {
      continue;
    }
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRECTORIES.has(entry.name)) continue;
      walk(path.join(directory, entry.name), files);
      continue;
    }
    if (EXCLUDED_FILES.has(entry.name)) continue;
    if (BINARY_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) continue;
    files.push(path.join(directory, entry.name));
  }
  return files;
}

const env = readEnvFile();
const secrets = [...env.entries()].filter(
  ([key, value]) => SENSITIVE_KEYS.includes(key) && value.length >= 8,
);

if (secrets.length === 0) {
  throw new Error('No sensitive values found in .env.local');
}

const files = walk('.');
const matches: string[] = [];

for (const file of files) {
  let contents: string;
  try {
    contents = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }

  for (const [key, value] of secrets) {
    if (contents.includes(value)) {
      matches.push(`${file} contains the value of ${key}`);
    }
  }
}

console.log(`Scanned ${files.length} files for ${secrets.length} secret values.`);

const gitignore = fs.readFileSync('.gitignore', 'utf8');
const missingIgnoreRules = GITIGNORE_REQUIREMENTS.filter((rule) => !gitignore.includes(rule));
if (missingIgnoreRules.length > 0) {
  console.error(`.gitignore is missing: ${missingIgnoreRules.join(', ')}`);
  process.exitCode = 1;
}

const envExample = fs.readFileSync('.env.example', 'utf8');
const exampleValues = [...envExample.matchAll(/^([A-Z0-9_]+)=(.*)$/gm)].map((match) => ({
  key: match[1],
  value: match[2].trim(),
}));
const realLookingExampleValues = exampleValues.filter(
  ({key, value}) =>
    SENSITIVE_KEYS.includes(key) && value.length >= 16 && !/your|replace|example|xxxx|test/i.test(value),
);
if (realLookingExampleValues.length > 0) {
  console.error(
    `.env.example has suspicious values for: ${realLookingExampleValues.map(({key}) => key).join(', ')}`,
  );
  process.exitCode = 1;
}

if (matches.length > 0) {
  console.error(`Secret leak(s) found:\n${matches.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log('No secret values found in the working tree.');
}
