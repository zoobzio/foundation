-- Has a role grant a scope, to everyone who holds it. One it grants
-- already is left as it is. Returns the role, and no row when there is no
-- such role.
WITH granted AS (
  INSERT INTO role_scopes (role, scope)
  SELECT roles.name, :scope::text FROM roles WHERE roles.name = :name
  ON CONFLICT DO NOTHING
)
SELECT roles.name FROM roles WHERE roles.name = :name;
