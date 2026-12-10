import mysql from 'mysql2/promise';
import { env } from './env.js';

export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
  // Database cloud umumnya mewajibkan TLS. DB_CA berisi sertifikat CA dari penyedia.
  ssl: process.env.DB_SSL === 'true' ? { ca: process.env.DB_CA || undefined } : undefined,
});

// NOW() dan CURDATE() harus mengikuti WIB.
pool.on('connection', (connection) => {
  void connection.query("SET time_zone = '+07:00'");
});

/** Dipanggil sekali saat server start agar galat koneksi terlihat lebih awal, bukan saat permintaan pertama masuk. */
export async function assertDatabaseConnection(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}
