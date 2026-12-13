import { and, asc, count, eq, inArray, isNotNull, ne, or, sql } from 'drizzle-orm';
import type { NotificationPreferences, User } from '#shared/types';
import type { VerifiedCityLocation } from '../../utils/cityToken';
import { mapUserRow, normalizeAvatarColor, type DrizzleDb } from '../client';
import { activitiesTable, usersTable } from '../schema';
import type { CreateUserInput, UpdateUserProfilePatch } from '../storeTypes';

export class UsersRepository {
  constructor(private readonly orm: DrizzleDb) {}

  async findNameConflict(
    proposedName: string,
    excludeUserId?: number,
  ): Promise<{ conflict: boolean; message?: string }> {
    const trimmed = proposedName.trim();
    const clean = trimmed.toLowerCase();
    if (!clean) {
      return { conflict: false };
    }

    const nameMatch = or(
      sql`LOWER(TRIM(${usersTable.anonymousAlias})) = ${clean}`,
      sql`LOWER(TRIM(${usersTable.displayName})) = ${clean}`,
    );
    const whereClause = excludeUserId !== undefined ? and(ne(usersTable.id, excludeUserId), nameMatch) : nameMatch;

    const [row] = await this.orm
      .select({
        anonymousAlias: usersTable.anonymousAlias,
        displayName: usersTable.displayName,
      })
      .from(usersTable)
      .where(whereClause)
      .limit(1);

    if (!row) {
      return { conflict: false };
    }

    if ((row.anonymousAlias || '').trim().toLowerCase() === clean) {
      return {
        conflict: true,
        message: `"${trimmed}" is already taken as another user's alias. Please choose a different name.`,
      };
    }

    return {
      conflict: true,
      message: `"${trimmed}" is already taken as another user's display name. Please choose a different name.`,
    };
  }

  async findTakenNames(candidates: readonly string[], excludeUserId?: number): Promise<Set<string>> {
    const normalized = Array.from(new Set(candidates.map((c) => c.trim().toLowerCase()).filter(Boolean)));
    if (normalized.length === 0) {
      return new Set();
    }

    const nameMatch = or(
      inArray(sql`LOWER(TRIM(${usersTable.anonymousAlias}))`, normalized),
      inArray(sql`LOWER(TRIM(${usersTable.displayName}))`, normalized),
    );
    const whereClause = excludeUserId !== undefined ? and(ne(usersTable.id, excludeUserId), nameMatch) : nameMatch;

    const rows = await this.orm
      .select({
        anonymousAlias: usersTable.anonymousAlias,
        displayName: usersTable.displayName,
      })
      .from(usersTable)
      .where(whereClause);

    const taken = new Set<string>();
    for (const row of rows) {
      const alias = (row.anonymousAlias || '').trim().toLowerCase();
      if (alias) {
        taken.add(alias);
      }
      const display = (row.displayName ?? '').trim().toLowerCase();
      if (display) {
        taken.add(display);
      }
    }
    return taken;
  }

  async listNotificationSubscribers(): Promise<User[]> {
    const rows = await this.orm
      .select()
      .from(usersTable)
      .where(and(eq(usersTable.notificationsEnabled, true), isNotNull(usersTable.notificationSettings)));
    return rows.map((row) => mapUserRow(row));
  }

  async countNotificationSubscribers(): Promise<number> {
    const [row] = await this.orm
      .select({ total: count() })
      .from(usersTable)
      .where(and(eq(usersTable.notificationsEnabled, true), isNotNull(usersTable.notificationSettings)));
    return Number(row?.total ?? 0);
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const cleanEmail = email.trim().toLowerCase();
    const [row] = await this.orm
      .select()
      .from(usersTable)
      .where(sql`LOWER(${usersTable.email}) = ${cleanEmail}`)
      .limit(1);
    return row ? mapUserRow(row) : undefined;
  }

  /**
   * Resolves the first persisted canonical `{ city, region, country, lat, lng }` record
   * for a `(city, region, country)` tuple so all members in the same city share identical coordinates
   * without colliding same-name cities in different regions.
   */
  async findCanonicalCity(city: string, region: string, country: string): Promise<VerifiedCityLocation | undefined> {
    const cleanCity = city.trim().toLowerCase();
    const cleanRegion = region.trim().toLowerCase();
    const cleanCountry = country.trim().toLowerCase();
    if (!cleanCity) {
      return undefined;
    }

    const conditions = [sql`LOWER(TRIM(${usersTable.city})) = ${cleanCity}`];
    if (cleanRegion) {
      conditions.push(sql`LOWER(TRIM(${usersTable.cityRegion})) = ${cleanRegion}`);
    }
    if (cleanCountry) {
      conditions.push(sql`LOWER(TRIM(${usersTable.cityCountry})) = ${cleanCountry}`);
    }

    const [row] = await this.orm
      .select({
        city: usersTable.city,
        cityRegion: usersTable.cityRegion,
        cityCountry: usersTable.cityCountry,
        cityLat: usersTable.cityLat,
        cityLng: usersTable.cityLng,
      })
      .from(usersTable)
      .where(and(...conditions))
      .orderBy(asc(usersTable.id))
      .limit(1);

    if (!row || !Number.isFinite(row.cityLat) || !Number.isFinite(row.cityLng)) {
      return undefined;
    }

    const canonicalCity = row.city.trim();
    return {
      city: canonicalCity,
      region: row.cityRegion.trim() || canonicalCity,
      country: row.cityCountry.trim(),
      lat: row.cityLat,
      lng: row.cityLng,
    };
  }

  async getPasswordHash(userId: number): Promise<string | undefined> {
    const [row] = await this.orm
      .select({ passwordHash: usersTable.passwordHash })
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);
    return row?.passwordHash || undefined;
  }

  async updatePasswordHash(userId: number, passwordHash: string): Promise<void> {
    await this.orm.update(usersTable).set({ passwordHash }).where(eq(usersTable.id, userId));
  }

  async create(input: CreateUserInput, passwordHash: string): Promise<User> {
    const [inserted] = await this.orm
      .insert(usersTable)
      .values({
        email: input.email,
        displayName: input.displayName,
        anonymousAlias: input.anonymousAlias,
        useAlias: input.useAlias,
        isGuest: input.isGuest,
        isEmailVerified: input.isEmailVerified,
        avatarColor: input.avatarColor,
        city: input.city,
        cityRegion: input.cityRegion,
        cityCountry: input.cityCountry,
        cityLat: input.cityLat,
        cityLng: input.cityLng,
        passwordHash,
        notificationsEnabled: input.notificationsEnabled,
        createdAt: input.createdAt,
      })
      .returning();

    return mapUserRow(inserted);
  }

  async updateProfile(userId: number, patch: UpdateUserProfilePatch): Promise<User | undefined> {
    return await this.orm.transaction(async (tx) => {
      const [existing] = await tx.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
      if (!existing) {
        return undefined;
      }

      const nextAvatarColor = patch.avatarColor ?? normalizeAvatarColor(existing.avatarColor);
      const [updated] = await tx
        .update(usersTable)
        .set({
          ...(patch.clearDisplayName
            ? { displayName: sql`NULL` }
            : patch.displayName !== undefined
              ? { displayName: patch.displayName }
              : {}),
          ...(patch.anonymousAlias !== undefined ? { anonymousAlias: patch.anonymousAlias } : {}),
          ...(patch.useAlias !== undefined ? { useAlias: patch.useAlias } : {}),
          ...(patch.avatarColor !== undefined ? { avatarColor: patch.avatarColor } : {}),
          ...(patch.city !== undefined ? { city: patch.city } : {}),
          ...(patch.cityRegion !== undefined ? { cityRegion: patch.cityRegion } : {}),
          ...(patch.cityCountry !== undefined ? { cityCountry: patch.cityCountry } : {}),
          ...(patch.cityLat !== undefined ? { cityLat: patch.cityLat } : {}),
          ...(patch.cityLng !== undefined ? { cityLng: patch.cityLng } : {}),
        })
        .where(eq(usersTable.id, userId))
        .returning();

      if (patch.syncDisplayNameOnActivities !== undefined) {
        const nonAliasActs = await tx
          .select()
          .from(activitiesTable)
          .where(and(eq(activitiesTable.userId, userId), eq(activitiesTable.usedAlias, false)));

        for (const act of nonAliasActs) {
          const currentAuthor = act.anonymousAuthor ?? undefined;
          const nextAuthor = currentAuthor
            ? { ...currentAuthor, alias: patch.syncDisplayNameOnActivities }
            : {
                alias: patch.syncDisplayNameOnActivities,
                avatarColor: nextAvatarColor,
              };
          await tx.update(activitiesTable).set({ anonymousAuthor: nextAuthor }).where(eq(activitiesTable.id, act.id));
        }
      }

      return updated ? mapUserRow(updated) : undefined;
    });
  }

  async updateNotifications(
    userId: number,
    enabled: boolean,
    settings: NotificationPreferences | undefined,
  ): Promise<User | undefined> {
    const [updated] = await this.orm
      .update(usersTable)
      .set({
        notificationsEnabled: enabled,
        notificationSettings: settings !== undefined ? settings : sql`NULL`,
      })
      .where(eq(usersTable.id, userId))
      .returning();

    return updated ? mapUserRow(updated) : undefined;
  }
}
