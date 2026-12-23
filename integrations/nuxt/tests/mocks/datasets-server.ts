// Vitest shim for `#datasets-server`, what a server reads the datasets
// from. A test names the ones it reads.
export const bundles: Record<string, () => Promise<unknown>> = {};
