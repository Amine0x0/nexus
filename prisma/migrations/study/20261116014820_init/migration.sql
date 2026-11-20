-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "study";

-- CreateTable
CREATE TABLE "study"."users" (
    "id" TEXT NOT NULL,
    "user_tag_id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "avatar_url" TEXT,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "study"."Folder" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "parentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Folder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "study"."Note" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '',
    "userId" TEXT NOT NULL,
    "parentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "study"."NoteLink" (
    "id" TEXT NOT NULL,
    "sourceNoteId" TEXT NOT NULL,
    "targetNoteId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NoteLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "study"."Roadmap" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "goal" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "overview" TEXT NOT NULL,
    "estimatedDuration" TEXT NOT NULL,
    "steps" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Roadmap_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_user_tag_id_key" ON "study"."users"("user_tag_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "study"."users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "study"."users"("email");

-- CreateIndex
CREATE INDEX "Folder_userId_idx" ON "study"."Folder"("userId");

-- CreateIndex
CREATE INDEX "Folder_parentId_idx" ON "study"."Folder"("parentId");

-- CreateIndex
CREATE UNIQUE INDEX "Folder_userId_parentId_name_key" ON "study"."Folder"("userId", "parentId", "name");

-- CreateIndex
CREATE INDEX "Note_userId_idx" ON "study"."Note"("userId");

-- CreateIndex
CREATE INDEX "Note_parentId_idx" ON "study"."Note"("parentId");

-- CreateIndex
CREATE INDEX "Note_updatedAt_idx" ON "study"."Note"("updatedAt");

-- CreateIndex
CREATE INDEX "NoteLink_targetNoteId_idx" ON "study"."NoteLink"("targetNoteId");

-- CreateIndex
CREATE UNIQUE INDEX "NoteLink_sourceNoteId_targetNoteId_key" ON "study"."NoteLink"("sourceNoteId", "targetNoteId");

-- CreateIndex
CREATE INDEX "Roadmap_userId_createdAt_idx" ON "study"."Roadmap"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "study"."Folder" ADD CONSTRAINT "Folder_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "study"."Folder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study"."Note" ADD CONSTRAINT "Note_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "study"."Folder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study"."NoteLink" ADD CONSTRAINT "NoteLink_sourceNoteId_fkey" FOREIGN KEY ("sourceNoteId") REFERENCES "study"."Note"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study"."NoteLink" ADD CONSTRAINT "NoteLink_targetNoteId_fkey" FOREIGN KEY ("targetNoteId") REFERENCES "study"."Note"("id") ON DELETE CASCADE ON UPDATE CASCADE;

