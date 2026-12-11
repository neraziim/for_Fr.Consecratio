BEGIN;

CREATE TYPE "PrayerType" AS ENUM (
  'ORATIO_DOMINICA_AVE_MARIA', 'ORATIO_PRO_SACERDOTE', 'PRECATIO_ROSARII', 'PRECATIO_SAGITTAE', 'MISSA'
);

CREATE TABLE "Profile" (
  "id" UUID PRIMARY KEY,
  "name" TEXT NOT NULL,
  "baptismName" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "Profile_name_baptismName_key" ON "Profile"("name", "baptismName");

CREATE TABLE "Group" (
  "id" SERIAL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX "Group_name_key" ON "Group"("name");

CREATE TABLE "Campaign" (
  "id" UUID PRIMARY KEY,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "priestName" TEXT NOT NULL,
  "priestBaptismName" TEXT,
  "description" TEXT,
  "startsAt" TIMESTAMP(3),
  "endsAt" TIMESTAMP(3),
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "Campaign_slug_key" ON "Campaign"("slug");

CREATE TABLE "ProfileGroup" (
  "profileId" UUID NOT NULL,
  "groupId" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("profileId", "groupId"),
  CONSTRAINT "ProfileGroup_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ProfileGroup_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "CampaignGroup" (
  "campaignId" UUID NOT NULL,
  "groupId" INTEGER NOT NULL,
  PRIMARY KEY ("campaignId", "groupId"),
  CONSTRAINT "CampaignGroup_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CampaignGroup_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "Offering" (
  "id" UUID PRIMARY KEY,
  "profileId" UUID NOT NULL,
  "campaignId" UUID NOT NULL,
  "groupId" INTEGER,
  "prayerType" "PrayerType" NOT NULL,
  "count" INTEGER NOT NULL,
  "submissionId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Offering_count_positive" CHECK ("count" > 0),
  CONSTRAINT "Offering_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Offering_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Offering_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Offering_profileId_campaignId_submissionId_prayerType_key" ON "Offering"("profileId", "campaignId", "submissionId", "prayerType");
CREATE INDEX "Offering_campaignId_groupId_prayerType_idx" ON "Offering"("campaignId", "groupId", "prayerType");
CREATE INDEX "Offering_profileId_campaignId_createdAt_idx" ON "Offering"("profileId", "campaignId", "createdAt");

CREATE TABLE "Session" (
  "id" UUID PRIMARY KEY,
  "tokenHash" TEXT NOT NULL,
  "profileId" UUID NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Session_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

CREATE TABLE "LoginThrottle" (
  "key" TEXT PRIMARY KEY,
  "attempts" INTEGER NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "LoginThrottle_expiresAt_idx" ON "LoginThrottle"("expiresAt");

DO $$
DECLARE
  table_name text;
  role_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['Profile','Group','Campaign','ProfileGroup','CampaignGroup','Offering','Session','LoginThrottle'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC', table_name);
    FOREACH role_name IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
        EXECUTE format('REVOKE ALL ON public.%I FROM %I', table_name, role_name);
      END IF;
    END LOOP;
  END LOOP;
END $$;

COMMIT;
