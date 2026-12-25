/** True when the app talks to PostgreSQL (production on Vercel); SQLite in local development. */
export const isPostgres = () => /^postgres(ql)?:/.test(process.env.DATABASE_URL ?? '');

/**
 * Case-insensitive "contains" filter on every database. SQLite's LIKE already ignores case (and
 * rejects Prisma's `mode` option); PostgreSQL needs `mode: 'insensitive'`.
 */
export const like = (q: string) => (isPostgres() ? { contains: q, mode: 'insensitive' } : { contains: q }) as { contains: string };
