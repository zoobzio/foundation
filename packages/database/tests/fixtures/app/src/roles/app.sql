-- The app signs users in and keeps their views. It manages no one. What a
-- user may do it reads through `user_access`, and not the tables under it.
GRANT SELECT ON users, user_access, profiles TO app;
GRANT SELECT, INSERT, UPDATE ON identities TO app;
GRANT SELECT, INSERT, UPDATE, DELETE ON views TO app;
