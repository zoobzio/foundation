SELECT users.id, users.email, profiles.handle
FROM profiles
JOIN users ON users.id = profiles.user_id
WHERE profiles.handle = :handle;
