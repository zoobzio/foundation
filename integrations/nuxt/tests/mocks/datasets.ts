// Vitest shim for the `#datasets` manifest the datasets module writes: the
// datasets an app was built with. A test names the ones it reads.
import type { Head } from "@zoobzio/dataset";

export const datasets: Record<
  string,
  { kind: string; path: string; head?: Head | null }
> = {};
