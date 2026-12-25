// Runs before any app module is imported: isolate tests on their own SQLite file.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'file:./test.db';
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-secret-that-is-long-enough-for-validation-0123456789';
process.env.MAX_ACTIVE_HEADLINES = '6';
process.env.STARTING_CREDITS = '1500';
process.env.GOOGLE_CLIENT_ID = '';
