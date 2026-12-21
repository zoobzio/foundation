import type { Doc } from "./engine";
import type { Reader } from "./reader";
import type {
  Actions,
  Config,
  Described,
  Event,
  Events,
  Index,
  IndexField,
  Key,
  Listener,
  Listing,
  Options,
  Order,
  Params,
  Service,
  State,
  Value,
} from "./types";
import type { Emitter } from "@zoobzio/kit";

import { makeEmitter, makeProxy } from "@zoobzio/kit";
import MiniSearch from "minisearch";
import {
  SEARCH_DEFAULT_LOCALE,
  SEARCH_DEFAULT_TIME_ZONE,
  SEARCH_STATE_FIELDS,
  SEARCH_VERSION,
} from "./constants";
import { engineOptions } from "./engine";
import { describe, gather, heldOf, stopsOf } from "./fields";
import { readerOf } from "./reader";

/** What a record holds of each field, by the field's key. */
type Row = Record<string, Value[]>;

/**
 * The records as they are asked: what each is known by, in order, the
 * place of each, the fields over them, and what reads them. Made anew
 * once the records have changed, the first time something is asked.
 */
type Standing = {
  keys: Key[];
  places: Map<Key, number>;
  fields: Record<string, IndexField>;
  reader: Reader;
};

/** What the service holds beside its container. */
type Held = {
  timeZone: string;
  locale: string;
  stops: string[];
  described: Record<string, Described>;
  /** The index of the words: none for a search with no text. */
  engine: MiniSearch<Doc> | null;
  /**
   * What each record holds, by its key, in the order they were added.
   * `null` for a search that was restored and has not changed since: it
   * is read back off the standing the first time it does.
   */
  rows: Map<Key, Row> | null;
  standing: Standing | null;
  /** The key of the next record of no key of its own. */
  count: number;
  /** The last search: what was asked, and what it found. */
  asked: string | null;
  found: readonly Key[];
};

/**
 * The headless search machine. Owns an index of records: the words of
 * each, for the free text, and what each holds of the fields a filter
 * names. Records are read into it as they are added, and it answers what
 * a query asks: the keys of the records the text and the filters leave,
 * in the order asked for.
 *
 * It holds no record. A record is read once, through the wiring, as it
 * is added, and known from then on by its key: the consumer keeps the
 * records, and reads the ones a search found by their keys.
 *
 * When the records are read is the consumer's to decide. A service with
 * its records in hand loads them where it runs. An app that knows its
 * records as it is built loads them there, takes a `snapshot`, serves
 * it as a file, and `restore`s it in a browser, which then reads no
 * record at all.
 *
 * The service reads and writes the `state` container through the
 * `options` middleware. The container can be a plain object or a
 * reactive proxy. Each write emits `change`. The index is held beside
 * the container, behind a function: a view may hold the service in a
 * reactive proxy, which wraps an object it reads off the service but
 * hands a function back as it is.
 */
export class SearchService<R = unknown> implements Service<R> {
  private readonly state: State;
  private readonly emitter: Emitter<Events> = makeEmitter();
  private readonly held: () => Held;

  constructor(
    public readonly id: string,
    public readonly config: Config,
    state: State,
    private readonly wiring: Actions<R> = {},
    options: Options = {},
  ) {
    this.state = makeProxy(state, SEARCH_STATE_FIELDS, options, this.emitter);
    const locale = config.locale ?? SEARCH_DEFAULT_LOCALE;
    const stops = stopsOf(config.stopWords, locale);
    const held: Held = {
      timeZone: config.timeZone ?? SEARCH_DEFAULT_TIME_ZONE,
      locale,
      stops,
      described: Object.fromEntries(
        Object.entries(wiring.fields ?? {}).map(([key, field]) => [
          key,
          describe(key, field),
        ]),
      ),
      engine: wiring.text
        ? new MiniSearch<Doc>(engineOptions(new Set(stops)))
        : null,
      rows: new Map(),
      standing: null,
      count: 0,
      asked: null,
      found: [],
    };
    this.held = () => held;
  }

  on<E extends Event>(event: E, listener: Listener<E>): () => void {
    return this.emitter.on(event, listener);
  }

  // --- state -----------------------------------------------------------

  get size(): number {
    return this.state.size;
  }

  get revision(): number {
    return this.state.revision;
  }

  get timeZone(): string {
    return this.held().timeZone;
  }

  get locale(): string {
    return this.held().locale;
  }

  get text(): boolean {
    return this.held().engine !== null;
  }

  get fields(): Record<string, Described> {
    return this.held().described;
  }

  // --- records ---------------------------------------------------------

  load(records: readonly R[]): void {
    const held = this.held();
    held.engine?.removeAll();
    held.rows = new Map();
    held.count = 0;
    this.take(records);
  }

  add(records: R | readonly R[]): void {
    const several = (given: R | readonly R[]): given is readonly R[] =>
      Array.isArray(given);
    this.take(several(records) ? records : [records]);
  }

  remove(keys: Key | readonly Key[]): void {
    const held = this.held();
    const rows = this.rows();
    let removed = false;
    for (const key of [keys].flat()) {
      if (!rows.delete(key)) continue;
      held.engine?.discard(key);
      removed = true;
    }
    if (removed) this.moved();
  }

  has(key: Key): boolean {
    const held = this.held();
    return held.rows ? held.rows.has(key) : this.standing().places.has(key);
  }

  /** Reads records into what is held, each over the one of its key. */
  private take(records: readonly R[]): void {
    const held = this.held();
    const { key: keyOf, text, fields = {} } = this.wiring;
    const rows = this.rows();
    const docs: Doc[] = [];
    for (const record of records) {
      let key = keyOf?.(record);
      if (key === undefined) {
        while (rows.has(held.count)) held.count += 1;
        key = held.count;
      }
      const row: Row = {};
      for (const [name, described] of Object.entries(held.described)) {
        const field = fields[name];
        if (!field)
          throw new Error(
            `Search "${this.id}" reads no field "${name}" of a record: its wiring names none`,
          );
        row[name] = heldOf(described, field, record, held.timeZone);
      }
      if (held.engine) {
        if (!text)
          throw new Error(
            `Search "${this.id}" reads no words of a record: its wiring names no text`,
          );
        if (rows.has(key)) held.engine.discard(key);
        docs.push({
          id: key,
          text: [text(record)]
            .flat()
            .filter((words): words is string => typeof words === "string")
            .join("\n"),
        });
      }
      rows.set(key, row);
    }
    held.engine?.addAll(docs);
    this.moved();
  }

  /**
   * What each record holds, to be changed: read back off the standing
   * where the search was restored and has not changed since.
   */
  private rows(): Map<Key, Row> {
    const held = this.held();
    if (held.rows) return held.rows;
    const { keys, fields } = this.standing();
    const rows = new Map<Key, Row>(
      keys.map((key, place) => [
        key,
        Object.fromEntries(
          Object.entries(fields).map(([name, { values, rows: at }]) => [
            name,
            (at[place] ?? []).flatMap((value) => {
              const one = values[value];
              return one === undefined ? [] : [one];
            }),
          ]),
        ),
      ]),
    );
    held.rows = rows;
    return rows;
  }

  /** The records changed: what stood, and what was found, no longer do. */
  private moved(): void {
    const held = this.held();
    held.standing = null;
    held.asked = null;
    held.found = [];
    this.state.size = held.rows?.size ?? 0;
    this.tell();
  }

  private tell(): void {
    this.state.revision = this.state.revision + 1;
    this.emitter.emit("changed", {
      id: this.id,
      size: this.size,
      revision: this.revision,
    });
  }

  // --- standing --------------------------------------------------------

  /** The records as they are asked, made anew where they have changed. */
  private standing(): Standing {
    const held = this.held();
    if (held.standing) return held.standing;
    const rows = held.rows ?? new Map<Key, Row>();
    const keys = [...rows.keys()];
    const collator = new Intl.Collator(held.locale, { numeric: true });
    const fields = Object.fromEntries(
      Object.entries(held.described).map(([name, described]) => [
        name,
        gather(
          described,
          [...rows.values()].map((row) => row[name] ?? []),
          held.timeZone,
          collator,
        ),
      ]),
    );
    held.standing = this.stand(keys, fields);
    return held.standing;
  }

  /** What reads records known by these keys, over these fields. */
  private stand(keys: Key[], fields: Record<string, IndexField>): Standing {
    const { engine, stops } = this.held();
    const places = new Map(keys.map((key, place) => [key, place]));
    return {
      keys,
      places,
      fields,
      reader: readerOf(
        keys.length,
        fields,
        new Set(stops),
        engine &&
          ((text, options) =>
            engine.search(text, options).flatMap((result) => {
              const place = places.get(result.id);
              return place === undefined ? [] : [place];
            })),
      ),
    };
  }

  // --- snapshot --------------------------------------------------------

  snapshot(): Index {
    const { timeZone, locale, stops, engine } = this.held();
    const { keys, fields } = this.standing();
    const placed = keys.every((key, place) => key === place);
    return {
      version: SEARCH_VERSION,
      size: keys.length,
      ...(!placed && { keys: [...keys] }),
      timeZone,
      locale,
      // The engine's own plain form, and nothing it still writes to.
      engine: engine ? JSON.parse(JSON.stringify(engine)) : null,
      stops: [...stops],
      fields,
    };
  }

  restore(index: Index): void {
    if (index.version !== SEARCH_VERSION)
      throw new Error(
        `A search index of version ${String(index.version)} is not read: rebuild it for version ${SEARCH_VERSION}`,
      );
    const held = this.held();
    held.timeZone = index.timeZone;
    held.locale = index.locale;
    held.stops = [...index.stops];
    held.described = Object.fromEntries(
      Object.entries(index.fields).map(
        ([key, { match, operators, defaultOperator }]) => [
          key,
          {
            match,
            ...(operators && { operators }),
            ...(defaultOperator !== undefined && { defaultOperator }),
          },
        ],
      ),
    );
    // The loader the library's own `loadJSON` parses a string for: the
    // index is parsed already, with the file it came in.
    held.engine = index.engine
      ? MiniSearch.loadJS<Doc>(index.engine, engineOptions(new Set(held.stops)))
      : null;
    held.rows = null;
    held.count = index.size;
    held.asked = null;
    held.found = [];
    held.standing = this.stand(
      index.keys ?? Array.from({ length: index.size }, (_, place) => place),
      index.fields,
    );
    this.state.size = index.size;
    this.tell();
  }

  // --- search ----------------------------------------------------------

  search(params: Params = {}, order: Order = "position"): readonly Key[] {
    const held = this.held();
    const asking = JSON.stringify([
      params.text ?? "",
      params.filters ?? [],
      order,
    ]);
    if (asking !== held.asked) {
      const { keys, reader } = this.standing();
      held.found = reader.search(params, order).flatMap((place) => {
        const key = keys[place];
        return key === undefined ? [] : [key];
      });
      held.asked = asking;
    }
    return held.found;
  }

  values(key: string): Value[] {
    return this.standing().fields[key]?.values ?? [];
  }

  branch(
    key: string,
    path: string | readonly string[],
    records: readonly Key[],
  ): Listing {
    const { keys, places, reader } = this.standing();
    const { records: here, folders } = reader.branch(
      key,
      path,
      records.flatMap((record) => {
        const place = places.get(record);
        return place === undefined ? [] : [place];
      }),
    );
    return {
      records: here.flatMap((place) => {
        const record = keys[place];
        return record === undefined ? [] : [record];
      }),
      folders,
    };
  }
}
