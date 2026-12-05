-- Writes what a page is known by: its slug, its title, its description,
-- null to clear it, and whether a menu lists it. Every page under it
-- takes the new slug into its path. Returns the page as it now is, and no
-- row when there is no such page. The slug of the root is empty and stays
-- so: another is refused by `pages_slug_root`, as an empty one is of any
-- other page, and one a page beside it has by `pages_path_taken`.
UPDATE pages
SET slug = :slug,
    title = :title,
    description = :description,
    nav = :nav,
    updated_at = now()
WHERE id = :id
RETURNING id, parent_id, slug, position, path, title, description, nav, status, kind,
  config, regions, revision, created_at, updated_at;
