-- Gives a user a role. One they hold already is left as it is.
INSERT INTO user_roles (user_id, role)
VALUES (:id, :role)
ON CONFLICT DO NOTHING;
