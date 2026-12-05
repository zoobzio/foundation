-- Every page of the site, a draft as much as a published one, in the order
-- a tree lists them: a page, then the pages under it, each level in the
-- order of its positions. What a page is made of is left out: a tree
-- names its pages, and `pages.fetch` reads one.
WITH RECURSIVE walk AS (
  SELECT pages.id, ARRAY[]::int[] AS places, ARRAY[]::uuid[] AS ids
  FROM pages
  WHERE pages.parent_id IS NULL
  UNION ALL
  SELECT pages.id, walk.places || pages.position, walk.ids || pages.id
  FROM pages
  JOIN walk ON pages.parent_id = walk.id
)
SELECT pages.id, pages.parent_id, pages.slug, pages.position, pages.path, pages.title, pages.description, pages.nav, pages.status, pages.kind,
  pages.revision, pages.created_at, pages.updated_at
FROM pages
JOIN walk ON walk.id = pages.id
ORDER BY walk.places, walk.ids;
