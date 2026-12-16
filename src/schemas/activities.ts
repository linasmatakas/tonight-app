import { z } from 'zod';
import {
  Activity,
  ActivityCategory,
  ActivityMapMode,
  ActivityVibe,
  AddActivityResponse,
  CityCategory,
  DeleteActivityResponse,
  FeedSortOrder,
  FeedTimeWindow,
  GetActivitiesMapResponse,
  GetActivitiesResponse,
  GetActivityByIdResponse,
  GetMyTonightActivitiesResponse,
  HomeCategory,
  LocationKind,
  MapCategoryGroup,
  MoveTonightSlotRequest,
  PlanScope,
  PlusOneAction,
  ScopeFilter,
  TimeSlot,
  TogglePlusOneRequest,
  TogglePlusOneResponse,
  UpdateActivityResponse,
} from '#shared/types';
import { isCategoryValidForScope } from '#shared/data/categories';
import {
  activityCategorySchema,
  anonymousAuthorSchema,
  coordinatesSchema,
  optionalTrimmedString,
  trimmedString,
} from './common';
import { ContractAuthLevel, ContractDomain, createContractGroup } from './contractDsl';

const createActivityCommonSchema = z.object({
  title: trimmedString()
    .min(3, { message: 'Plan must be at least 3 characters' })
    .max(140, { message: 'Plan must be 140 characters or less' }),
  category: z.nativeEnum(CityCategory).or(z.nativeEnum(HomeCategory)),
  scope: z.nativeEnum(PlanScope).default(PlanScope.CITY),
  vibe: z.nativeEnum(ActivityVibe).default(ActivityVibe.CHILL),
  timeSlot: z.nativeEnum(TimeSlot).optional(),
  venueOrPlace: optionalTrimmedString(trimmedString().max(100, { message: 'Location must be 100 characters or less' })),
  venueAddress: optionalTrimmedString(trimmedString().max(200, { message: 'Address must be 200 characters or less' })),
  locationKind: z.nativeEnum(LocationKind).optional(),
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
const createIdParamSchema = () => z.object({ id: trimmedString().min(1) });
const plainDateStringSchema = trimmedString().regex(/^\d{4}-\d{2}-\d{2}$/, {
  message: 'Date must be in YYYY-MM-DD format',
});

const latLngPairedRefine = {
  check: (data: { lat?: number; lng?: number }) => (data.lat === undefined) === (data.lng === undefined),
  error: {
    path: ['lat'],
    message: 'Latitude and longitude must both be provided together',
  },
};

export const addActivityRequestSchema = createActivityCommonSchema
  .extend({
    lat: z.number().finite().min(-90).max(90).optional(),
    lng: z.number().finite().min(-180).max(180).optional(),
    date: z.string().optional(),
    slot: tonightSlotSchema.optional(),
  })
  .refine(validateScopeCategory, scopeCategoryError)
  .refine(latLngPairedRefine.check, latLngPairedRefine.error);

export const updateActivityParamsSchema = createIdParamSchema();

export const updateActivityRequestSchema = createActivityCommonSchema
  .extend({
    lat: z.number().finite().min(-90).max(90).optional(),
    lng: z.number().finite().min(-180).max(180).optional(),
    userDate: optionalTrimmedString(plainDateStringSchema),
  })
  .refine(validateScopeCategory, scopeCategoryError)
  .refine(latLngPairedRefine.check, latLngPairedRefine.error);

export const activitySchema = z.object({
  id: z.number(),
  title: z.string(),
  category: activityCategorySchema,
  venueOrPlace: z.string().optional(),
  venueAddress: z.string().optional(),
  locationKind: z.nativeEnum(LocationKind).optional(),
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
  city: optionalTrimmedString(),
  region: optionalTrimmedString(),
  category: optionalTrimmedString(),
  timeWindow: z.nativeEnum(FeedTimeWindow).optional(),
  sort: z.nativeEnum(FeedSortOrder).optional(),
  q: optionalTrimmedString(),
  includePast: z.union([z.boolean(), z.string()]).optional(),
  unpinned: z.union([z.boolean(), z.string()]).optional(),
  bounds: optionalTrimmedString(),
  userDate: optionalTrimmedString(),
  userTonightDate: optionalTrimmedString(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  cursor: optionalTrimmedString(trimmedString().min(1).max(512)),
});

export const getActivitiesResponseSchema = z.object({
  activities: z.array(activitySchema),
  totalCount: z.number().int().min(0).optional(),
  hasMore: z.boolean().optional(),
  nextCursor: z.string().optional(),
  activeTonightDate: z.string().optional(),
  cutoffHoursRemaining: z.number().optional(),
  mySlotsUsed: z.number().optional(),
  maxSlots: z.number().optional(),
}) satisfies z.ZodType<GetActivitiesResponse>;

export const mapBoundsSchema = z.object({
  north: z.number().min(-90).max(90),
  south: z.number().min(-90).max(90),
  east: z.number().min(-180).max(180),
  west: z.number().min(-180).max(180),
});

export const mapHexSliceCategorySchema = z.union([z.nativeEnum(MapCategoryGroup), activityCategorySchema]);

export const mapHexCategorySliceSchema = z.object({
  category: mapHexSliceCategorySchema,
  share: z.number().min(0).max(1),
});

export const mapHexCellSchema = z.object({
  id: z.string().min(1),
  count: z.number().int().min(1),
  totalPeople: z.number().int().min(0),
  density: z.number().min(0).max(1),
  center: coordinatesSchema,
  bounds: mapBoundsSchema,
  contentBounds: mapBoundsSchema.optional(),
  hasNeighbors: z.boolean().optional(),
  polygon: z.array(z.tuple([z.number(), z.number()])).min(3),
  topCategory: mapHexSliceCategorySchema.optional(),
  categoryMix: z.array(mapHexCategorySliceSchema).max(6).optional(),
  atMaxZoom: z.boolean().optional(),
});

export const mapPinItemSchema = z.object({
  id: z.number(),
  title: z.string(),
  category: activityCategorySchema,
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  venueOrPlace: z.string().optional(),
  venueAddress: z.string().optional(),
  locationKind: z.nativeEnum(LocationKind).optional(),
  city: z.string().optional(),
  scope: z.nativeEnum(PlanScope).optional(),
  timeSlot: z.nativeEnum(TimeSlot).optional(),
  vibe: z.nativeEnum(ActivityVibe).optional(),
  plusOnesCount: z.number().int().min(0),
  hasPlusOned: z.boolean().optional(),
  isAuthor: z.boolean().optional(),
  anonymousAuthor: anonymousAuthorSchema,
  createdAt: z.coerce.date(),
  date: z.string(),
  isExpired: z.boolean().optional(),
});

export const getActivitiesMapQuerySchema = z.object({
  north: z.coerce.number().min(-90).max(90),
  south: z.coerce.number().min(-90).max(90),
  east: z.coerce.number().min(-180).max(180),
  west: z.coerce.number().min(-180).max(180),
  zoom: z.coerce.number().min(0).max(22),
  scope: z.nativeEnum(ScopeFilter).optional(),
  city: optionalTrimmedString(),
  region: optionalTrimmedString(),
  category: optionalTrimmedString(),
  timeWindow: z.nativeEnum(FeedTimeWindow).optional(),
  q: optionalTrimmedString(),
  includePast: z.union([z.boolean(), z.string()]).optional(),
  userDate: optionalTrimmedString(),
  userTonightDate: optionalTrimmedString(),
});

export const getActivitiesMapResponseSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal(ActivityMapMode.GRID),
    totalCount: z.number().int().min(0),
    totalInBounds: z.number().int().min(0),
    maxPins: z.number().int().min(1),
    atHomeCount: z.number().int().min(0),
    unpinnedCount: z.number().int().min(0),
    cells: z.array(mapHexCellSchema),
  }),
  z.object({
    mode: z.literal(ActivityMapMode.PINS),
    totalCount: z.number().int().min(0),
    totalInBounds: z.number().int().min(0),
    maxPins: z.number().int().min(1),
    atHomeCount: z.number().int().min(0),
    unpinnedCount: z.number().int().min(0),
    pins: z.array(mapPinItemSchema),
  }),
]) satisfies z.ZodType<GetActivitiesMapResponse>;

export const getMyTonightActivitiesQuerySchema = z.object({
  userDate: optionalTrimmedString(),
  userTonightDate: optionalTrimmedString(),
});

export const getMyTonightActivitiesResponseSchema = z.object({
  activities: z.array(activitySchema),
}) satisfies z.ZodType<GetMyTonightActivitiesResponse>;

export const moveTonightSlotRequestSchema = z.object({
  fromSlot: tonightSlotSchema,
  toSlot: tonightSlotSchema,
  userDate: optionalTrimmedString(),
}) satisfies z.ZodType<MoveTonightSlotRequest>;

export const addActivityResponseSchema = z.object({
  activity: activitySchema,
  currentCount: z.number().optional(),
  remaining: z.number().optional(),
}) satisfies z.ZodType<AddActivityResponse>;

export const updateActivityResponseSchema = z.object({
  activity: activitySchema,
}) satisfies z.ZodType<UpdateActivityResponse>;

export const getActivityByIdParamsSchema = createIdParamSchema();
export const getActivityByIdResponseSchema = z.object({
  activity: activitySchema,
}) satisfies z.ZodType<GetActivityByIdResponse>;

export const togglePlusOneParamsSchema = createIdParamSchema();
export const togglePlusOneRequestSchema = z.object({
  action: z.nativeEnum(PlusOneAction),
  userDate: optionalTrimmedString(),
}) satisfies z.ZodType<TogglePlusOneRequest>;
export const togglePlusOneResponseSchema = z.object({
  id: z.number().optional(),
  hasPlusOned: z.boolean(),
  plusOnesCount: z.number(),
  alreadyJoined: z.boolean().optional(),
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

export const activitiesContracts = createContractGroup(ContractDomain.ACTIVITIES, '/api/activities', (r) => ({
  getActivities: r.get('/', 'Get activities with scope, city, category, and sort filters', {
    auth: ContractAuthLevel.OPTIONAL,
    query: getActivitiesQuerySchema,
    response: getActivitiesResponseSchema,
  }),
  getActivitiesMap: r.get('/map', 'Get spatial hex clusters or capped pins for the active map viewport', {
    auth: ContractAuthLevel.OPTIONAL,
    query: getActivitiesMapQuerySchema,
    response: getActivitiesMapResponseSchema,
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
  updateActivity: r.put('/:id', 'Edit a solo-authored tonight plan (locked once another user joins)', {
    auth: ContractAuthLevel.REQUIRED,
    params: updateActivityParamsSchema,
    body: updateActivityRequestSchema,
    response: updateActivityResponseSchema,
    errorStatusCodes: [400, 403, 404, 409],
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
    errorStatusCodes: [400, 403, 404],
  }),
}));
