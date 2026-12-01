-- Removes a role, from the site and from every user who held it.
DELETE FROM roles WHERE name = :name;
