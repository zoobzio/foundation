-- The saved views of a site's lists: an arrangement of one of them, saved
-- under a name to come back to. One table serves every list: `surface`
-- names the list a view is over, and `payload` holds the arrangement as
-- that list reads it, whose shape is the surface's own and so is checked
-- where it is written, not here. A view is its user's own, and goes when
-- they do. Its id is made by whoever saves it, and is theirs to choose: a
-- user's view under the id of one the app has takes its place for them.
CREATE TABLE views (
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  surface text NOT NULL CHECK (surface <> ''),
  id text NOT NULL CHECK (id <> ''),
  name text NOT NULL CHECK (name <> ''),
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, surface, id)
);
