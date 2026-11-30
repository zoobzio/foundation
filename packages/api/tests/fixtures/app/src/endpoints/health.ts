import { apiary } from "open-apiary";
import { z } from "zod";

/** An endpoint of the app's own, beside those of the presets. */
export default apiary
  .GET("/health", {}, z.object({ ok: z.literal(true) }))
  .handle(() => ({ ok: true }))
  .withTags("system");
