import mysql from "mysql2/promise";
import type { ExecuteValues } from "mysql2";
import { noteWrite } from "./content-cache";

let pool: mysql.Pool | null = null;

export type SqlParams = ExecuteValues[];

export function getPool(): mysql.Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST || "127.0.0.1",
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || "agentverse",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "agentverse",
      connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
      charset: "utf8mb4",
      timezone: "Z",
      dateStrings: false,
    });
  }
  return pool;
}

export async function query<T = Record<string, unknown>>(
  sql: string,
  params: SqlParams = []
): Promise<T[]> {
  const [rows] = await getPool().execute(sql, params);
  return rows as T[];
}

export async function queryOne<T = Record<string, unknown>>(
  sql: string,
  params: SqlParams = []
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows.length ? rows[0] : null;
}

export async function insert(sql: string, params: SqlParams = []): Promise<number> {
  const [result] = await getPool().execute(sql, params);
  noteWrite(sql);
  return (result as mysql.ResultSetHeader).insertId;
}

export async function execute(sql: string, params: SqlParams = []): Promise<mysql.ResultSetHeader> {
  const [result] = await getPool().execute(sql, params);
  noteWrite(sql);
  return result as mysql.ResultSetHeader;
}

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function readingTime(text: string): number {
  const stripped = text.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/gi, " ");
  const words = stripped.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
