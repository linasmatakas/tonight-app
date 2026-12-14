import { and, asc, count, eq, gte, inArray, isNotNull, isNull, ne, or, sql } from 'drizzle-orm';
import { AvatarColor, type NotificationPreferences, type User } from '#shared/types';
import type { VerifiedCityLocation } from '../../utils/cityToken';
import { mapUserRow, normalizeAvatarColor, type DrizzleDb } from '../client';
import { activitiesTable, activityPlusOnesTable, sessionsTable, userSlotsTable, usersTable } from '../schema';
import type { CreateUserInput, UpdateUserProfilePatch } from '../storeTypes';

const GHOST_USER_ALIAS = 'Former Night Owl';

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
    const activeCondition = isNull(usersTable.deletedAt);
    const whereClause =
      excludeUserId !== undefined
        ? and(activeCondition, ne(usersTable.id, excludeUserId), nameMatch)
        : and(activeCondition, nameMatch);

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
    const activeCondition = isNull(usersTable.deletedAt);
    const whereClause =
      excludeUserId !== undefined
        ? and(activeCondition, ne(usersTable.id, excludeUserId), nameMatch)
        : and(activeCondition, nameMatch);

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
      .where(
        and(
          isNull(usersTable.deletedAt),
          eq(usersTable.notificationsEnabled, true),
          isNotNull(usersTable.notificationSettings),
        ),
      );
    return rows.map((row) => mapUserRow(row));
  }

  async countNotificationSubscribers(): Promise<number> {
    const [row] = await this.orm
      .select({ total: count() })
      .from(usersTable)
      .where(
        and(
          isNull(usersTable.deletedAt),
          eq(usersTable.notificationsEnabled, true),
          isNotNull(usersTable.notificationSettings),
        ),
      );
    return Number(row?.total ?? 0);
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const cleanEmail = email.trim().toLowerCase();
    const [row] = await this.orm
      .select()
      .from(usersTable)
      .where(and(isNull(usersTable.deletedAt), sql`LOWER(${usersTable.email}) = ${cleanEmail}`))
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

    const conditions = [isNull(usersTable.deletedAt), sql`LOWER(TRIM(${usersTable.city})) = ${cleanCity}`];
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
      let displayNamePatch: { displayName: ReturnType<typeof sql> | string } | Record<string, never> = {};
      if (patch.clearDisplayName) {
        displayNamePatch = { displayName: sql`NULL` };
      } else if (patch.displayName !== undefined) {
        displayNamePatch = { displayName: patch.displayName };
      }
      const [updated] = await tx
        .update(usersTable)
        .set({
          ...displayNamePatch,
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

  /**
   * Converts a user account into an anonymized ghost/tombstone record inside a single
   * transaction: revokes sessions, clears tonight's slots, removes active `+1`s, anonymizes
   * authored plans, and scrubs all PII while preserving shared/historical plans and FK integrity.
   */
  async deleteAsGhost(userId: number, activeDate: string): Promise<boolean> {
    return await this.orm.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: usersTable.id })
        .from(usersTable)
        .where(and(eq(usersTable.id, userId), isNull(usersTable.deletedAt)))
        .limit(1);

      if (!existing) {
        return false;
      }

      // 1. Revoke all active sessions and clear user itinerary slots
      await tx.delete(sessionsTable).where(eq(sessionsTable.userId, userId));
      await tx.delete(userSlotsTable).where(eq(userSlotsTable.userId, userId));

      // 2. Remove user's +1 from active tonight plans and decrement headcounts (keeping plans alive)
      const activeJoinedRows = await tx
        .select({ activityId: activityPlusOnesTable.activityId })
        .from(activityPlusOnesTable)
        .innerJoin(activitiesTable, eq(activityPlusOnesTable.activityId, activitiesTable.id))
        .where(and(eq(activityPlusOnesTable.userId, userId), gte(activitiesTable.date, activeDate)));

      const activeActivityIds = activeJoinedRows.map((row) => row.activityId);
      if (activeActivityIds.length > 0) {
        await tx
          .delete(activityPlusOnesTable)
          .where(
            and(eq(activityPlusOnesTable.userId, userId), inArray(activityPlusOnesTable.activityId, activeActivityIds)),
          );

        await tx
          .update(activitiesTable)
          .set({ plusOnesCount: sql`GREATEST(0, ${activitiesTable.plusOnesCount} - 1)` })
          .where(inArray(activitiesTable.id, activeActivityIds));
      }

      // 3. Anonymize author attribution across all plans authored by this user
      await tx
        .update(activitiesTable)
        .set({
          usedAlias: true,
          anonymousAuthor: {
            alias: GHOST_USER_ALIAS,
            avatarColor: AvatarColor.ZINC,
          },
        })
        .where(eq(activitiesTable.userId, userId));

      // 4. Scrub PII on the user record and mark deleted (frees real email for future sign-ups)
      await tx
        .update(usersTable)
        .set({
          email: `deleted-${userId}@deleted.invalid`,
          displayName: sql`NULL`,
          anonymousAlias: GHOST_USER_ALIAS,
          useAlias: true,
          isEmailVerified: false,
          avatarColor: AvatarColor.ZINC,
          passwordHash: '',
          notificationsEnabled: false,
          notificationSettings: sql`NULL`,
          deletedAt: new Date(),
        })
        .where(eq(usersTable.id, userId));

      return true;
    });
  }
}
