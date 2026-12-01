-- Who an identity is: the user a provider's subject signs in as, with the
-- roles they hold and every scope they have, those of their roles and
-- those granted to them alone. No row when no user has the identity. A
-- disabled user comes back, with `disabled_at` set, for the caller to
-- refuse.
SELECT users.id, users.email, users.name, users.picture, users.meta,
  users.disabled_at, users.created_at, users.updated_at,
  user_access.roles, user_access.scopes
FROM identities
JOIN users ON users.id = identities.user_id
JOIN user_access ON user_access.user_id = users.id
WHERE identities.issuer = :issuer
  AND identities.subject = :subject;
