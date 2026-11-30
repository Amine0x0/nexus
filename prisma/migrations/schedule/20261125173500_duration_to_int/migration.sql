-- AlterTable
ALTER TABLE "schedule"."schedules" 
ALTER COLUMN "duration" TYPE INTEGER 
USING (COALESCE(NULLIF(regexp_replace("duration", '[^0-9]', '', 'g'), '')::integer, 60));
