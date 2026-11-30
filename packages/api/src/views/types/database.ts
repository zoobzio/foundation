import type { contract } from "@zoobzio/database/views";
import type { Groups } from "bezoar";

/**
 * The database of the views preset: the `views` queries of
 * `@zoobzio/database/views`. The preset leaves its contract open, and the
 * API that takes the preset fills it with a class under its `services/`
 * that holds the group of its own database, which has it when its
 * `bezoar.config.ts` names that preset.
 */
export type ViewsDatabase = Pick<Groups<typeof contract>, "views">;
