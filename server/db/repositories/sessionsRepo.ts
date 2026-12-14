import { and, eq, isNull, lte } from 'drizzle-orm';
import type { User } from '#shared/types';
import type { SessionRecord } from '../../types';
import { mapUserRow, type DrizzleDb } from '../client';
import { sessionsTable, usersTable } from '../schema';

export class SessionsRepository {
  constructor(private readonly orm: DrizzleDb) {}

  async create(token: string, record: SessionRecord): Promise<void> {
    await this.orm.insert(sessionsTable).values({
      token,
      userId: record.userId,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      lastUsedAt: record.lastUsedAt,
    });
  }

  async getWithUser(token: string): Promise<{ session: SessionRecord; user: User } | undefined> {
    const [row] = await this.orm
      .select({
        session: sessionsTable,
        user: usersTable,
      })
      .from(sessionsTable)
      .innerJoin(usersTable, eq(sessionsTable.userId, usersTable.id))
      .where(and(eq(sessionsTable.token, token), isNull(usersTable.deletedAt)))
      .limit(1);

    if (!row) {
      return undefined;
    }

    return {
      session: {
        userId: row.session.userId,
        createdAt: row.session.createdAt,
        expiresAt: row.session.expiresAt,
        lastUsedAt: row.session.lastUsedAt,
      },
      user: mapUserRow(row.user),
    };
  }

  async touch(token: string, lastUsedAt: number, expiresAt: number): Promise<void> {
    await this.orm.update(sessionsTable).set({ lastUsedAt, expiresAt }).where(eq(sessionsTable.token, token));
  }

  async delete(token: string): Promise<boolean> {
    const deleted = await this.orm
      .delete(sessionsTable)
      .where(eq(sessionsTable.token, token))
      .returning({ token: sessionsTable.token });
    return deleted.length > 0;
  }

  async deleteByUserId(userId: number): Promise<void> {
    await this.orm.delete(sessionsTable).where(eq(sessionsTable.userId, userId));
  }

  async pruneExpired(now: number): Promise<void> {
    await this.orm.delete(sessionsTable).where(lte(sessionsTable.expiresAt, now));
  }
}
