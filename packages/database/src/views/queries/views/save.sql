-- Saves a user's view of a list under the id its maker gave it: a new one
-- is written, and one there is takes the new name and payload.
INSERT INTO views (user_id, surface, id, name, payload)
VALUES (:user, :surface, :id, :name, :payload::jsonb)
ON CONFLICT (user_id, surface, id) DO UPDATE
SET name = EXCLUDED.name,
    payload = EXCLUDED.payload,
    updated_at = now()
RETURNING id, name, payload, created_at, updated_at;
