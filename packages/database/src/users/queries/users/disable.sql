-- Shuts a user out, and keeps them and what is theirs. One already shut
-- out is left as they were.
UPDATE users
SET disabled_at = now(),
    updated_at = now()
WHERE id = :id AND disabled_at IS NULL;
