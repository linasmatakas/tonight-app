import dotenv from 'dotenv';
import { runPostgresMigrations } from './postgresAdapter';

dotenv.config();
dotenv.config({ path: '.env.local', override: true });

async function main() {
  const url = (process.env.DATABASE_URL ?? '').trim();
  if (!url) {
    console.error('DATABASE_URL is not set. Add your Neon PostgreSQL connection string to .env first.');
    process.exit(1);
  }

  console.log('Applying pending Drizzle migrations from server/db/migrations/...');
  await runPostgresMigrations(url);
  console.log('Migrations applied cleanly.');
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
