-- The app signs users in and keeps their views. It manages no one. What a
-- user may do it reads through `user_access`, and not the tables under it.
-- It reads the pages, as a site does, and writes none.
GRANT SELECT ON users, user_access, profiles, pages TO app;
GRANT SELECT, INSERT, UPDATE ON identities TO app;
GRANT SELECT, INSERT, UPDATE, DELETE ON views TO app;
