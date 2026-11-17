CREATE TABLE "AiDailyUsage" (
    "userId" TEXT NOT NULL,
    "usageDate" DATE NOT NULL,
    "chatMessages" INTEGER NOT NULL DEFAULT 0,
    "roadmapGenerations" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiDailyUsage_pkey" PRIMARY KEY ("userId", "usageDate")
);
