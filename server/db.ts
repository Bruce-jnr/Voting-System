import mysql, { PoolConnection, RowDataPacket } from 'mysql2/promise'
import { config } from './config.js'

export const db = mysql.createPool({
  host: config.DB_HOST,
  port: config.DB_PORT,
  user: config.DB_USER,
  password: config.DB_PASSWORD,
  database: config.DB_NAME,
  waitForConnections: true,
  connectionLimit: 20,
  queueLimit: 100,
  timezone: 'Z',
  decimalNumbers: true,
  namedPlaceholders: true
})

export async function transaction<T>(fn: (connection: PoolConnection) => Promise<T>): Promise<T> {
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const result = await fn(connection)
    await connection.commit()
    return result
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function rows<T extends RowDataPacket[]>(sql: string, params: unknown[] = []) {
  const [result] = await db.query<T>(sql, params)
  return result
}
