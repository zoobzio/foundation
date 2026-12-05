-- The page at a path, with what it is made of, as the site draws it: `/`
-- is the root, and `/about/staff` the page `staff` under `about`. No row
-- when no page is there, or when it is not on the site: it, or a page
-- above it, is a draft.
WITH RECURSIVE above AS (
  SELECT pages.id, pages.parent_id, pages.status
  FROM pages
  WHERE pages.path = :path
  UNION ALL
  SELECT pages.id, pages.parent_id, pages.status
  FROM pages
  JOIN above ON pages.id = above.parent_id
)
SELECT pages.id, pages.parent_id, pages.slug, pages.position, pages.path, pages.title, pages.description, pages.nav, pages.kind, pages.config,
  pages.regions, pages.updated_at
FROM pages
WHERE pages.path = :path
  AND NOT EXISTS (SELECT 1 FROM above WHERE above.status <> 'published');
