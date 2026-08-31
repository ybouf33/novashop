/**
 * Ambient types for `node:sqlite`.
 *
 * The module is built into Node 22.5+ (this machine runs v24.9), but the
 * installed `@types/node` predates it, so `tsc` cannot resolve the import. A
 * declaration is the fix rather than a dependency bump: disk is full here, and
 * `npm i @types/node@latest` would pull a fresh tree.
 *
 * Deliberately narrow — it covers only the surface `lib/db/*` uses. Widen it
 * when the code starts needing more, so the shape stays honest about what has
 * actually been exercised.
 */

declare module 'node:sqlite' {
  /** A value SQLite can store, and therefore bind or return. */
  type SQLValue = string | number | bigint | null | Uint8Array;

  interface StatementResultingChanges {
    /** Rows inserted, updated or deleted by the last run. */
    changes: number | bigint;
    /** Rowid of the row the last INSERT created. */
    lastInsertRowid: number | bigint;
  }

  class StatementSync {
    /** Every matching row. The generic is the caller's assertion about shape. */
    all<T = Record<string, SQLValue>>(...params: SQLValue[]): T[];
    /** The first matching row, or `undefined` when there is none. */
    get<T = Record<string, SQLValue>>(...params: SQLValue[]): T | undefined;
    run(...params: SQLValue[]): StatementResultingChanges;
    /** Return plain objects (default) rather than arrays of column values. */
    setReadBigInts(readBigInts: boolean): void;
    setAllowBareNamedParameters(allow: boolean): void;
    sourceSQL(): string;
    expandedSQL(): string;
  }

  interface DatabaseSyncOptions {
    open?: boolean;
    enableForeignKeyConstraints?: boolean;
    enableDoubleQuotedStringLiterals?: boolean;
    readOnly?: boolean;
  }

  class DatabaseSync {
    constructor(path: string, options?: DatabaseSyncOptions);
    /** Runs one or more statements with no parameters and no result rows. */
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
    open(): void;
    close(): void;
  }

  export { DatabaseSync, StatementSync };
  export type { DatabaseSyncOptions, StatementResultingChanges };
}
