import { describe, expect, it } from 'vitest';
import dbLineage from 'virtual:db-lineage';
import { DbAccessMode } from './dbLineageTypes';

describe('Database & API Lineage AST extractor (virtual:db-lineage)', () => {
  it('extracts all PostgreSQL schema tables, identity PKs, foreign keys, and indexes', () => {
    const tableNames = dbLineage.tables.map((t) => t.name).sort();
    expect(tableNames).toEqual(['activities', 'activity_plus_ones', 'sessions', 'user_slots', 'users']);

    const users = dbLineage.tables.find((t) => t.name === 'users');
    expect(users?.columns.find((c) => c.name === 'id')?.isIdentity).toBe(true);
    expect(users?.columns.find((c) => c.name === 'email')?.isUnique).toBe(true);

    const activities = dbLineage.tables.find((t) => t.name === 'activities');
    expect(activities?.columns.find((c) => c.name === 'user_id')?.references).toEqual({
      targetTable: 'users',
      targetColumn: 'id',
      onDelete: 'cascade',
    });
    expect(activities?.indexes.map((idx) => idx.name)).toEqual(
      expect.arrayContaining(['activities_date_idx', 'activities_city_date_idx', 'activities_user_id_idx']),
    );

    const userSlots = dbLineage.tables.find((t) => t.name === 'user_slots');
    expect(userSlots?.compositePrimaryKey).toEqual(['user_id', 'date', 'slot']);
  });

  it('extracts leaf repositories, methods, transactions, and zero orphan tables', () => {
    const repoNames = dbLineage.repositories.map((r) => r.name).sort();
    expect(repoNames).toEqual([
      'ActivitiesReadRepository',
      'ActivitiesWriteRepository',
      'SessionsRepository',
      'UsersRepository',
    ]);

    expect(dbLineage.summary.orphanTablesCount).toBe(0);
    expect(dbLineage.migrations.length).toBeGreaterThanOrEqual(2);

    const writeRepo = dbLineage.repositories.find((r) => r.name === 'ActivitiesWriteRepository');
    const addOrJoin = writeRepo?.methods.find((m) => m.methodName === 'addOrJoin');
    expect(addOrJoin?.usesTransaction).toBe(true);
    expect(addOrJoin?.tables.map((t) => t.table).sort()).toEqual([
      'activities',
      'activity_plus_ones',
      'user_slots',
      'users',
    ]);
  });

  it('traces API endpoints to direct DB tables and server helper calls accurately', () => {
    const getActivities = dbLineage.endpoints.find((ep) => ep.id === 'GET /api/activities');
    expect(getActivities).toBeDefined();
    const getActivitiesDirect = getActivities?.tables.filter((t) => !t.viaAuth) ?? [];
    expect(getActivitiesDirect.map((t) => t.table).sort()).toEqual(['activities', 'activity_plus_ones', 'users']);
    expect(getActivitiesDirect.every((t) => t.modes.includes(DbAccessMode.READ))).toBe(true);

    const postActivity = dbLineage.endpoints.find((ep) => ep.id === 'POST /api/activities');
    expect(postActivity).toBeDefined();
    const postActivityDirect = postActivity?.tables.filter((t) => !t.viaAuth) ?? [];
    expect(postActivityDirect.map((t) => t.table).sort()).toEqual([
      'activities',
      'activity_plus_ones',
      'user_slots',
      'users',
    ]);
    expect(postActivityDirect.some((t) => t.modes.includes(DbAccessMode.WRITE) && t.viaTransaction)).toBe(true);

    // Traces 1-hop helper calls (`queryActivitiesMap` -> `ActivitiesReadRepository.queryMapCandidates`)
    const getMap = dbLineage.endpoints.find((ep) => ep.id === 'GET /api/activities/map');
    expect(getMap?.tables.filter((t) => !t.viaAuth).map((t) => t.table)).toContain('activities');

    // Traces auth helper calls (`createSession` -> `SessionsRepository.create` / `pruneExpired`)
    const login = dbLineage.endpoints.find((ep) => ep.id === 'POST /api/auth/login');
    expect(
      login?.tables
        .filter((t) => !t.viaAuth)
        .map((t) => t.table)
        .sort(),
    ).toEqual(['sessions', 'users']);
  });
});
