import type { Match, Value } from "./types";

import { Temporal } from "temporal-polyfill";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** What a date-time that names its offset ends in: an instant. */
const OFFSET = /(Z|[+-]\d{2}:?\d{2})$/i;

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
    if (OFFSET.test(value))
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
 * A date or a date-time as the time it is in a zone, which begins with
 * its day there: an instant as it reads in the zone, with the zone's
 * offset then, so that two instants are never held as one; a local time
 * as it is; and a day as itself. Nothing for what does not read as any.
 */
export const timeIn = (value: string, zone: string): string | null => {
  try {
    if (DAY.test(value)) return Temporal.PlainDate.from(value).toString();
    if (OFFSET.test(value))
      return Temporal.Instant.from(value)
        .toZonedDateTimeISO(zone)
        .toString({ timeZoneName: "never" });
    return Temporal.PlainDateTime.from(value).toString();
  } catch {
    return null;
  }
};

/** The day of a time as `timeIn` holds it. */
export const dayOf = (time: string): string => time.slice(0, 10);

/**
 * The instant of a time as `timeIn` holds it, in nanoseconds: a local
 * time is read in the zone, and a day as the start of it there.
 */
const instantOf = (time: string, zone: string): bigint => {
  if (DAY.test(time))
    return Temporal.PlainDate.from(time).toZonedDateTime(zone).epochNanoseconds;
  if (OFFSET.test(time)) return Temporal.Instant.from(time).epochNanoseconds;
  return Temporal.PlainDateTime.from(time).toZonedDateTime(zone)
    .epochNanoseconds;
};

/**
 * Times as `timeIn` holds them, the earliest first: by the instant of
 * each, and never by its text, which the hour a clock is set back by
 * tells twice. Their days are in order with them.
 */
export const chronological = (times: readonly string[], zone: string) =>
  times
    .map((time) => ({ time, instant: instantOf(time, zone) }))
    .sort((a, b) =>
      a.instant < b.instant
        ? -1
        : a.instant > b.instant
          ? 1
          : a.time < b.time
            ? -1
            : 1,
    )
    .map(({ time }) => time);

/**
 * What a matcher holds of a value read off a record: text as it was
 * found, a number, a day, or a time. Nothing for a value the matcher
 * cannot read.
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
  if (match === "datetime") return timeIn(String(value), zone);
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
  if (match === "date" || match === "datetime")
    return DAY.test(value) ? value : null;
  return fold(value);
};
