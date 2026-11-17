-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "fake";

-- CreateTable
CREATE TABLE "fake"."fake_items" (
    "id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "owner_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fake_items_pkey" PRIMARY KEY ("id")
);

