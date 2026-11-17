-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "chat";

-- CreateEnum
CREATE TYPE "chat"."ChannelType" AS ENUM ('TEXT', 'VOICE', 'CATEGORY');

-- CreateEnum
CREATE TYPE "chat"."FriendRequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED');

-- CreateTable
CREATE TABLE "chat"."user" (
    "user_id" BIGSERIAL NOT NULL,
    "user_tag_id" TEXT,
    "username" TEXT NOT NULL,
    "avatar_url" TEXT,
    "role_title" TEXT,
    "current_activity" TEXT,
    "last_presence" TEXT,

    CONSTRAINT "user_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "chat"."guild" (
    "guild_id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "icon_url" TEXT,
    "owner_id" BIGINT NOT NULL,
    "member_count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "guild_pkey" PRIMARY KEY ("guild_id")
);

-- CreateTable
CREATE TABLE "chat"."guild_ban" (
    "guild_id" BIGINT NOT NULL,
    "user_id" BIGINT NOT NULL,
    "banned_by_id" BIGINT NOT NULL,
    "reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "guild_ban_pkey" PRIMARY KEY ("guild_id","user_id")
);

-- CreateTable
CREATE TABLE "chat"."channel" (
    "channel_id" BIGSERIAL NOT NULL,
    "guild_id" BIGINT NOT NULL,
    "name" TEXT NOT NULL,
    "topic" TEXT,
    "icon" TEXT,
    "capacity" INTEGER NOT NULL DEFAULT 100,
    "type" "chat"."ChannelType" NOT NULL DEFAULT 'TEXT',
    "category_id" BIGINT,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "channel_pkey" PRIMARY KEY ("channel_id")
);

-- CreateTable
CREATE TABLE "chat"."member" (
    "guild_id" BIGINT NOT NULL,
    "user_id" BIGINT NOT NULL,
    "nickname" TEXT,
    "role_ids" JSONB NOT NULL DEFAULT '[]',
    "muted" BOOLEAN NOT NULL DEFAULT false,
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voice_channel_id" BIGINT,

    CONSTRAINT "member_pkey" PRIMARY KEY ("guild_id","user_id")
);

-- CreateTable
CREATE TABLE "chat"."role" (
    "role_id" BIGSERIAL NOT NULL,
    "guild_id" BIGINT NOT NULL,
    "name" TEXT NOT NULL,
    "permissions" BIGINT NOT NULL DEFAULT 0,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "role_pkey" PRIMARY KEY ("role_id")
);

-- CreateTable
CREATE TABLE "chat"."message" (
    "message_id" BIGSERIAL NOT NULL,
    "channel_id" BIGINT,
    "dm_channel_id" BIGINT,
    "author_id" BIGINT NOT NULL,
    "content" TEXT NOT NULL,
    "embeds" JSONB,
    "reply_to_id" BIGINT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "edited_at" TIMESTAMP(3),

    CONSTRAINT "message_pkey" PRIMARY KEY ("message_id")
);

-- CreateTable
CREATE TABLE "chat"."reaction" (
    "reaction_id" BIGSERIAL NOT NULL,
    "message_id" BIGINT NOT NULL,
    "user_id" BIGINT NOT NULL,
    "emoji" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reaction_pkey" PRIMARY KEY ("reaction_id")
);

-- CreateTable
CREATE TABLE "chat"."file" (
    "file_id" BIGSERIAL NOT NULL,
    "message_id" BIGINT NOT NULL,
    "name" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "path" TEXT NOT NULL,

    CONSTRAINT "file_pkey" PRIMARY KEY ("file_id")
);

-- CreateTable
CREATE TABLE "chat"."friendship" (
    "user_id" BIGINT NOT NULL,
    "friend_id" BIGINT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "friendship_pkey" PRIMARY KEY ("user_id","friend_id")
);

-- CreateTable
CREATE TABLE "chat"."friend_request" (
    "request_id" BIGSERIAL NOT NULL,
    "from_id" BIGINT NOT NULL,
    "to_id" BIGINT NOT NULL,
    "status" "chat"."FriendRequestStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3),

    CONSTRAINT "friend_request_pkey" PRIMARY KEY ("request_id")
);

-- CreateTable
CREATE TABLE "chat"."block" (
    "blocker_id" BIGINT NOT NULL,
    "blocked_id" BIGINT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "block_pkey" PRIMARY KEY ("blocker_id","blocked_id")
);

-- CreateTable
CREATE TABLE "chat"."invite" (
    "invite_id" BIGSERIAL NOT NULL,
    "guild_id" BIGINT NOT NULL,
    "code" TEXT NOT NULL,
    "created_by_id" BIGINT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3),
    "used_at" TIMESTAMP(3),

    CONSTRAINT "invite_pkey" PRIMARY KEY ("invite_id")
);

-- CreateTable
CREATE TABLE "chat"."direct_channel" (
    "channel_id" BIGINT NOT NULL DEFAULT nextval('chat.channel_channel_id_seq'::regclass),
    "user_a" BIGINT NOT NULL,
    "user_b" BIGINT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "direct_channel_pkey" PRIMARY KEY ("channel_id")
);

-- CreateTable
CREATE TABLE "chat"."direct_channel_member" (
    "channel_id" BIGINT NOT NULL,
    "user_id" BIGINT NOT NULL,
    "last_read_message_id" BIGINT,

    CONSTRAINT "direct_channel_member_pkey" PRIMARY KEY ("channel_id","user_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_user_tag_id_key" ON "chat"."user"("user_tag_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_username_key" ON "chat"."user"("username");

-- CreateIndex
CREATE INDEX "guild_owner_id_idx" ON "chat"."guild"("owner_id");

-- CreateIndex
CREATE INDEX "guild_ban_user_id_idx" ON "chat"."guild_ban"("user_id");

-- CreateIndex
CREATE INDEX "channel_guild_id_position_idx" ON "chat"."channel"("guild_id", "position");

-- CreateIndex
CREATE INDEX "member_user_id_idx" ON "chat"."member"("user_id");

-- CreateIndex
CREATE INDEX "role_guild_id_idx" ON "chat"."role"("guild_id");

-- CreateIndex
CREATE INDEX "message_channel_id_message_id_idx" ON "chat"."message"("channel_id", "message_id");

-- CreateIndex
CREATE INDEX "message_dm_channel_id_message_id_idx" ON "chat"."message"("dm_channel_id", "message_id");

-- CreateIndex
CREATE INDEX "message_reply_to_id_idx" ON "chat"."message"("reply_to_id");

-- CreateIndex
CREATE INDEX "reaction_message_id_idx" ON "chat"."reaction"("message_id");

-- CreateIndex
CREATE UNIQUE INDEX "reaction_message_id_user_id_emoji_key" ON "chat"."reaction"("message_id", "user_id", "emoji");

-- CreateIndex
CREATE INDEX "file_message_id_idx" ON "chat"."file"("message_id");

-- CreateIndex
CREATE INDEX "friendship_friend_id_idx" ON "chat"."friendship"("friend_id");

-- CreateIndex
CREATE INDEX "friend_request_to_id_status_idx" ON "chat"."friend_request"("to_id", "status");

-- CreateIndex
CREATE INDEX "friend_request_from_id_status_idx" ON "chat"."friend_request"("from_id", "status");

-- CreateIndex
CREATE INDEX "block_blocked_id_idx" ON "chat"."block"("blocked_id");

-- CreateIndex
CREATE UNIQUE INDEX "invite_code_key" ON "chat"."invite"("code");

-- CreateIndex
CREATE INDEX "invite_guild_id_idx" ON "chat"."invite"("guild_id");

-- CreateIndex
CREATE UNIQUE INDEX "direct_channel_user_a_user_b_key" ON "chat"."direct_channel"("user_a", "user_b");

-- CreateIndex
CREATE INDEX "direct_channel_member_user_id_idx" ON "chat"."direct_channel_member"("user_id");

-- CreateIndex
CREATE INDEX "direct_channel_member_channel_id_idx" ON "chat"."direct_channel_member"("channel_id");

-- AddForeignKey
ALTER TABLE "chat"."guild" ADD CONSTRAINT "guild_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "chat"."user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."guild_ban" ADD CONSTRAINT "guild_ban_guild_id_fkey" FOREIGN KEY ("guild_id") REFERENCES "chat"."guild"("guild_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."guild_ban" ADD CONSTRAINT "guild_ban_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "chat"."user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."guild_ban" ADD CONSTRAINT "guild_ban_banned_by_id_fkey" FOREIGN KEY ("banned_by_id") REFERENCES "chat"."user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."channel" ADD CONSTRAINT "channel_guild_id_fkey" FOREIGN KEY ("guild_id") REFERENCES "chat"."guild"("guild_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."channel" ADD CONSTRAINT "channel_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "chat"."channel"("channel_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."member" ADD CONSTRAINT "member_guild_id_fkey" FOREIGN KEY ("guild_id") REFERENCES "chat"."guild"("guild_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."member" ADD CONSTRAINT "member_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "chat"."user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."role" ADD CONSTRAINT "role_guild_id_fkey" FOREIGN KEY ("guild_id") REFERENCES "chat"."guild"("guild_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."message" ADD CONSTRAINT "message_channel_id_fkey" FOREIGN KEY ("channel_id") REFERENCES "chat"."channel"("channel_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."message" ADD CONSTRAINT "message_dm_channel_id_fkey" FOREIGN KEY ("dm_channel_id") REFERENCES "chat"."direct_channel"("channel_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."message" ADD CONSTRAINT "message_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "chat"."user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."message" ADD CONSTRAINT "message_reply_to_id_fkey" FOREIGN KEY ("reply_to_id") REFERENCES "chat"."message"("message_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."reaction" ADD CONSTRAINT "reaction_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "chat"."message"("message_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."reaction" ADD CONSTRAINT "reaction_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "chat"."user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."file" ADD CONSTRAINT "file_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "chat"."message"("message_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."friendship" ADD CONSTRAINT "friendship_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "chat"."user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."friendship" ADD CONSTRAINT "friendship_friend_id_fkey" FOREIGN KEY ("friend_id") REFERENCES "chat"."user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."friend_request" ADD CONSTRAINT "friend_request_from_id_fkey" FOREIGN KEY ("from_id") REFERENCES "chat"."user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."friend_request" ADD CONSTRAINT "friend_request_to_id_fkey" FOREIGN KEY ("to_id") REFERENCES "chat"."user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."block" ADD CONSTRAINT "block_blocker_id_fkey" FOREIGN KEY ("blocker_id") REFERENCES "chat"."user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."block" ADD CONSTRAINT "block_blocked_id_fkey" FOREIGN KEY ("blocked_id") REFERENCES "chat"."user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."invite" ADD CONSTRAINT "invite_guild_id_fkey" FOREIGN KEY ("guild_id") REFERENCES "chat"."guild"("guild_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."invite" ADD CONSTRAINT "invite_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "chat"."user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."direct_channel_member" ADD CONSTRAINT "direct_channel_member_channel_id_fkey" FOREIGN KEY ("channel_id") REFERENCES "chat"."direct_channel"("channel_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat"."direct_channel_member" ADD CONSTRAINT "direct_channel_member_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "chat"."user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

