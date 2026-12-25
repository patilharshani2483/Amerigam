// Backend part of the Vercel build. Works out the database URLs from whichever names the
// connected database uses (Neon integration, Vercel Postgres, or set by hand), then:
//   1. writes the PostgreSQL schema, 2. generates the Prisma client, 3. creates/updates the tables,
//   4. fills the database if it is empty (prisma/deploy-db.ts).
import { execSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const e = process.env;
const pick = (...names) => names.map((n) => e[n]).find((v) => v && /^postgres(ql)?:\/\//.test(v));

const pooled = pick('DATABASE_URL', 'POSTGRES_PRISMA_URL', 'POSTGRES_URL', 'NEON_DATABASE_URL');
const direct = pick('DATABASE_URL_UNPOOLED', 'POSTGRES_URL_NON_POOLING', 'NEON_DATABASE_URL_UNPOOLED') ?? pooled;

if (!pooled) {
  const seen = ['DATABASE_URL', 'POSTGRES_PRISMA_URL', 'POSTGRES_URL', 'DATABASE_URL_UNPOOLED', 'POSTGRES_URL_NON_POOLING']
    .map((n) => `${n}=${e[n] ? (/^postgres/.test(e[n]) ? 'postgres…' : `"${e[n].slice(0, 12)}…" (not a postgres URL)`) : 'missing'}`)
    .join(', ');
  console.error('\n✖ No PostgreSQL database is connected to this Vercel project.');
  console.error('  Vercel → your project → Storage → Create Database → Neon (Postgres) → Connect to project,');
  console.error('  then redeploy. (Or set DATABASE_URL to a postgresql:// URL in Settings → Environment Variables.)');
  console.error(`  Found: ${seen}\n`);
  process.exit(1);
}
if (!e.JWT_SECRET || e.JWT_SECRET.length < 32) {
  console.error('\n✖ JWT_SECRET is missing or shorter than 32 characters.');
  console.error('  Vercel → Settings → Environment Variables → add JWT_SECRET (48+ random characters), then redeploy.\n');
  process.exit(1);
}

const env = { ...e, DATABASE_URL: pooled, DATABASE_URL_UNPOOLED: direct };
const run = (cmd) => {
  console.log(`\n$ ${cmd}`);
  execSync(cmd, { cwd: root, stdio: 'inherit', env });
};

run('node scripts/prisma-pg.mjs');
run('npx prisma generate --schema prisma/postgres/schema.prisma');
run('npx prisma db push --schema prisma/postgres/schema.prisma --skip-generate');
run('npx tsx prisma/deploy-db.ts');
