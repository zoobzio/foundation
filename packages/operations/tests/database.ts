// A migrated database, kept as its files. Opening Postgres afresh is most
// of what a test costs, so the migrations run once for a file of tests and
// each test opens its own database from the result.
import { makeTestBezoar } from "@bezoar/testing";
import { PGlite } from "@electric-sql/pglite";

import { contract } from "@zoobzio/database";
import { migrations } from "@zoobzio/database/migrations";
import { queries } from "@zoobzio/database/queries";

/** The files of a database with the migrations applied, and nothing else. */
export const migrated = async () => {
  const client = await PGlite.create();
  const db = await makeTestBezoar(contract, {
    queries,
    migrations,
    database: () => client,
  });
  try {
    return await client.dumpDataDir("none");
  } finally {
    await db.close();
  }
};

/** A service over a database of its own, opened from those files. */
export const open = (files: Awaited<ReturnType<typeof migrated>>) =>
  makeTestBezoar(contract, {
    queries,
    migrations,
    database: { loadDataDir: files },
  });
