-- CreateTable
CREATE TABLE "auth"."deleted_accounts" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "reason" TEXT NOT NULL DEFAULT 'gdpr_self_service',
    "deleted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deleted_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "deleted_accounts_email_key" ON "auth"."deleted_accounts"("email");

-- CreateIndex
CREATE INDEX "deleted_accounts_username_idx" ON "auth"."deleted_accounts"("username");
