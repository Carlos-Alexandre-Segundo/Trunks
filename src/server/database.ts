import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
type Row = Record<string, string | number | null>;
let connection: DatabaseSync | undefined;
export function database() {
  if (!connection) {
    const filename = process.env.DATABASE_PATH || './data/trunks.sqlite';
    if (filename !== ':memory:')
      mkdirSync(dirname(resolve(/* turbopackIgnore: true */ filename)), { recursive: true });
    connection = new DatabaseSync(filename);
    connection.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');
    connection.exec('CREATE TABLE IF NOT EXISTS schema_version (version INTEGER PRIMARY KEY)');
    if (!connection.prepare('SELECT version FROM schema_version WHERE version=1').get()) {
      connection.exec('BEGIN');
      try {
        connection.exec(readFileSync(resolve('src/server/schema.sql'), 'utf8'));
        connection.exec('INSERT INTO schema_version(version) VALUES(1); COMMIT');
      } catch (error) {
        connection.exec('ROLLBACK');
        throw error;
      }
    }
  }
  return connection;
}
export const DB = {
  prepare(sql: string) {
    let args: SQLInputValue[] = [];
    return {
      bind(...values: SQLInputValue[]) {
        args = values;
        return this;
      },
      async all() {
        return {
          results: database()
            .prepare(sql)
            .all(...args),
        };
      },
      async first<T extends object = Row>() {
        return (
          (database()
            .prepare(sql)
            .get(...args) as T | undefined) || null
        );
      },
      async run() {
        return database()
          .prepare(sql)
          .run(...args);
      },
    };
  },
};
