import {
  bigint,
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type { AnonymousAuthor, NotificationPreferences } from '#shared/types';

export const usersTable = pgTable('users', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  email: text('email').notNull().unique(),
  displayName: text('display_name'),
  anonymousAlias: text('anonymous_alias').notNull(),
  useAlias: boolean('use_alias').notNull().default(true),
  isGuest: boolean('is_guest').notNull().default(false),
  isEmailVerified: boolean('is_email_verified'),
  avatarColor: text('avatar_color').notNull(),
  city: text('city').notNull(),
  cityRegion: text('city_region').notNull(),
  cityCountry: text('city_country').notNull(),
  cityLat: doublePrecision('city_lat').notNull(),
  cityLng: doublePrecision('city_lng').notNull(),
  passwordHash: text('password_hash').notNull(),
  notificationsEnabled: boolean('notifications_enabled').notNull().default(false),
  notificationSettings: jsonb('notification_settings').$type<NotificationPreferences>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
});

export const activitiesTable = pgTable(
  'activities',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    userId: integer('user_id')
      .notNull()
      .references(() => usersTable.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    category: text('category').notNull(),
    venueOrPlace: text('venue_or_place'),
    venueAddress: text('venue_address'),
    locationKind: text('location_kind'),
    lat: doublePrecision('lat'),
    lng: doublePrecision('lng'),
    city: text('city'),
    region: text('region'),
    country: text('country'),
    scope: text('scope'),
    timeSlot: text('time_slot'),
    vibe: text('vibe'),
    plusOnesCount: integer('plus_ones_count').notNull().default(0),
    usedAlias: boolean('used_alias'),
    anonymousAuthor: jsonb('anonymous_author').$type<AnonymousAuthor>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    date: text('date').notNull(),
  },
  (table) => [
    index('activities_date_idx').on(table.date),
    index('activities_city_date_idx').on(table.city, table.date),
    index('activities_user_id_idx').on(table.userId),
  ],
);

export const activityPlusOnesTable = pgTable(
  'activity_plus_ones',
  {
    activityId: integer('activity_id')
      .notNull()
      .references(() => activitiesTable.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => usersTable.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.activityId, table.userId] })],
);

export const userSlotsTable = pgTable(
  'user_slots',
  {
    userId: integer('user_id')
      .notNull()
      .references(() => usersTable.id, { onDelete: 'cascade' }),
    date: text('date').notNull(),
    slot: integer('slot').notNull(),
    activityId: integer('activity_id')
      .notNull()
      .references(() => activitiesTable.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.userId, table.date, table.slot] })],
);

export const sessionsTable = pgTable(
  'sessions',
  {
    token: text('token').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => usersTable.id, { onDelete: 'cascade' }),
    createdAt: bigint('created_at', { mode: 'number' }).notNull(),
    expiresAt: bigint('expires_at', { mode: 'number' }).notNull(),
    lastUsedAt: bigint('last_used_at', { mode: 'number' }).notNull(),
  },
  (table) => [index('sessions_user_id_idx').on(table.userId)],
);
