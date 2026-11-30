-- Marks a sign-in: when it was, and what the provider said of the user.
UPDATE identities
SET signed_in_at = now(),
    meta = :meta::jsonb
WHERE issuer = :issuer AND subject = :subject;
