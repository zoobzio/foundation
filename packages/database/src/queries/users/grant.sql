-- Grants a user a scope of their own, beside those of their roles. One
-- they were granted already is left as it is. Returns whose it is, and no
-- row when there is no such user.
WITH granted AS (
  INSERT INTO user_scopes (user_id, scope)
  SELECT users.id, :scope::text FROM users WHERE users.id = :id
  ON CONFLICT DO NOTHING
)
SELECT users.id FROM users WHERE users.id = :id;
