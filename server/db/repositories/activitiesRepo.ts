import type { PlusOneAction, User } from '#shared/types';
import type { RankedCityItem, StoredActivity } from '../../types';
import type { DrizzleDb } from '../client';
import type {
  ActivityDetailBundle,
  ActivityFeedQueryParams,
  ActivityFeedQueryResult,
  ActivityMapQueryParams,
  ActivityStatsCounts,
  AddOrJoinActivityOutcome,
  CreateActivityInput,
  DeleteActivityOutcome,
  TogglePlusOneOutcome,
  TonightSlotActivity,
  UpdateActivityInput,
  UpdateActivityOutcome,
} from '../storeTypes';
import { ActivitiesReadRepository } from './activitiesReadRepo';
import { ActivitiesWriteRepository } from './activitiesWriteRepo';

/**
 * Facade composing read queries (`ActivitiesReadRepository`) and transactional writes
 * (`ActivitiesWriteRepository`) for the activities aggregate.
 */
export class ActivitiesRepository {
  private readonly readRepo: ActivitiesReadRepository;
  private readonly writeRepo: ActivitiesWriteRepository;

  constructor(orm: DrizzleDb) {
    this.readRepo = new ActivitiesReadRepository(orm);
    this.writeRepo = new ActivitiesWriteRepository(orm);
  }

  queryFeed(params: ActivityFeedQueryParams): Promise<ActivityFeedQueryResult> {
    return this.readRepo.queryFeed(params);
  }

  queryMapCandidates(
    params: ActivityMapQueryParams,
  ): Promise<{ activities: StoredActivity[]; plusOnes: Record<string, number[]> }> {
    return this.readRepo.queryMapCandidates(params);
  }

  getDetail(activityId: number): Promise<ActivityDetailBundle | undefined> {
    return this.readRepo.getDetail(activityId);
  }

  getUserTonightSlots(userId: number, userDate: string): Promise<TonightSlotActivity[]> {
    return this.readRepo.getUserTonightSlots(userId, userDate);
  }

  getStats(city?: string, region?: string): Promise<ActivityStatsCounts> {
    return this.readRepo.getStats(city, region);
  }

  listActiveCities(userDate: string, limit?: number): Promise<RankedCityItem[]> {
    return this.readRepo.listActiveCities(userDate, limit);
  }

  async moveTonightSlot(
    userId: number,
    userDate: string,
    fromSlot: number,
    toSlot: number,
  ): Promise<TonightSlotActivity[]> {
    await this.writeRepo.moveTonightSlot(userId, userDate, fromSlot, toSlot);
    return await this.readRepo.getUserTonightSlots(userId, userDate);
  }

  addOrJoin(params: {
    user: User;
    input: CreateActivityInput;
    userTonightDate: string;
    preferredSlot?: number;
  }): Promise<AddOrJoinActivityOutcome> {
    return this.writeRepo.addOrJoin(params);
  }

  togglePlusOne(params: {
    activityId: number;
    user: User;
    userTonightDate: string;
    referenceDate: Date;
    action: PlusOneAction;
  }): Promise<TogglePlusOneOutcome> {
    return this.writeRepo.togglePlusOne(params);
  }

  deleteOrLeave(params: { activityId: number; user: User; referenceDate: Date }): Promise<DeleteActivityOutcome> {
    return this.writeRepo.deleteOrLeave(params);
  }

  updateActivity(params: {
    activityId: number;
    user: User;
    input: UpdateActivityInput;
    referenceDate: Date;
  }): Promise<UpdateActivityOutcome> {
    return this.writeRepo.updateActivity(params);
  }
}
