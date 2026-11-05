
BEGIN;

-- 1. Preview: users with no job at all, and jobs the worker gave up on.
SELECT 'missing job' AS problem, u.user_id, u.user_tag_id, u.username
FROM auth.users u
WHERE NOT EXISTS (
    SELECT 1 FROM auth.seed_outbox o WHERE o.user_id = u.user_id
)
ORDER BY u.user_id;

SELECT 'failed job' AS problem, o.user_id, o.user_tag_id, o.last_error
FROM auth.seed_outbox o
WHERE o.status = 'failed'
ORDER BY o.user_id;

-- 2. Give every user that has no job one pending job.
INSERT INTO auth.seed_outbox
    (id, user_id, user_tag_id, event, status, attempts,
     next_retry_at, created_at, updated_at)
SELECT gen_random_uuid()::text,
       u.user_id,
       u.user_tag_id,
       'created',
       'pending',
       0,
       now(),
       now(),
       now()
FROM auth.users u
WHERE NOT EXISTS (
    SELECT 1 FROM auth.seed_outbox o WHERE o.user_id = u.user_id
);

-- 3. Re-queue terminal failures with a fresh attempt budget.
UPDATE auth.seed_outbox
   SET status = 'pending',
       attempts = 0,
       next_retry_at = now(),
       last_error = NULL,
       updated_at = now()
 WHERE status = 'failed';

-- 4. Verify before committing: nothing should be left 'failed', and every user
--    should now have at least one job.
SELECT status, count(*) AS jobs FROM auth.seed_outbox GROUP BY status ORDER BY status;

COMMIT;
