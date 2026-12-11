BEGIN;

ALTER TABLE "Group" ADD COLUMN "isRestricted" BOOLEAN NOT NULL DEFAULT false;

UPDATE "Group" SET "isRestricted" = true WHERE "name" = '청소년위원회';

COMMIT;
