-- Lets a disabled user back in.
UPDATE users
SET disabled_at = NULL,
    updated_at = now()
WHERE id = :id AND disabled_at IS NOT NULL;
