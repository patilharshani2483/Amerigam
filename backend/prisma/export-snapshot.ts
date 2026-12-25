/**
 * Exports every row of the local database to prisma/data/snapshot.json, so the live site on
 * Vercel can start with exactly the same content (users, posts, headlines, competitions…).
 *
 *   npm run db:snapshot -w backend
 *
 * The file holds e-mail addresses and password hashes: it is git-ignored and only uploaded by
 * `vercel deploy` (see .vercelignore). Never commit it to a public repository.
 */
import { Prisma, PrismaClient } from '@prisma/client';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const prisma = new PrismaClient();

async function main() {
  const data: Record<string, unknown[]> = {};
  let total = 0;
  for (const m of Prisma.dmmf.datamodel.models) {
    const key = m.name[0].toLowerCase() + m.name.slice(1);
    const rows = await (prisma as unknown as Record<string, { findMany: () => Promise<unknown[]> }>)[key].findMany();
    data[m.name] = rows;
    total += rows.length;
  }
  const file = resolve(__dirname, 'data/snapshot.json');
  mkdirSync(resolve(__dirname, 'data'), { recursive: true });
  writeFileSync(file, JSON.stringify({ exportedAt: new Date().toISOString(), data }));
  console.log(`Exported ${total} rows from ${Object.keys(data).length} tables to ${file}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
