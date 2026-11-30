-- Has a role grant a scope, to everyone who holds it.
INSERT INTO role_scopes (role, scope)
VALUES (:name, :scope)
ON CONFLICT DO NOTHING;
