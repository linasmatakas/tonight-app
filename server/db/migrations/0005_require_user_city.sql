UPDATE "users" AS u
SET
  "city_lat" = agg.avg_lat,
  "city_lng" = agg.avg_lng,
  "city_region" = COALESCE(NULLIF(TRIM(u."city_region"), ''), agg.sample_region, u."city"),
  "city_country" = COALESCE(NULLIF(TRIM(u."city_country"), ''), agg.sample_country, '')
FROM (
  SELECT
    LOWER(TRIM("city")) AS city_key,
    AVG("lat") AS avg_lat,
    AVG("lng") AS avg_lng,
    MAX(NULLIF(TRIM("region"), '')) AS sample_region,
    MAX(NULLIF(TRIM("country"), '')) AS sample_country
  FROM "activities"
  WHERE "lat" IS NOT NULL
    AND "lng" IS NOT NULL
    AND NULLIF(TRIM("city"), '') IS NOT NULL
  GROUP BY LOWER(TRIM("city"))
) AS agg
WHERE (u."city_lat" IS NULL OR u."city_lng" IS NULL)
  AND LOWER(TRIM(COALESCE(u."city", ''))) = agg.city_key;
--> statement-breakpoint
UPDATE "users"
SET
  "city" = 'New York',
  "city_region" = 'New York',
  "city_country" = 'United States',
  "city_lat" = 40.7128,
  "city_lng" = -74.006
WHERE NULLIF(TRIM(COALESCE("city", '')), '') IS NULL
  OR "city_lat" IS NULL
  OR "city_lng" IS NULL;
--> statement-breakpoint
UPDATE "users"
SET
  "city_region" = COALESCE(NULLIF(TRIM("city_region"), ''), "city"),
  "city_country" = COALESCE("city_country", '')
WHERE "city_region" IS NULL
  OR "city_country" IS NULL;
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "city" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "city_region" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "city_country" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "city_lat" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "city_lng" SET NOT NULL;
