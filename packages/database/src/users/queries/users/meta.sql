-- Replaces what the site keeps with a user, whole: the caller holds it to
-- the site's schema first.
UPDATE users
SET meta = :meta::jsonb,
    updated_at = now()
WHERE id = :id
RETURNING id, meta;
