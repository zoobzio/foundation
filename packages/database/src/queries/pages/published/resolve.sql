-- The page an address answers to, with what it is made of, as the site
-- draws it: `/` is the root, and `/about/staff` the page `staff` under
-- `about`. The address is walked down from the root, a step to a level,
-- through the pages that are on the site. A page whose slug is a
-- parameter, `:id`, answers to any one step there, and the step is the
-- parameter's value: the page at `/people/:id` answers `/people/ada`,
-- with `params` `{"id": "ada"}`. A page of that very slug is taken
-- before a parameter, at the first step where the two part. `params` is
-- empty for a page whose path holds no parameter. No row when no page
-- answers, or when the one that would is not on the site: it, or a page
-- above it, is a draft.
WITH RECURSIVE steps AS (
  SELECT asked.step, asked.depth
  FROM unnest(array_remove(string_to_array(:path, '/'), ''))
    WITH ORDINALITY AS asked(step, depth)
),
walk AS (
  SELECT pages.id, 0::bigint AS depth, '{}'::jsonb AS params, ARRAY[]::int[] AS taken
  FROM pages
  WHERE pages.parent_id IS NULL AND pages.status = 'published'
  UNION ALL
  SELECT pages.id, steps.depth,
    CASE WHEN pages.slug ~ '^:.'
      THEN walk.params || jsonb_build_object(substr(pages.slug, 2), steps.step)
      ELSE walk.params
    END,
    walk.taken || CASE WHEN pages.slug ~ '^:.' THEN 1 ELSE 0 END
  FROM walk
  JOIN steps ON steps.depth = walk.depth + 1
  JOIN pages ON pages.parent_id = walk.id
  WHERE pages.status = 'published'
    AND (pages.slug ~ '^:.' OR pages.slug = steps.step)
)
SELECT pages.id, pages.parent_id, pages.slug, pages.position, pages.path, pages.title, pages.description, pages.nav, pages.kind, pages.config,
  pages.regions, pages.updated_at, walk.params
FROM walk
JOIN pages ON pages.id = walk.id
WHERE walk.depth = (SELECT count(*) FROM steps)
ORDER BY walk.taken
LIMIT 1;
