import { z } from "zod";

/**
 * Any JSON value. It refers to itself, so it has a name, and it is one
 * validator wherever a JSON value is held: `z.json()` makes a new one on
 * each call, and a document names a validator that refers to itself by its
 * id. The id is registered on the validator itself, where `.meta()` would
 * put it on a copy whose members still refer to the nameless one.
 */
export const json = z.json().register(z.globalRegistry, { id: "Json" });
