import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

export const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD ?? 'rehan@2006',
  database: process.env.DB_NAME || 'Learning',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export async function checkDatabase() {
  let connection;
  try {
    connection = await pool.getConnection();
    const [rows] = await connection.query('SELECT DATABASE() AS databaseName, VERSION() AS version');
    const databaseName = rows[0]?.databaseName || process.env.DB_NAME || 'Learning';
    const version = rows[0]?.version || 'unknown';
    console.log(`MySQL database connected successfully! (Database: ${databaseName}, Version: ${version})`);
    return { databaseName, version };
  } catch (error) {
    console.error('MySQL connection failed:', error.message);
    throw error;
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

export default pool;
