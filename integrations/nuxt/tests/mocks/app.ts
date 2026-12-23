// Vitest shim for Nuxt's `#app` entry.
//
// The layer imports every Nuxt symbol explicitly from "#app" (Vue's own API
// comes from "vue"). There is no Nuxt runtime in the vitest environment, so
// this stubs the Nuxt composables the layer uses, with real semantics:
// `useState` dedupes by key and the hook bus dispatches. Typecheck resolves
// the layer's `#app` against Nuxt's own types, not this shim, so the loose
// types here never leak.

import { reactive, ref, type Ref } from "vue";
import { vi } from "vitest";
import { contract } from "@zoobzio/prose";
import en from "@zoobzio/prose/messages/en";
import { makeProsary } from "prosary";

// --- useState ----------------------------------------------------------

const stateRegistry = new Map<string, Ref<unknown>>();

export const clearNuxtStateRegistry = () => stateRegistry.clear();

export const useState = (key: string, init?: () => unknown): Ref<unknown> => {
  const existing = stateRegistry.get(key);
  if (existing) return existing;
  const state = ref(init ? init() : undefined);
  stateRegistry.set(key, state);
  return state;
};

// --- route ---------------------------------------------------------------

// The route the layer reads, as the router holds it: reactive, so a test
// moves it as a visitor does. Reset between tests by tests/setup.ts.
type Route = {
  path: string;
  params: Record<string, string | string[]>;
  query: Record<string, string | null | (string | null)[]>;
};

export const route: Route = reactive({ path: "/", params: {}, query: {} });

export const clearNuxtRoute = () => {
  route.path = "/";
  route.params = {};
  route.query = {};
};

export const useRoute = () => route;

// Where the app is asked: one origin, at the route's path.
export const useRequestURL = () => new URL(route.path, "https://example.com");

// --- hook bus ----------------------------------------------------------

type HookFn = (...args: unknown[]) => unknown;

const hookRegistry = new Map<string, Set<HookFn>>();

export const clearNuxtHooks = () => hookRegistry.clear();

const hook = (name: string, fn: HookFn) => {
  const set = hookRegistry.get(name) ?? new Set();
  set.add(fn);
  hookRegistry.set(name, set);
  return () => {
    hookRegistry.get(name)?.delete(fn);
  };
};

const addHooks = (listeners: Record<string, HookFn>) => {
  const offs = Object.entries(listeners).map(([name, fn]) => hook(name, fn));
  return () => {
    for (const off of offs) off();
  };
};

const callHook = async (name: string, ...args: unknown[]) => {
  for (const fn of hookRegistry.get(name) ?? []) {
    await fn(...args);
  }
};

// Hookable's own: the listeners of a hook, handed to the caller's runner.
const callHookWith = <T>(
  caller: (hooks: HookFn[], args: unknown[], name: string) => T,
  name: string,
  args: unknown[],
): T => caller([...(hookRegistry.get(name) ?? [])], args, name);

// --- logger --------------------------------------------------------------

// The plugin's injections, as spies: one recorded logger per name, so a
// test can assert what a factory logged. Cleared between tests by
// tests/setup.ts.
const makeSpyLogger = () => ({
  level: ref("info"),
  backlog: ref([]),
  trace: vi.fn(),
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
});

const loggers = new Map<string, ReturnType<typeof makeSpyLogger>>();

export const clearNuxtLoggers = () => loggers.clear();

const $logger = (name = "app") => {
  const existing = loggers.get(name);
  if (existing) return existing;
  const logger = makeSpyLogger();
  loggers.set(name, logger);
  return logger;
};

// --- prosary -------------------------------------------------------------

// The app's translation service, as @prosary/nuxt would provide it: over
// the layer's own build, holding the source locale, so the factories and
// the text plugin resolve through a real service.
export const $prosary = makeProsary(contract, {
  locale: contract.locale,
  messages: en,
});

export const $t = $prosary.createResolver();

export const useNuxtApp = () => ({
  runWithContext: <T>(fn: () => T): T => fn(),
  callHook,
  hook,
  hooks: { addHooks, hook, callHookWith },
  $log: $logger(),
  $logger,
  $prosary,
  $t,
});

export const reloadNuxtApp = vi.fn();

// Runs once the app is ready: here, once what called it is done.
export const onNuxtReady = (fn: () => void) => {
  queueMicrotask(fn);
};

// A plugin is its setup function; a test calls it with a fake app.
export const defineNuxtPlugin = <P>(plugin: P): P => plugin;

// --- app shell ---------------------------------------------------------

export const useHead = () => {};

export const clearError = vi.fn();

// Records the error a page was ended with. Cleared between tests by
// tests/setup.ts.
export const showError = vi.fn();

// --- errors --------------------------------------------------------------

// Nuxt marks its errors with this non-enumerable flag; isNuxtError reads it.
const NUXT_ERROR_SIGNATURE = "__nuxt_error";

export const isNuxtError = (error: unknown) =>
  !!error && typeof error === "object" && NUXT_ERROR_SIGNATURE in error;

// Nuxt's createError, reduced to the fields the layer reads back.
export const createError = (input: string | Record<string, unknown>) => {
  const err = new Error(
    typeof input === "string" ? input : String(input.message ?? ""),
  ) as Error & Record<string, unknown>;
  Object.defineProperty(err, NUXT_ERROR_SIGNATURE, { value: true });
  if (typeof input === "object") {
    err.statusCode = input.statusCode;
    err.statusText = input.statusText;
    err.fatal = input.fatal;
    err.data = input.data;
    err.cause = input.cause;
  }
  return err;
};

// --- async data ----------------------------------------------------------

// Executes the handler at once (client-side semantics) so request wiring
// can be exercised for real; await `promise` before asserting.
const makeAsyncData = (
  handler: () => Promise<unknown>,
  options: Record<string, unknown> = {},
) => {
  const data = ref<unknown>(null);
  const error = ref<unknown>(null);
  const status = ref("idle");
  const pending = ref(false);
  const execute = async () => {
    status.value = "pending";
    pending.value = true;
    try {
      data.value = await handler();
      error.value = null;
      status.value = "success";
    } catch (caught) {
      error.value = caught;
      status.value = "error";
    } finally {
      pending.value = false;
    }
  };
  const promise = execute();
  return {
    data,
    error,
    status,
    pending,
    promise,
    options,
    execute: () => execute(),
    refresh: () => execute(),
  };
};

export const useAsyncData = (
  _key: unknown,
  handler: () => Promise<unknown>,
  options?: Record<string, unknown>,
) => makeAsyncData(handler, options);

export const useLazyAsyncData = (
  _key: unknown,
  handler: () => Promise<unknown>,
  options?: Record<string, unknown>,
) => makeAsyncData(handler, options);
