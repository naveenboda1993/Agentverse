import fs from "fs";
import path from "path";
import crypto from "crypto";
import mysql from "mysql2/promise";

const SQL_DIR = path.join(process.cwd(), "database");
const MIGRATIONS_TABLE = "schema_migrations";

export type SetupFileState = { name: string; applied: boolean };

export type SetupStatus = {
  connected: boolean;
  error?: string;
  host?: string;
  port?: number;
  database?: string;
  version?: string;
  systemSeeded: boolean;
  files: SetupFileState[];
};

function dbConfig() {
  return {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "agentverse",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "agentverse",
    charset: "utf8mb4",
    connectTimeout: 15000,
    multipleStatements: true,
  };
}

function stripUnsupportedLines(sql: string): string {
  return sql
    .split("\n")
    .filter((line) => !/^\s*(CREATE|DROP)\s+DATABASE\b/i.test(line))
    .filter((line) => !/^\s*USE\s+[A-Za-z0-9_$]+\s*;?\s*$/i.test(line))
    .join("\n");
}

function sqlFilesIn(dir: string): string[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith(".sql"))
    .sort();
}

function checksum(sql: string): string {
  return crypto.createHash("sha256").update(sql).digest("hex");
}

async function ensureMigrationsTable(conn: mysql.Connection): Promise<void> {
  await conn.query(`CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (
    id INT AUTO_INCREMENT PRIMARY KEY,
    file_name VARCHAR(255) NOT NULL UNIQUE,
    checksum CHAR(64) DEFAULT NULL,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
}

async function appliedFiles(conn: mysql.Connection): Promise<Set<string>> {
  const [rows] = await conn.query<mysql.RowDataPacket[]>(
    `SELECT file_name FROM ${MIGRATIONS_TABLE}`
  );
  return new Set(rows.map((r) => String(r.file_name)));
}

async function recordApplied(conn: mysql.Connection, fileName: string, sum: string): Promise<void> {
  await conn.query(
    `INSERT IGNORE INTO ${MIGRATIONS_TABLE} (file_name, checksum) VALUES (?, ?)`,
    [fileName, sum]
  );
}

async function schemaAlreadyApplied(conn: mysql.Connection): Promise<boolean> {
  try {
    const [rows] = await conn.query<mysql.RowDataPacket[]>("SHOW TABLES LIKE 'roles'");
    return rows.length > 0;
  } catch {
    return false;
  }
}

async function seedAlreadyApplied(conn: mysql.Connection): Promise<boolean> {
  try {
    const [rows] = await conn.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS c FROM users WHERE email = 'admin@agentverseai.in'`
    );
    return rows.length > 0 && Number(rows[0].c) > 0;
  } catch {
    return false;
  }
}

function isAlreadyAppliedError(err: unknown): boolean {
  const e = err as { errno?: number };
  return [1050, 1060, 1061, 1062, 1091].includes(e.errno ?? -1);
}

export async function isSystemSeeded(): Promise<boolean> {
  let conn: mysql.Connection | null = null;
  try {
    conn = await mysql.createConnection(dbConfig());
    const [rows] = await conn.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS c FROM users`
    );
    return rows.length > 0 && Number(rows[0].c) > 0;
  } catch {
    return false;
  } finally {
    await conn?.end().catch(() => {});
  }
}

export async function getSetupStatus(): Promise<SetupStatus> {
  const files = sqlFilesIn(SQL_DIR);
  try {
    const conn = await mysql.createConnection(dbConfig());
    try {
      const [v] = await conn.query<mysql.RowDataPacket[]>("SELECT VERSION() AS version");
      const applied = await appliedFiles(conn).catch(() => new Set<string>());
      let systemSeeded = false;
      try {
        const [rows] = await conn.query<mysql.RowDataPacket[]>(
          `SELECT COUNT(*) AS c FROM users`
        );
        systemSeeded = rows.length > 0 && Number(rows[0].c) > 0;
      } catch {
        systemSeeded = false;
      }
      return {
        connected: true,
        host: dbConfig().host,
        port: dbConfig().port,
        database: dbConfig().database,
        version: String(v[0]?.version ?? ""),
        systemSeeded,
        files: files.map((name) => ({ name, applied: applied.has(name) })),
      };
    } finally {
      await conn.end();
    }
  } catch (err) {
    return {
      connected: false,
      error: err instanceof Error ? err.message : String(err),
      systemSeeded: false,
      files: files.map((name) => ({ name, applied: false })),
    };
  }
}

async function runFile(
  conn: mysql.Connection,
  fileName: string,
  { force = false } = {}
): Promise<string> {
  const filePath = path.join(SQL_DIR, fileName);
  if (!fs.existsSync(filePath)) throw new Error(`File not found: ${fileName}`);
  const sql = stripUnsupportedLines(fs.readFileSync(filePath, "utf8"));
  const sum = checksum(sql);

  if (!force && (await appliedFiles(conn)).has(fileName)) {
    return `${fileName} — already applied, skipping`;
  }

  if (!force) {
    if (fileName === "schema.sql" && (await schemaAlreadyApplied(conn))) {
      await recordApplied(conn, fileName, sum);
      return `${fileName} — tables already present, recorded as applied`;
    }
    if (fileName === "seed.sql" && (await seedAlreadyApplied(conn))) {
      await recordApplied(conn, fileName, sum);
      return `${fileName} — seed data already present, recorded as applied`;
    }
  }

  try {
    await conn.query(sql);
    await recordApplied(conn, fileName, sum);
    return `${fileName} — applied`;
  } catch (err) {
    if (isAlreadyAppliedError(err)) {
      await recordApplied(conn, fileName, sum);
      return `${fileName} — ${(err as Error).message} (recorded as applied)`;
    }
    throw err;
  }
}

export async function runMigrate(): Promise<string[]> {
  const conn = await mysql.createConnection(dbConfig());
  try {
    await ensureMigrationsTable(conn);
    const messages: string[] = [];
    for (const file of sqlFilesIn(SQL_DIR)) {
      messages.push(await runFile(conn, file));
    }
    return messages;
  } finally {
    await conn.end();
  }
}

export async function runSchema(): Promise<string> {
  const conn = await mysql.createConnection(dbConfig());
  try {
    await ensureMigrationsTable(conn);
    return await runFile(conn, "schema.sql", { force: true });
  } finally {
    await conn.end();
  }
}

export async function runSeed(): Promise<string> {
  const conn = await mysql.createConnection(dbConfig());
  try {
    await ensureMigrationsTable(conn);
    return await runFile(conn, "seed.sql", { force: true });
  } finally {
    await conn.end();
  }
}

export async function runFileByName(fileName: string): Promise<string> {
  const conn = await mysql.createConnection(dbConfig());
  try {
    await ensureMigrationsTable(conn);
    return await runFile(conn, fileName);
  } finally {
    await conn.end();
  }
}

export type QueryResult =
  | { type: "rows"; rows: unknown[]; fields: string[] }
  | { type: "result"; affectedRows: number; insertId: number };

export async function runQuery(sql: string): Promise<QueryResult> {
  const conn = await mysql.createConnection(dbConfig());
  try {
    const [rows, fields] = (await conn.query(sql)) as [
      mysql.RowDataPacket[] | mysql.ResultSetHeader,
      mysql.FieldPacket[]
    ];
    if (Array.isArray(rows)) {
      return {
        type: "rows",
        rows: rows as unknown[],
        fields: fields.map((f) => f.name),
      };
    }
    return { type: "result", affectedRows: rows.affectedRows, insertId: rows.insertId };
  } finally {
    await conn.end();
  }
}
