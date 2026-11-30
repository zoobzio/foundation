import type { View, ViewRow } from "@zoobzio/schema/types";

/** Makes the view the API answers with from a row: its payload as stored. */
export const toView = (row: ViewRow): View => ({
  id: row.id,
  name: row.name,
  payload: row.payload,
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
});
