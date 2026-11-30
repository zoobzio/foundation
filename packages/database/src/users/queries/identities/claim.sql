-- A first sign-in: links an identity to the user invited by its email, and
-- returns whose it now is. Pass only an email the provider verified. No
-- row, and nothing linked, when no user has the email, when the user is
-- disabled, when the identity is already someone's, or when the user has
-- an identity of this issuer already: an address handed to another
-- account at the provider does not take the user over.
INSERT INTO identities (issuer, subject, user_id, meta, signed_in_at)
SELECT :issuer::text, :subject::text, users.id, :meta::jsonb, now()
FROM users
WHERE lower(users.email) = lower(:email::text)
  AND users.disabled_at IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM identities
    WHERE identities.user_id = users.id
      AND identities.issuer = :issuer::text
  )
ON CONFLICT (issuer, subject) DO NOTHING
RETURNING user_id;
