/**
 * The part of Cloudflare D1 the accounts use. Declared here, like `AnalyticsDataset` in
 * ../index.ts, so the Worker needs no global Workers types; the binding satisfies it, and so does
 * the node:sqlite stand-in the specs use (testing/sqlite-d1.ts).
 */
export type D1Value = string | number | null;

export interface D1Result<T> {
  readonly results: T[];
  readonly success: boolean;
  readonly meta: { readonly changes: number; readonly last_row_id: number };
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result<unknown>>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  /** Runs the statements in order, in one transaction. */
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec(query: string): Promise<unknown>;
}

/** Binds and runs a query, returning its rows. */
export async function rows<T>(db: D1Database, sql: string, ...values: D1Value[]): Promise<T[]> {
  return (
    await db
      .prepare(sql)
      .bind(...values)
      .all<T>()
  ).results;
}

/** Binds and runs a query, returning its first row or null. */
export function row<T>(db: D1Database, sql: string, ...values: D1Value[]): Promise<T | null> {
  return db
    .prepare(sql)
    .bind(...values)
    .first<T>();
}

/** Binds and runs a statement, returning how many rows it changed. */
export async function run(db: D1Database, sql: string, ...values: D1Value[]): Promise<number> {
  return (
    await db
      .prepare(sql)
      .bind(...values)
      .run()
  ).meta.changes;
}

/** A bound statement for `db.batch`. */
export function statement(db: D1Database, sql: string, ...values: D1Value[]): D1PreparedStatement {
  return db.prepare(sql).bind(...values);
}
