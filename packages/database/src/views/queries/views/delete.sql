-- Removes a user's view of a list.
DELETE FROM views
WHERE user_id = :user AND surface = :surface AND id = :id;
