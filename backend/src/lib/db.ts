import mysql, { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise';

const DB_CONFIG = {
  host: process.env.DB_HOST || '153.92.15.62',
  user: process.env.DB_USER || 'u253037503_sso_user',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'edlive_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
};

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    pool = mysql.createPool(DB_CONFIG);
    console.log('[DB] MySQL pool created');
  }
  return pool;
}

export async function query<T extends RowDataPacket[]>(
  sql: string, 
  params?: unknown[]
): Promise<T> {
  const pool = getPool();
  const [rows] = await pool.query<T>(sql, params);
  return rows;
}

export async function execute(
  sql: string, 
  params?: unknown[]
): Promise<ResultSetHeader> {
  const pool = getPool();
  const [result] = await pool.execute<ResultSetHeader>(sql, params);
  return result;
}

export async function getConnection(): Promise<PoolConnection> {
  const pool = getPool();
  return pool.getConnection();
}

export async function transaction<T>(
  callback: (connection: PoolConnection) => Promise<T>
): Promise<T> {
  const connection = await getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
    console.log('[DB] MySQL pool closed');
  }
}

export { DB_CONFIG };