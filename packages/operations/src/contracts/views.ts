import type { ViewsService } from "../types/views";

import { apiary } from "open-apiary";

/**
 * The contract of the saved views of the caller. The preset fills it with
 * a class over the database, and an API that takes the preset puts one of its own under `services/` to replace it.
 */
export const ViewsContract = apiary.contract<ViewsService>("zoobzio.views");
