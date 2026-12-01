-- Gives a user a role. One they hold already is left as it is. Nothing is
-- given when the site has no such user or no such role, and the one row
-- says which of the two there is.
WITH given AS (
  INSERT INTO user_roles (user_id, role)
  SELECT users.id, roles.name
  FROM users, roles
  WHERE users.id = :id AND roles.name = :role
  ON CONFLICT DO NOTHING
)
SELECT
  EXISTS (SELECT 1 FROM users WHERE users.id = :id) AS user_found,
  EXISTS (SELECT 1 FROM roles WHERE roles.name = :role) AS role_found;
