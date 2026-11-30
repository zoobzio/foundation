-- Has a role grant a scope no longer.
DELETE FROM role_scopes WHERE role = :name AND scope = :scope;
