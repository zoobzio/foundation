import type { Match, Value } from "./types";

import { Temporal } from "temporal-polyfill";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Text as a search compares it: case and accents aside. */
export const fold = (text: string): string =>
  text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * A date or a date-time as the day it is in a zone: an instant is read in
 * the zone, and a local time is its own day. Nothing for what does not
 * read as either.
 */
export const dayIn = (value: string, zone: string): string | null => {
  try {
    if (DAY.test(value)) return Temporal.PlainDate.from(value).toString();
    if (/(Z|[+-]\d{2}:?\d{2})$/i.test(value))
      return Temporal.Instant.from(value)
        .toZonedDateTimeISO(zone)
        .toPlainDate()
        .toString();
    return Temporal.PlainDateTime.from(value).toPlainDate().toString();
  } catch {
    return null;
  }
};

/**
 * What a matcher holds of a value read off a record: text as it was
 * found, a number, or a day. Nothing for a value the matcher cannot read.
 */
export const hold = (
  match: Match,
  value: Value,
  zone: string,
): Value | null => {
  if (match === "number") {
    const amount = typeof value === "number" ? value : Number(value);
    return Number.isFinite(amount) ? amount : null;
  }
  if (match === "date") return dayIn(String(value), zone);
  return String(value);
};

/**
 * What a filter's value is compared as: folded text, a number, or a day.
 * Nothing for a value the matcher cannot read, which no record matches.
 */
export const term = (match: Match, value: string): Value | null => {
  if (match === "number") {
    const amount = value.trim() === "" ? Number.NaN : Number(value);
    return Number.isFinite(amount) ? amount : null;
  }
  if (match === "date") return DAY.test(value) ? value : null;
  return fold(value);
};
