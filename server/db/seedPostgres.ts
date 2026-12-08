import dotenv from 'dotenv';
import { loadFromJsonFile } from './jsonAdapter';
import { runPostgresMigrations, seedPostgresFromSnapshot } from './postgresAdapter';

dotenv.config();
dotenv.config({ path: '.env.local', override: true });

async function main() {
  const url = (process.env.DATABASE_URL ?? '').trim();
  if (!url) {
    console.error('DATABASE_URL is not set. Add your Neon PostgreSQL connection string to .env first.');
    process.exit(1);
  }

  const seedData = loadFromJsonFile();
  if (!seedData) {
    console.error('No data/tonight_db.json file found to seed from.');
    process.exit(1);
  }

  console.log(
    `Applying migrations and seeding ${seedData.users.length} users, ${seedData.activities.length} activities...`,
  );
  await runPostgresMigrations(url);
  await seedPostgresFromSnapshot(url, seedData);
  console.log('PostgreSQL seed complete.');
}

main().catch((err) => {
  console.error('Failed to seed PostgreSQL:', err);
  process.exit(1);
});
