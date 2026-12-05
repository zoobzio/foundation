-- Takes a page off the site, and with it every page under it, each kept as
-- it is. Returns the page as it now is, and no row when there is no such
-- page.
UPDATE pages
SET status = 'draft',
    updated_at = now()
WHERE id = :id
RETURNING id, parent_id, slug, position, path, title, description, nav, status, kind,
  config, regions, revision, created_at, updated_at;
