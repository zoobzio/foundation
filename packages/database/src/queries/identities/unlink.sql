-- Removes one of a user's identities: they no longer sign in with it. An
-- identity of another user is left as it is.
DELETE FROM identities
WHERE user_id = :id AND issuer = :issuer AND subject = :subject;
