-- Writes a role: a new one, or the description of one there is.
INSERT INTO roles (name, description)
VALUES (:name, :description)
ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description
RETURNING name, description;
