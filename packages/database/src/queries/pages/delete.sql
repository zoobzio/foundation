-- Removes a page that holds no other. Nothing is removed when there is no
-- such page, when it is the root, or when a page is under it, and the one
-- row says which: `found`, `root`, and `held`, how many pages are under
-- it. The pages it stood beside close up.
WITH target AS (
  SELECT id, parent_id, position FROM pages WHERE id = :id
),
said AS (
  SELECT
    EXISTS (SELECT 1 FROM target) AS found,
    EXISTS (SELECT 1 FROM target WHERE parent_id IS NULL) AS root,
    (SELECT count(*) FROM pages WHERE pages.parent_id = :id)::int AS held
),
removed AS (
  DELETE FROM pages
  USING said
  WHERE pages.id = :id AND NOT said.root AND said.held = 0
  RETURNING pages.parent_id, pages.position
),
closed AS (
  UPDATE pages
  SET position = pages.position - 1
  FROM removed
  WHERE pages.parent_id = removed.parent_id
    AND pages.position > removed.position
)
SELECT found, root, held FROM said;
