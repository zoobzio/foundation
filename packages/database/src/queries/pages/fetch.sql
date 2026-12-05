-- One page, with what it is made of.
SELECT id, parent_id, slug, position, path, title, description, nav, status, kind,
  config, regions, revision, created_at, updated_at
FROM pages
WHERE id = :id;
