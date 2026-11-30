-- Grants a user a scope of their own, beside those of their roles.
INSERT INTO user_scopes (user_id, scope)
VALUES (:id, :scope)
ON CONFLICT DO NOTHING;
