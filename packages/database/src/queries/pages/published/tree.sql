-- The pages that are on the site, in the order a tree lists them: a page,
-- then the pages under it, each level in the order of its positions. A
-- page is on the site when it and every page above it are published, so
-- none, while the root is a draft. What a page is made of is left out: it
-- is what a menu and a build of the site name their pages from, and
-- `pages.published.resolve` reads one.
WITH RECURSIVE walk AS (
  SELECT pages.id, ARRAY[]::int[] AS places, ARRAY[]::uuid[] AS ids
  FROM pages
  WHERE pages.parent_id IS NULL AND pages.status = 'published'
  UNION ALL
  SELECT pages.id, walk.places || pages.position, walk.ids || pages.id
  FROM pages
  JOIN walk ON pages.parent_id = walk.id
  WHERE pages.status = 'published'
)
SELECT pages.id, pages.parent_id, pages.slug, pages.position, pages.path, pages.title, pages.description, pages.nav, pages.updated_at
FROM pages
JOIN walk ON walk.id = pages.id
ORDER BY walk.places, walk.ids;
