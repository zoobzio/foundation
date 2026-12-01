-- Removes a user, and with them their identities, their roles, their
-- grants, and whatever else refers to them and goes when they do.
DELETE FROM users WHERE id = :id;
