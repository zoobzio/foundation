-- Takes a role from a user.
DELETE FROM user_roles WHERE user_id = :id AND role = :role;
