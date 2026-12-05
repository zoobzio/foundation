-- Writes what a page is made of, whole: its kind, the kind's settings and
-- its blocks, which the caller holds to the site's schemas first. It is
-- written over the revision the caller read, given as `revision`, or over
-- whatever is held when none is given. Returns the page as it now stands,
-- and no row when there is no such page. `stale` says nothing was written:
-- the page has been written since the revision given, and what comes back
-- is what it holds now.
WITH written AS (
  UPDATE pages
  SET kind = :kind,
      config = :config::jsonb,
      regions = :regions::jsonb,
      revision = revision + 1,
      updated_at = now()
  WHERE id = :id
    AND (:revision::int IS NULL OR revision = :revision::int)
  RETURNING id, parent_id, slug, position, path, title, description, nav, status, kind,
  config, regions, revision, created_at, updated_at
)
SELECT id, parent_id, slug, position, path, title, description, nav, status, kind,
  config, regions, revision, created_at, updated_at, false AS stale
FROM written
UNION ALL
SELECT id, parent_id, slug, position, path, title, description, nav, status, kind,
  config, regions, revision, created_at, updated_at, true AS stale
FROM pages
WHERE id = :id AND NOT EXISTS (SELECT 1 FROM written);
