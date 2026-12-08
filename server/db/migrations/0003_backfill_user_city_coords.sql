UPDATE "users" AS u
SET
  "city_lat" = agg.avg_lat,
  "city_lng" = agg.avg_lng,
  "city_region" = COALESCE(NULLIF(u."city_region", ''), agg.sample_region),
  "city_country" = COALESCE(NULLIF(u."city_country", ''), agg.sample_country)
FROM (
  SELECT
    LOWER(TRIM("city")) AS city_key,
    AVG("lat") AS avg_lat,
    AVG("lng") AS avg_lng,
    MAX("region") AS sample_region,
    MAX("country") AS sample_country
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
  "city" = NULL,
  "city_region" = NULL,
  "city_country" = NULL,
  "city_lat" = NULL,
  "city_lng" = NULL
WHERE "city" IS NOT NULL
  AND ("city_lat" IS NULL OR "city_lng" IS NULL);
