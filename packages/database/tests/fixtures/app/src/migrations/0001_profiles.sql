-- What this site keeps of a user that it searches by, in a table of its
-- own beside the preset's.
CREATE TABLE profiles (
  user_id uuid PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  handle text NOT NULL UNIQUE
);
