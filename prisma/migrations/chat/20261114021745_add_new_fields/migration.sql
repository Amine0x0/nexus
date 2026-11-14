ALTER TABLE "chat"."direct_channel"
  ALTER COLUMN "channel_id"
  SET DEFAULT nextval('chat.channel_channel_id_seq'::regclass);
