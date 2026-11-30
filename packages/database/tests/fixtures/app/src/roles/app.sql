-- The app signs users in and keeps their views. It manages no one.
GRANT SELECT ON users, user_roles, role_scopes, user_scopes, profiles TO app;
GRANT SELECT, INSERT, UPDATE ON identities TO app;
GRANT SELECT, INSERT, UPDATE, DELETE ON views TO app;
