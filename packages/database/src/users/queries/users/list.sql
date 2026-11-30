-- Every user, in the order they were made, each with the roles they hold
-- and every scope they have.
SELECT users.id, users.email, users.name, users.picture, users.meta,
  users.disabled_at, users.created_at, users.updated_at,
  ARRAY(
    SELECT user_roles.role FROM user_roles
    WHERE user_roles.user_id = users.id
    ORDER BY user_roles.role
  ) AS roles,
  ARRAY(
    SELECT user_scopes.scope FROM user_scopes
    WHERE user_scopes.user_id = users.id
    UNION
    SELECT role_scopes.scope FROM role_scopes
    JOIN user_roles ON user_roles.role = role_scopes.role
    WHERE user_roles.user_id = users.id
    ORDER BY 1
  ) AS scopes
FROM users
ORDER BY users.created_at, users.id;
