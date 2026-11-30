-- A user's views of one list, in the order they were saved.
SELECT id, name, payload, created_at, updated_at
FROM views
WHERE user_id = :user AND surface = :surface
ORDER BY created_at, id;
