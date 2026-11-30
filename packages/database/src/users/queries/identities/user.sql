-- Who an identity is: the user a provider's subject signs in as, with the
-- roles they hold and every scope they have, those of their roles and
-- those granted to them alone. No row when no user has the identity. A
-- disabled user comes back, with `disabled_at` set, for the caller to
-- refuse.
SELECT users.id, users.email, users.name, users.picture, users.meta,
  users.disabled_at,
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
FROM identities
JOIN users ON users.id = identities.user_id
WHERE identities.issuer = :issuer
  AND identities.subject = :subject;
