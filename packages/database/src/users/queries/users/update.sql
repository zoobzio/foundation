-- Writes what a user is known by: each of the three as given, null to
-- clear it.
UPDATE users
SET email = :email,
    name = :name,
    picture = :picture,
    updated_at = now()
WHERE id = :id
RETURNING id, email, name, picture, meta, disabled_at, created_at, updated_at;
