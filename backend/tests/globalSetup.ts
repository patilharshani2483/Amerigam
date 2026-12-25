import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';

/** Creates a fresh SQLite database with every migration applied. */
export default function setup() {
  const db = path.join(__dirname, '..', 'prisma', 'test.db');
  rmSync(db, { force: true });
  rmSync(`${db}-journal`, { force: true });
  execSync('npx prisma migrate deploy', {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'pipe',
  });
  return () => {
    rmSync(db, { force: true });
  };
}
