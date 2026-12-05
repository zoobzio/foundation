-- Makes a page under another, after the pages there already: a draft, at
-- its first revision. Returns the page, and no row, with nothing made,
-- when there is no page to make it under. A slug a page there has already
-- is refused by `pages_path_taken`.
INSERT INTO pages (
  parent_id, slug, position, title, description, nav, kind, config, regions
)
SELECT above.id, :slug,
  (SELECT count(*) FROM pages AS beside WHERE beside.parent_id = above.id),
  :title, :description, :nav, :kind, :config::jsonb, :regions::jsonb
FROM pages AS above
WHERE above.id = :parent
RETURNING id, parent_id, slug, position, path, title, description, nav, status, kind,
  config, regions, revision, created_at, updated_at;
