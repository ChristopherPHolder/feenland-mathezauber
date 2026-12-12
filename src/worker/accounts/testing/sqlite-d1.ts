import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { D1Database, D1PreparedStatement, D1Result } from '../db';

/**
 * A D1 stand-in over Node's built-in SQLite, for the specs: real SQL, real constraints and real
 * foreign keys, like D1. It refuses the values D1 refuses (undefined, objects, dates), so a spec
 * catches a bind that would fail in production.
 */
export function sqliteD1(): D1Database & { readonly sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON');

  const execute = (sql: string, values: readonly unknown[]): D1Result<unknown> => {
    const prepared = sqlite.prepare(sql);
    const params = values.map(toSqlite);
    const results =
      prepared.columns().length > 0
        ? (prepared.all(...params) as unknown[])
        : (prepared.run(...params), []);
    const meta = sqlite.prepare('SELECT changes() AS changes, last_insert_rowid() AS id').get() as {
      changes: number;
      id: number;
    };
    return { results, success: true, meta: { changes: meta.changes, last_row_id: meta.id } };
  };

  const prepare = (
    sql: string,
    values: readonly unknown[] = [],
  ): D1PreparedStatement & {
    readonly sql: string;
    readonly values: readonly unknown[];
  } => ({
    sql,
    values,
    bind: (...next: unknown[]) => prepare(sql, next),
    first: <T>() => Promise.resolve((execute(sql, values).results[0] as T | undefined) ?? null),
    all: <T>() => Promise.resolve(execute(sql, values) as D1Result<T>),
    run: () => Promise.resolve(execute(sql, values)),
  });

  return {
    sqlite,
    prepare: (sql) => prepare(sql),
    batch: <T>(statements: D1PreparedStatement[]) => {
      sqlite.exec('BEGIN');
      try {
        const results = statements.map((s) => {
          const { sql, values } = s as ReturnType<typeof prepare>;
          return execute(sql, values) as D1Result<T>;
        });
        sqlite.exec('COMMIT');
        return Promise.resolve(results);
      } catch (error) {
        sqlite.exec('ROLLBACK');
        return Promise.reject(error instanceof Error ? error : new Error(String(error)));
      }
    },
    exec: (sql) => Promise.resolve(sqlite.exec(sql)),
  };
}

/** A fresh in-memory database with every migration in /migrations applied, in order. */
export function migratedD1() {
  const db = sqliteD1();
  const dir = join(process.cwd(), 'migrations');
  for (const file of readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    db.sqlite.exec(readFileSync(join(dir, file), 'utf8'));
  }
  return db;
}

function toSqlite(value: unknown): SQLInputValue {
  if (value === null || typeof value === 'string' || typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'bigint') return value;
  if (value instanceof Uint8Array) return value;
  const kind = value instanceof Date ? 'Date' : typeof value;
  throw new TypeError(`D1_TYPE_ERROR: type '${kind}' not supported`);
}
