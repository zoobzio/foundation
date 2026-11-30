-- Links an identity to a user the caller names: one made at their first
-- sign-in, or one adding another provider. No row when the identity is
-- already someone's.
INSERT INTO identities (issuer, subject, user_id, meta, signed_in_at)
VALUES (:issuer, :subject, :id, :meta::jsonb, now())
ON CONFLICT (issuer, subject) DO NOTHING
RETURNING user_id;
