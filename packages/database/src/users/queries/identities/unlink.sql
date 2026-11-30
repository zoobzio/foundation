-- Removes one of a user's identities: they no longer sign in with it.
DELETE FROM identities WHERE issuer = :issuer AND subject = :subject;
