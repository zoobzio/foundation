import type { Scope } from "@zoobzio/patents";

declare module "open-apiary" {
  /**
   * The scopes an endpoint of the preset may ask for: those of
   * `@zoobzio/patents`, so `withScopes` takes no other. It checks the source
   * of the preset alone, and is outside the layout of the kit so the build
   * does not ship it: an app declares the vocabulary of its own contract.
   */
  interface Vocabulary {
    scope: Scope;
  }
}
