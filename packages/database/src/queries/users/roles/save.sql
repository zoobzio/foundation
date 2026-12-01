-- Writes a role: a new one, or the description of one there is. Returns
-- the role with the scopes it grants.
WITH written AS (
  INSERT INTO roles (name, description)
  VALUES (:name, :description)
  ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description
  RETURNING name, description
)
SELECT written.name, written.description,
  ARRAY(
    SELECT role_scopes.scope FROM role_scopes
    WHERE role_scopes.role = written.name
    ORDER BY role_scopes.scope
  ) AS scopes
FROM written;
