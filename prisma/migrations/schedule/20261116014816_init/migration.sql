-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "schedule";

-- CreateEnum
CREATE TYPE "schedule"."ScheduleStatus" AS ENUM ('upcoming', 'now', 'finished');

-- CreateTable
CREATE TABLE "schedule"."users" (
    "id" TEXT NOT NULL,
    "user_tag_id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT,
    "avatar_url" TEXT,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schedule"."schedules" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "startTime" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    "status" "schedule"."ScheduleStatus" NOT NULL DEFAULT 'upcoming',
    "tag" TEXT,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "schedules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_user_tag_id_key" ON "schedule"."users"("user_tag_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "schedule"."users"("username");

-- CreateIndex
CREATE INDEX "schedules_user_id_idx" ON "schedule"."schedules"("user_id");

-- AddForeignKey
ALTER TABLE "schedule"."schedules" ADD CONSTRAINT "schedules_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "schedule"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

