-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "settings";

-- CreateTable
CREATE TABLE "settings"."users" (
    "id" TEXT NOT NULL,
    "user_tag_id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT,
    "avatar_url" TEXT,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settings"."settings" (
    "id" TEXT NOT NULL,
    "role_title" TEXT NOT NULL DEFAULT '',
    "status" TEXT DEFAULT 'online',
    "theme" TEXT NOT NULL DEFAULT 'dark',
    "language" TEXT NOT NULL DEFAULT 'en',
    "two_factor_auth" BOOLEAN NOT NULL DEFAULT false,
    "app_notifications" BOOLEAN NOT NULL DEFAULT true,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_user_tag_id_key" ON "settings"."users"("user_tag_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "settings"."users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "settings_user_id_key" ON "settings"."settings"("user_id");

-- CreateIndex
CREATE INDEX "settings_user_id_idx" ON "settings"."settings"("user_id");

-- AddForeignKey
ALTER TABLE "settings"."settings" ADD CONSTRAINT "settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "settings"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

