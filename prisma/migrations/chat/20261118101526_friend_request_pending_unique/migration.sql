-- one pending friend request per (from, to) pair; resolved rows are exempt  
CREATE UNIQUE INDEX "friend_request_one_pending_per_pair"  
ON "chat"."friend_request" ("from_id", "to_id")  
WHERE "status" = 'PENDING';  