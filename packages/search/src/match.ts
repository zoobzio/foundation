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

/** What stands between the folders of a path, and what writes one in a folder's name. */
const PATH_SEPARATOR = "/";
const PATH_ESCAPE = "\\";

/**
 * The folders of a path, from the root down: what stands between
 * separators, a separator or an escape after an escape read as itself.
 * A folder of no name is none, so the root's path, empty, has no folder.
 */
export const trailOf = (path: string): string[] => {
  const trail: string[] = [];
  let folder = "";
  for (let at = 0; at < path.length; at++) {
    const char = path.charAt(at);
    if (char === PATH_ESCAPE && at + 1 < path.length) {
      at++;
      folder += path.charAt(at);
    } else if (char === PATH_SEPARATOR) {
      if (folder) trail.push(folder);
      folder = "";
    } else folder += char;
  }
  if (folder) trail.push(folder);
  return trail;
};

/**
 * A path as it is written, and held: its folders from the root down, a
 * separator between them, and an escape before a separator or an escape
 * in a folder's name, so no name reads as two. The root's is empty. A
 * path begins with the path of every folder above it and a separator.
 */
export const pathOf = (trail: readonly string[]): string =>
  trail
    .filter(Boolean)
    .map((folder) =>
      folder.replace(/[\\/]/g, (char) => `${PATH_ESCAPE}${char}`),
    )
    .join(PATH_SEPARATOR);

/**
 * Paths in the order a tree is walked: a folder, then all under it, then
 * the folder beside it, folders of one parent in a locale's order and to
 * the letter where it tells none. So what lies under a folder is held
 * together, after it.
 */
export const walked = (
  paths: readonly string[],
  collator: Intl.Collator,
): string[] =>
  paths
    .map((path) => ({ path, trail: trailOf(path) }))
    .sort((a, b) => {
      const shared = Math.min(a.trail.length, b.trail.length);
      for (let depth = 0; depth < shared; depth++) {
        const one = a.trail[depth] ?? "";
        const other = b.trail[depth] ?? "";
        if (one !== other)
          return collator.compare(one, other) || (one < other ? -1 : 1);
      }
      return a.trail.length - b.trail.length;
    })
    .map(({ path }) => path);

/**
 * What a matcher holds of a value read off a record: text as it was
 * found, a number, a day, a time, or a path as `pathOf` writes one.
 * Nothing for a value the matcher cannot read.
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
  if (match === "path") return pathOf(trailOf(String(value)));
  return String(value);
};

/**
 * What a filter's value is compared as: folded text, a number, a day, or
 * a path as it is held, to the letter.
 * Nothing for a value the matcher cannot read, which no record matches.
 */
export const term = (match: Match, value: string): Value | null => {
  if (match === "number") {
    const amount = value.trim() === "" ? Number.NaN : Number(value);
    return Number.isFinite(amount) ? amount : null;
  }
  if (match === "date" || match === "datetime")
    return DAY.test(value) ? value : null;
  if (match === "path") return pathOf(trailOf(value));
  return fold(value);
};
