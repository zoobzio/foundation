-- Publishes a page: it is on the site once every page above it is too.
-- Returns the page as it now is, and no row when there is no such page.
UPDATE pages
SET status = 'published',
    updated_at = now()
WHERE id = :id
RETURNING id, parent_id, slug, position, path, title, description, nav, status, kind,
  config, regions, revision, created_at, updated_at;
