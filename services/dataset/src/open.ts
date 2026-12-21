import type { Bundle, Config, OpenOptions, Opened, Service } from "./types";

import { DatasetService } from "./service";
import { createDatasetState } from "./state";

/** Whether what a service was handed is a dataset service, not a bundle. */
const serves = <B extends Bundle>(
  source: B | Service<B>,
): source is Service<B> => "init" in source;

/**
 * Opens a dataset for a service that reads it: what the service's own
 * `open` starts from. Handed a bundle, it loads it into a dataset
 * service of its own, with a plain container. Handed a dataset service,
 * one an app made and loaded, it reads the bundle that one holds.
 *
 * Throws for a bundle of another kind or version than `config` names,
 * for a dataset service of another kind, and for one that has loaded
 * nothing: await its `init` first.
 */
export const openDataset = <B extends Bundle>(
  source: B | Service<B>,
  config: Config<B["kind"]>,
  options: OpenOptions = {},
): Opened<B> => {
  let dataset: Service<B>;
  if (serves(source)) {
    if (source.config.kind !== config.kind)
      throw new Error(
        `Not a ${config.kind} dataset: ${String(source.config.kind)}`,
      );
    dataset = source;
  } else {
    const service = new DatasetService<B>(
      `${config.kind}-dataset`,
      config,
      createDatasetState(),
      { fetch: () => source, ...(options.now && { now: options.now }) },
    );
    service.load(source);
    dataset = service;
  }
  const { bundle, index, query } = dataset;
  if (bundle === null || index === null)
    throw new Error(
      `The dataset "${dataset.id}" is not loaded: await its init first`,
    );
  return { dataset, bundle, index, query };
};
