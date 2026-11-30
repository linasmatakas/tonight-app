import { z } from 'zod';
import {
  Activity,
  ActivityCategory,
  ActivityVibe,
  AddActivityResponse,
  CityCategory,
  DeleteActivityResponse,
  FeedSortOrder,
  GetActivitiesResponse,
  GetActivityByIdResponse,
  GetMyTonightActivitiesResponse,
  HomeCategory,
  MoveTonightSlotRequest,
  PlanScope,
  ScopeFilter,
  TimeSlot,
  TogglePlusOneResponse,
} from '#shared/types';
import { isCategoryValidForScope } from '#shared/data/categories';
import {
  activityCategorySchema,
  anonymousAuthorSchema,
  coordinatesSchema,
} from './common';
import { ContractAuthLevel, ContractDomain, createContractGroup } from './contractDsl';

const createActivityCommonSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, { message: 'Plan must be at least 3 characters' })
    .max(140, { message: 'Plan must be 140 characters or less' }),
  category: z.nativeEnum(CityCategory).or(z.nativeEnum(HomeCategory)),
  scope: z.nativeEnum(PlanScope).default(PlanScope.CITY),
  vibe: z.nativeEnum(ActivityVibe).default(ActivityVibe.CHILL),
  timeSlot: z.nativeEnum(TimeSlot).optional(),
  venueOrPlace: z
    .string()
    .trim()
    .max(100, { message: 'Location must be 100 characters or less' })
    .optional(),
  venueAddress: z
    .string()
    .trim()
    .max(200, { message: 'Address must be 200 characters or less' })
    .optional(),
  useAlias: z.boolean().default(true),
});

const validateScopeCategory = (data: { category?: ActivityCategory; scope: PlanScope }) =>
  isCategoryValidForScope(data.category, data.scope);

const scopeCategoryError = {
  path: ['category'],
  message: 'Selected category does not match the chosen plan scope',
};

export const createActivityFormSchema = createActivityCommonSchema
  .extend({
    coords: coordinatesSchema.optional(),
  })
  .refine(validateScopeCategory, scopeCategoryError);

const tonightSlotSchema = z.number().int().min(1).max(3);

export const addActivityRequestSchema = createActivityCommonSchema
  .extend({
    description: z
      .string()
      .trim()
      .max(500, { message: 'Description cannot exceed 500 characters' })
      .optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    city: z.string().trim().max(80).optional(),
    region: z.string().trim().max(80).optional(),
    country: z.string().trim().max(80).optional(),
    date: z.string().optional(),
    slot: tonightSlotSchema.optional(),
  })
  .refine(validateScopeCategory, scopeCategoryError);

export const activitySchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().optional(),
  category: activityCategorySchema,
  venueOrPlace: z.string().optional(),
  venueAddress: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  city: z.string().optional(),
  region: z.string().optional(),
  country: z.string().optional(),
  scope: z.nativeEnum(PlanScope).optional(),
  timeSlot: z.nativeEnum(TimeSlot).optional(),
  vibe: z.nativeEnum(ActivityVibe).optional(),
  plusOnesCount: z.number(),
  hasPlusOned: z.boolean().optional(),
  isAuthor: z.boolean().optional(),
  usedAlias: z.boolean().optional(),
  anonymousAuthor: anonymousAuthorSchema,
  createdAt: z.coerce.date(),
  date: z.string(),
  isExpired: z.boolean().optional(),
  slot: tonightSlotSchema.optional(),
}) satisfies z.ZodType<Activity>;

export const getActivitiesQuerySchema = z.object({
  scope: z.nativeEnum(ScopeFilter).optional(),
  city: z.string().optional(),
  region: z.string().optional(),
  category: z.string().optional(),
  sort: z.nativeEnum(FeedSortOrder).optional(),
  q: z.string().optional(),
  includePast: z.union([z.boolean(), z.string()]).optional(),
  userDate: z.string().optional(),
  userTonightDate: z.string().optional(),
});

export const getActivitiesResponseSchema = z.object({
  activities: z.array(activitySchema),
  activeTonightDate: z.string().optional(),
  cutoffHoursRemaining: z.number().optional(),
  mySlotsUsed: z.number().optional(),
  maxSlots: z.number().optional(),
}) satisfies z.ZodType<GetActivitiesResponse>;

export const getMyTonightActivitiesQuerySchema = z.object({
  userDate: z.string().optional(),
  userTonightDate: z.string().optional(),
});

export const getMyTonightActivitiesResponseSchema = z.object({
  activities: z.array(activitySchema),
}) satisfies z.ZodType<GetMyTonightActivitiesResponse>;

export const moveTonightSlotRequestSchema = z.object({
  fromSlot: tonightSlotSchema,
  toSlot: tonightSlotSchema,
  userDate: z.string().optional(),
}) satisfies z.ZodType<MoveTonightSlotRequest>;

export const addActivityResponseSchema = z.object({
  activity: activitySchema,
  currentCount: z.number().optional(),
  remaining: z.number().optional(),
}) satisfies z.ZodType<AddActivityResponse>;

const createIdParamSchema = () => z.object({ id: z.string().min(1) });

export const getActivityByIdParamsSchema = createIdParamSchema();
export const getActivityByIdResponseSchema = z.object({
  activity: activitySchema,
}) satisfies z.ZodType<GetActivityByIdResponse>;

export const togglePlusOneParamsSchema = createIdParamSchema();
export const togglePlusOneRequestSchema = z.object({
  userDate: z.string().optional(),
});
export const togglePlusOneResponseSchema = z.object({
  id: z.number().optional(),
  hasPlusOned: z.boolean(),
  plusOnesCount: z.number(),
  inMyTonight: z.boolean().optional(),
  slot: tonightSlotSchema.optional(),
  currentCount: z.number().optional(),
  remaining: z.number().optional(),
}) satisfies z.ZodType<TogglePlusOneResponse>;

export const deleteActivityParamsSchema = createIdParamSchema();
export const deleteActivityResponseSchema = z.object({
  keptForOthers: z.boolean().optional(),
  freedSlot: z.boolean().optional(),
  deletedId: z.number().optional(),
  remainingCount: z.number().optional(),
}) satisfies z.ZodType<DeleteActivityResponse>;

export const activitiesContracts = createContractGroup(
  ContractDomain.ACTIVITIES,
  '/api/activities',
  (r) => ({
    getActivities: r.get('/', 'Get activities with scope, city, category, and sort filters', {
      auth: ContractAuthLevel.OPTIONAL,
      query: getActivitiesQuerySchema,
      response: getActivitiesResponseSchema,
    }),
    getMyTonightActivities: r.get('/my-tonight', "Get user's personal 3 locked-in activities for tonight", {
      auth: ContractAuthLevel.REQUIRED,
      query: getMyTonightActivitiesQuerySchema,
      response: getMyTonightActivitiesResponseSchema,
    }),
    moveTonightSlot: r.put('/my-tonight/slots', 'Move or swap a locked-in activity between tonight slots', {
      auth: ContractAuthLevel.REQUIRED,
      body: moveTonightSlotRequestSchema,
      response: getMyTonightActivitiesResponseSchema,
    }),
    getActivityById: r.get('/:id', 'Get a single activity by ID for direct link views', {
      auth: ContractAuthLevel.OPTIONAL,
      params: getActivityByIdParamsSchema,
      response: getActivityByIdResponseSchema,
      errorStatusCodes: [404],
    }),
    addActivity: r.post('/', 'Create an activity (enforces 3 activities per day per user & links trending ideas)', {
      auth: ContractAuthLevel.REQUIRED,
      body: addActivityRequestSchema,
      response: addActivityResponseSchema,
      successStatusCodes: [200, 201],
      errorStatusCodes: [403],
    }),
    togglePlusOne: r.post('/:id/plus-one', 'Toggle +1 participation on an evening activity', {
      auth: ContractAuthLevel.REQUIRED,
      params: togglePlusOneParamsSchema,
      body: togglePlusOneRequestSchema,
      response: togglePlusOneResponseSchema,
      errorStatusCodes: [403, 404],
    }),
    deleteActivity: r.del('/:id', 'Leave or delete an activity and free up a tonight slot', {
      auth: ContractAuthLevel.REQUIRED,
      params: deleteActivityParamsSchema,
      response: deleteActivityResponseSchema,
      errorStatusCodes: [403, 404],
    }),
  })
);
