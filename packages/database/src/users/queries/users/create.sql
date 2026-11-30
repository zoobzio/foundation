-- Makes a user: one invited by their email, before they have signed in, or
-- one who just has, to link their identity to.
INSERT INTO users (email, name, picture)
VALUES (:email, :name, :picture)
RETURNING id, email, name, picture, meta, disabled_at, created_at, updated_at;
