-- The pages of a site: one row a page, which holds what the page is made
-- of. The pages are a tree, and the tree is the site's addresses: a page is
-- under another, named among those beside it by its `slug`, one step of
-- its address, and its `path` is the steps from the top down to it. One
-- page is under none: the root, the site's home, whose slug is empty and
-- whose path is `/`. `position` is where a page stands among those beside
-- it, from zero, and `nav` whether a menu of the site lists it.
--
-- What a page is made of is a variant, named by `kind`: text the site's
-- code has a variant for, as a scope is, so the table holds it as text.
-- `config` is the variant's own settings, whose shape is the kind's and so
-- is checked where it is written, not here. `regions` is the blocks of the
-- page, each a list under the name of the part of the page it fills, as
-- `@zoobzio/blocks` holds a list: a variant says which parts it has, and
-- one it has no part for is kept and not drawn. `revision` counts the
-- times what the page is made of was written, so a write made over one
-- that is no longer held can be told.
--
-- A page is a `draft` until it is `published`, and is on the site when it
-- and every page above it are: a draft keeps what is under it off the site
-- with it.
CREATE TABLE pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- The page it is under. A page that holds another is not removed from
  -- over it.
  parent_id uuid REFERENCES pages (id),
  slug text NOT NULL,
  position int NOT NULL DEFAULT 0 CHECK (position >= 0),
  -- Written by `pages_placed` and by nothing else: an insert names none,
  -- and the default stands only until the trigger has run. A path is one
  -- page's, which is what holds a slug to be its page's own among those
  -- beside it: a slug taken there is refused as a path taken.
  path text NOT NULL DEFAULT '' CONSTRAINT pages_path_taken UNIQUE,
  title text NOT NULL CHECK (title <> ''),
  description text,
  nav boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'draft'
    CONSTRAINT pages_status_check CHECK (status IN ('draft', 'published')),
  kind text NOT NULL CHECK (kind <> ''),
  config jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(config) = 'object'),
  regions jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(regions) = 'object'),
  revision int NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- The root alone has no slug, and every other page has one.
  CONSTRAINT pages_slug_root CHECK ((parent_id IS NULL) = (slug = '')),
  -- A slug is one step of an address: it holds none of what an address
  -- reads as something else, the slash and the backslash, which part one
  -- step from the next, the question mark, which ends the path, the hash,
  -- which ends the address, and the percent sign, which encodes the rest;
  -- and it is neither of the two names an address reads as "here" and
  -- "the page above".
  CONSTRAINT pages_slug_step CHECK (
    slug !~ '[/\\?#%]' AND slug NOT IN ('.', '..')
  )
);

-- One page is under none.
CREATE UNIQUE INDEX pages_root ON pages ((true)) WHERE parent_id IS NULL;

-- The pages under one, in their order.
CREATE INDEX pages_parent ON pages (parent_id, position);

-- A page made, renamed or moved: its path is that of the page it is under
-- and its own slug after it. The root is not moved, and no page is moved
-- under itself, nor under a page that is under it.
CREATE FUNCTION pages_placed() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  above text;
BEGIN
  IF NEW.parent_id IS NULL THEN
    NEW.path := '/';
    RETURN NEW;
  END IF;
  SELECT path INTO above FROM pages WHERE id = NEW.parent_id;
  IF NOT FOUND THEN
    -- No such page to be under: the reference refuses the row.
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND (
    OLD.parent_id IS NULL
    OR NEW.parent_id = OLD.id
    OR left(above, length(OLD.path) + 1) = OLD.path || '/'
  ) THEN
    RAISE EXCEPTION 'a page is not moved under itself'
      USING ERRCODE = 'check_violation', CONSTRAINT = 'pages_parent_within';
  END IF;
  NEW.path := CASE WHEN above = '/' THEN '' ELSE above END || '/' || NEW.slug;
  RETURN NEW;
END;
$$;

CREATE TRIGGER pages_placed
BEFORE INSERT OR UPDATE OF parent_id, slug ON pages
FOR EACH ROW EXECUTE FUNCTION pages_placed();

-- A page renamed or moved takes every page under it along: each keeps its
-- steps below the page, after the page's new path. This writes `path`
-- alone, so it sets off neither trigger again.
CREATE FUNCTION pages_carried() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  UPDATE pages
  SET path = NEW.path || substr(path, length(OLD.path) + 1)
  WHERE left(path, length(OLD.path) + 1) = OLD.path || '/';
  RETURN NULL;
END;
$$;

CREATE TRIGGER pages_carried
AFTER UPDATE OF parent_id, slug ON pages
FOR EACH ROW
WHEN (OLD.path IS DISTINCT FROM NEW.path)
EXECUTE FUNCTION pages_carried();

-- The root: every site has a home, and every other page is made under it.
-- It is a draft, as any page is until it is published, so a site shows
-- nothing until its home is. Its title is the site's to change, and so is
-- its kind: `stack` is the one `@zoobzio/pages` has for a page of blocks
-- one under another.
INSERT INTO pages (slug, title, kind) VALUES ('', 'Home', 'stack');
