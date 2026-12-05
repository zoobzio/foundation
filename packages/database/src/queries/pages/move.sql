-- Moves a page under another, or within the one it is under, to stand at
-- `index` among the pages there, or after them all when none is given.
-- The pages it leaves and the pages it joins close up and make room, so
-- the positions of each run from zero. Every page under it goes with it.
--
-- Nothing is moved when there is no such page, when it is the root, when
-- there is no page to move it under, or when that page is the page itself
-- or under it, and the one row says which: `found`, `root`,
-- `parent_found` and `within`. A slug a page there has already is refused
-- by `pages_path_taken`.
WITH moved AS (
  SELECT id, parent_id, path FROM pages WHERE id = :id
),
above AS (
  SELECT id, path FROM pages WHERE id = :parent
),
said AS (
  SELECT
    EXISTS (SELECT 1 FROM moved) AS found,
    EXISTS (SELECT 1 FROM moved WHERE parent_id IS NULL) AS root,
    EXISTS (SELECT 1 FROM above) AS parent_found,
    EXISTS (
      SELECT 1 FROM moved, above
      WHERE above.id = moved.id
        -- Every page is under the root.
        OR moved.parent_id IS NULL
        OR left(above.path, length(moved.path) + 1) = moved.path || '/'
    ) AS within
),
-- The pages it joins, without it, each numbered as it stands.
joined AS (
  SELECT pages.id,
    row_number() OVER (ORDER BY pages.position, pages.created_at, pages.id) - 1
      AS place
  FROM pages
  WHERE pages.parent_id = :parent AND pages.id <> :id
),
slot AS (
  SELECT least(
    greatest(coalesce(:index::int, 2147483647), 0),
    (SELECT count(*) FROM joined)
  )::int AS place
),
placed AS (
  SELECT joined.id, :parent::uuid AS parent_id,
    (joined.place + CASE WHEN joined.place >= slot.place THEN 1 ELSE 0 END)::int
      AS position
  FROM joined, slot
  UNION ALL
  SELECT :id::uuid, :parent::uuid, slot.place FROM slot
  UNION ALL
  -- The pages it leaves, where it leaves any.
  SELECT pages.id, pages.parent_id,
    (row_number() OVER (ORDER BY pages.position, pages.created_at, pages.id) - 1)::int
  FROM pages, moved
  WHERE pages.parent_id = moved.parent_id
    AND moved.parent_id <> :parent
    AND pages.id <> moved.id
),
written AS (
  UPDATE pages
  SET parent_id = placed.parent_id,
      position = placed.position,
      updated_at = CASE WHEN pages.id = :id THEN now() ELSE pages.updated_at END
  FROM placed, said
  WHERE pages.id = placed.id
    AND said.found AND NOT said.root AND said.parent_found AND NOT said.within
    AND (
      pages.parent_id IS DISTINCT FROM placed.parent_id
      OR pages.position <> placed.position
    )
)
SELECT found, root, parent_found, within FROM said;
