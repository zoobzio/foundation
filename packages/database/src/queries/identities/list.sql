-- The ways a user signs in, in the order they were linked.
SELECT issuer, subject, meta, signed_in_at, created_at
FROM identities
WHERE user_id = :id
ORDER BY created_at, issuer, subject;
