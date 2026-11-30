-- Takes back a scope granted to a user alone. A scope one of their roles
-- grants is the role's, and stays.
DELETE FROM user_scopes WHERE user_id = :id AND scope = :scope;
