/**
 * Runs during every Vercel build, after `prisma db push` has created / updated the tables.
 * Fills the database only when it is empty, so redeploys never touch live data:
 *   1. prisma/data/snapshot.json exists → import it (the same content as your local database),
 *   2. otherwise → run the normal seed (prisma/seed.ts).
 */
import { Prisma, PrismaClient } from '@prisma/client';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const prisma = new PrismaClient();
type Model = (typeof Prisma.dmmf.datamodel.models)[number];
type Delegate = { createMany: (args: { data: unknown[] }) => Promise<unknown> };

/** Parents before children, following every required/optional foreign key. */
function insertOrder(models: readonly Model[]) {
  const deps = new Map(
    models.map((m) => [
      m.name,
      new Set(m.fields.filter((f) => f.kind === 'object' && (f.relationFromFields?.length ?? 0) > 0 && f.type !== m.name).map((f) => f.type)),
    ]),
  );
  const done: string[] = [];
  while (done.length < models.length) {
    const next = models.find((m) => !done.includes(m.name) && [...deps.get(m.name)!].every((d) => done.includes(d)));
    if (!next) throw new Error('circular foreign keys: ' + models.filter((m) => !done.includes(m.name)).map((m) => m.name).join(', '));
    done.push(next.name);
  }
  return done.map((n) => models.find((m) => m.name === n)!);
}

/** Rows of a self-referencing table (e.g. comment replies) with every parent ahead of its children. */
function parentsFirst(m: Model, rows: Record<string, unknown>[]) {
  const self = m.fields.find((f) => f.kind === 'object' && f.type === m.name && (f.relationFromFields?.length ?? 0) > 0);
  if (!self) return rows;
  const fk = self.relationFromFields![0];
  const placed = new Set<unknown>();
  const out: Record<string, unknown>[] = [];
  let rest = rows;
  while (rest.length) {
    const ready = rest.filter((r) => r[fk] == null || placed.has(r[fk]) || !rows.some((x) => x.id === r[fk]));
    if (!ready.length) throw new Error(`cycle in ${m.name}.${fk}`);
    ready.forEach((r) => placed.add(r.id));
    out.push(...ready);
    rest = rest.filter((r) => !ready.includes(r));
  }
  return out;
}

async function importSnapshot(file: string) {
  const { data } = JSON.parse(readFileSync(file, 'utf8')) as { data: Record<string, Record<string, unknown>[]> };
  let total = 0;
  for (const m of insertOrder(Prisma.dmmf.datamodel.models)) {
    const dates = m.fields.filter((f) => f.type === 'DateTime').map((f) => f.name);
    const rows = parentsFirst(
      m,
      (data[m.name] ?? []).map((r) => {
        const row = { ...r };
        for (const d of dates) if (row[d] != null) row[d] = new Date(row[d] as string);
        return row;
      }),
    );
    const delegate = (prisma as unknown as Record<string, Delegate>)[m.name[0].toLowerCase() + m.name.slice(1)];
    for (let i = 0; i < rows.length; i += 500) await delegate.createMany({ data: rows.slice(i, i + 500) });
    total += rows.length;
    if (rows.length) console.log(`  ${m.name}: ${rows.length}`);
  }
  console.log(`Imported ${total} rows from the snapshot.`);
}

/**
 * Event / brand accounts get the red verified badge (people keep the blue one). Databases created
 * before the isOrganization column existed have it false everywhere, so this marks the known official
 * accounts. It only ever sets this one flag on these usernames, and does nothing once they are marked.
 */
const ORGANIZATIONS = ['amerigam', 'amerigam.events', 'f1events', 'fifaevents'];
async function markOrganizations() {
  const r = await prisma.user.updateMany({ where: { username: { in: ORGANIZATIONS }, isOrganization: false }, data: { isOrganization: true } });
  if (r.count) console.log(`Marked ${r.count} official accounts as organizations.`);
}

/**
 * Boards became invite-only. Invitations sent before that only exist as INVITE notifications, so each
 * one becomes a pending invitation (unless the person already joined). Adds rows only, never changes or
 * removes existing data, and does nothing once every old invitation has its row.
 */
async function backfillInvites() {
  const notes = await prisma.notification.findMany({ where: { type: 'INVITE', link: { startsWith: '/discussion/' } }, select: { userId: true, actorId: true, link: true, createdAt: true } });
  let added = 0;
  for (const n of notes) {
    const community = await prisma.community.findUnique({ where: { slug: n.link!.slice('/discussion/'.length) }, select: { id: true, ownerId: true } });
    if (!community) continue;
    const member = await prisma.communityMember.findUnique({ where: { userId_communityId: { userId: n.userId, communityId: community.id } } });
    if (member) continue;
    const exists = await prisma.communityInvite.findUnique({ where: { communityId_userId: { communityId: community.id, userId: n.userId } } });
    if (exists) continue;
    await prisma.communityInvite.create({ data: { communityId: community.id, userId: n.userId, invitedById: n.actorId ?? community.ownerId, createdAt: n.createdAt } });
    added++;
  }
  if (added) console.log(`Created ${added} pending board invitations from earlier invite notifications.`);
}

async function main() {
  const users = await prisma.user.count();
  if (users > 0) {
    console.log(`Database already has ${users} users — leaving the data untouched.`);
    await markOrganizations();
    await backfillInvites();
    return;
  }
  const snapshot = resolve(__dirname, 'data/snapshot.json');
  if (existsSync(snapshot)) {
    console.log('Empty database: importing prisma/data/snapshot.json');
    await importSnapshot(snapshot);
  } else {
    console.log('Empty database and no snapshot: running the seed');
    await prisma.$disconnect();
    execSync('npx tsx prisma/seed.ts', { cwd: resolve(__dirname, '..'), stdio: 'inherit' });
  }
  await markOrganizations();
  await secureAdmins();
}

/**
 * The demo passwords are printed in the public README, so on a live site the admin account(s)
 * get the password from the SEED_ADMIN_PASSWORD environment variable set in Vercel instead.
 */
async function secureAdmins() {
  const pw = process.env.SEED_ADMIN_PASSWORD;
  if (!pw || pw === 'Admin@12345' || pw.length < 10) {
    console.warn('\n⚠  SEED_ADMIN_PASSWORD is missing, the public demo value, or shorter than 10 characters.');
    console.warn('   The admin account keeps the demo password — set SEED_ADMIN_PASSWORD in Vercel and redeploy on an empty database,');
    console.warn('   or change the admin password right after the first login.\n');
    return;
  }
  const { hash } = await import('bcryptjs');
  const passwordHash = await hash(pw, 12);
  const { count } = await prisma.user.updateMany({ where: { role: 'ADMIN' }, data: { passwordHash } });
  console.log(`Admin password set from SEED_ADMIN_PASSWORD for ${count} admin account(s).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
