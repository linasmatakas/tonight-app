import { sql } from 'drizzle-orm';
import { tryAsync } from '#shared/utils/result';
import { createDrizzlePool, runPostgresMigrations, type DrizzleDb } from './client';
import { ActivitiesRepository } from './repositories/activitiesRepo';
import { SessionsRepository } from './repositories/sessionsRepo';
import { UsersRepository } from './repositories/usersRepo';

export { runPostgresMigrations };

/**
 * Direct PostgreSQL persistence facade composing domain repositories
 * (`users`, `sessions`, `activities`) over a shared pooled Neon Drizzle client.
 */
export class PostgresPersistenceStore {
  public readonly users: UsersRepository;
  public readonly sessions: SessionsRepository;
  public readonly activities: ActivitiesRepository;

  constructor(
    private readonly orm: DrizzleDb,
    private readonly closePool: () => Promise<void>,
  ) {
    this.users = new UsersRepository(orm);
    this.sessions = new SessionsRepository(orm);
    this.activities = new ActivitiesRepository(orm);
  }

  async ping(): Promise<boolean> {
    const result = await tryAsync(async () => {
      await this.orm.execute(sql`SELECT 1`);
      return true;
    });
    return result.ok && result.data === true;
  }

  async close(): Promise<void> {
    await this.closePool();
  }
}

/**
 * Creates a live `PostgresPersistenceStore` backed by a pooled Neon Drizzle client.
 */
export function createPostgresStore(connectionString: string): PostgresPersistenceStore {
  const { pool, orm } = createDrizzlePool(connectionString);
  return new PostgresPersistenceStore(orm, () => pool.end());
}
