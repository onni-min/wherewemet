export type Migration = {
  version: number;
  name: string;
  /** One SQL statement per entry (the Db interface runs single statements). */
  statements: string[];
};
