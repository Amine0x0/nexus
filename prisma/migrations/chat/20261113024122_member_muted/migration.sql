-- AlterTable
ALTER TABLE "direct_channel" ALTER COLUMN "channel_id" SET DEFAULT nextval('chat.channel_channel_id_seq'::regclass),
ALTER COLUMN "channel_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "member" ADD COLUMN     "muted" BOOLEAN NOT NULL DEFAULT false;
