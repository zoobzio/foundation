import type { Field, Values } from "@zoobzio/query";
import type { GalleryColumn, RecordData } from "./types";

import { dateValues } from "@zoobzio/query";

/**
 * Whether a column appears in the search: as its `filterable` says, or
 * by default any column but an `action` or an `image` one.
 */
export const filterable = <T extends RecordData>(
  column: GalleryColumn<T>,
): boolean =>
  column.filterable ?? (column.type !== "action" && column.type !== "image");

/**
 * The query fields of the filterable columns: one per column, with the
 * operators, default operator, and values the column declares. The
 * gallery supplies no operators, and values for a `date` or `datetime`
 * column alone: the days the query's `dateValues` generates in
 * `timeZone`, where the column declares none of its own. A column that
 * declares nothing else is a bare field, free entry and no operator
 * stage. A column's properties beyond the ones the gallery and its views
 * read (what a layer widens it with, such as an icon) are carried onto
 * its field, so the search draws the field as the column does.
 */
export const fields = <T extends RecordData>(
  columns: GalleryColumn<T>[],
  timeZone: string,
): Record<string, Field> => {
  let dates: Values | undefined;
  return Object.fromEntries(
    columns.filter(filterable).map((column) => {
      const {
        key,
        label,
        type,
        sortable: _s,
        sortKey: _k,
        filterable: _f,
        operators,
        defaultOperator,
        values: declared,
        ...rest
      } = column;
      const values =
        declared ??
        (type === "date" || type === "datetime"
          ? (dates ??= dateValues(timeZone))
          : undefined);
      return [
        key,
        {
          ...rest,
          label,
          ...(operators?.length && { operators }),
          ...(operators?.length && defaultOperator && { defaultOperator }),
          ...(values && { values }),
        },
      ];
    }),
  );
};
