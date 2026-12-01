declare module "open-apiary" {
  /**
   * Who calls the API: a user of the site. The server builds the caller of
   * a request once it knows who signed in, and `user` is their id: the `id`
   * that `identities.user` of `@zoobzio/database` returns.
   */
  interface Caller {
    readonly user: string;
  }
}

export {};
