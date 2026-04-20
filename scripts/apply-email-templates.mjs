#!/usr/bin/env node
// Applies AlterPerks email templates to Supabase via the Management API.
//
// Reads HTML fragments from supabase/email-templates/*.html, injects each into
// the shared _wrapper.html, and PATCHes all 6 auth templates in one request.
//
// Env (loaded from .env.local then .env):
//   SUPABASE_ACCESS_TOKEN   — Personal Access Token (sbp_...)
//   SUPABASE_PROJECT_REF    — e.g. uckraonkskrycjrassfg

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, '..');

for (const envFile of ['.env.local', '.env']) {
  try {
    const raw = readFileSync(join(repoRoot, envFile), 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
    }
  } catch {}
}

const token = process.env.SUPABASE_ACCESS_TOKEN;
const ref = process.env.SUPABASE_PROJECT_REF;
if (!token || !ref) {
  console.error('Missing SUPABASE_ACCESS_TOKEN or SUPABASE_PROJECT_REF');
  process.exit(1);
}

const templatesDir = join(repoRoot, 'supabase', 'email-templates');
const wrapper = readFileSync(join(templatesDir, '_wrapper.html'), 'utf8');

// Render a full HTML email by slotting a content block into the wrapper.
const render = (fileName) => {
  const block = readFileSync(join(templatesDir, fileName), 'utf8');
  return wrapper.replace('{{CONTENT_BLOCK}}', block);
};

// (subject, template content field) pairs per Supabase auth config.
const templates = [
  {
    subjectKey: 'mailer_subjects_confirmation',
    contentKey: 'mailer_templates_confirmation_content',
    subject:   'Welcome to AlterPerks — confirm your email',
    file:      'confirmation.html',
  },
  {
    subjectKey: 'mailer_subjects_invite',
    contentKey: 'mailer_templates_invite_content',
    subject:   "You're invited to AlterPerks",
    file:      'invite.html',
  },
  {
    subjectKey: 'mailer_subjects_magic_link',
    contentKey: 'mailer_templates_magic_link_content',
    subject:   'Your AlterPerks sign-in link',
    file:      'magic_link.html',
  },
  {
    subjectKey: 'mailer_subjects_email_change',
    contentKey: 'mailer_templates_email_change_content',
    subject:   'Confirm your new AlterPerks email',
    file:      'email_change.html',
  },
  {
    subjectKey: 'mailer_subjects_recovery',
    contentKey: 'mailer_templates_recovery_content',
    subject:   'Reset your AlterPerks password',
    file:      'recovery.html',
  },
  {
    subjectKey: 'mailer_subjects_reauthentication',
    contentKey: 'mailer_templates_reauthentication_content',
    subject:   'Quick identity check for AlterPerks',
    file:      'reauthentication.html',
  },
];

// Build one big PATCH payload with all 12 fields.
const payload = {};
for (const t of templates) {
  payload[t.subjectKey] = t.subject;
  payload[t.contentKey] = render(t.file);
}

const endpoint = `https://api.supabase.com/v1/projects/${ref}/config/auth`;

console.log(`PATCHing ${templates.length * 2} auth template fields to ${ref}...`);
const res = await fetch(endpoint, {
  method: 'PATCH',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(payload),
});

const text = await res.text();
if (!res.ok) {
  console.error(`\nHTTP ${res.status}\n${text}`);
  process.exit(1);
}
console.log('  OK');

// Verify by reading back.
console.log('\nVerifying all 12 fields are set and branded...');
const verify = await fetch(endpoint, { headers: { Authorization: `Bearer ${token}` } });
const config = await verify.json();

let pass = 0, fail = 0;
for (const t of templates) {
  const subject = config[t.subjectKey] ?? '';
  const content = config[t.contentKey] ?? '';
  const branded = content.includes('AlterPerks') && content.includes('#00A54F');
  const ok = subject.length > 0 && content.length > 0 && branded;
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${t.file.padEnd(22)}  ${subject}`);
  if (ok) pass++; else fail++;
}

console.log(`\n${pass}/${templates.length} templates verified.`);
process.exit(fail === 0 ? 0 : 1);
