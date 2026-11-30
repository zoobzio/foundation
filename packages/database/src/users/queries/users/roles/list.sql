-- The roles of the site, by name, each with the scopes it grants.
SELECT roles.name, roles.description,
  ARRAY(
    SELECT role_scopes.scope FROM role_scopes
    WHERE role_scopes.role = roles.name
    ORDER BY role_scopes.scope
  ) AS scopes
FROM roles
ORDER BY roles.name;
