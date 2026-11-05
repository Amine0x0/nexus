-- CreateTable
CREATE TABLE "seed_outbox" (
    "id" TEXT NOT NULL,
    "user_id" INTEGER NOT NULL,
    "user_tag_id" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "sent_at" TIMESTAMP(3),
    "last_error" TEXT,
    "next_retry_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seed_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "seed_outbox_status_next_retry_at_idx" ON "seed_outbox"("status", "next_retry_at");
