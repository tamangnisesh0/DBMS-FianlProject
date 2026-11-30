const mysql = require('mysql2/promise');
require('dotenv').config();

function resolveDbConfig() {
  // Prefer explicit DB_* variables; fall back to Railway MySQL variables or MYSQL_URL if present.
  let urlConfig = {};
  const rawUrl = process.env.DATABASE_URL || process.env.MYSQL_URL || process.env.MYSQL_PUBLIC_URL;
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      urlConfig = {
        host: parsed.hostname || undefined,
        port: parsed.port ? Number(parsed.port) : undefined,
        user: parsed.username ? decodeURIComponent(parsed.username) : undefined,
        password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
        database: parsed.pathname ? parsed.pathname.replace(/^\/+/, '') : undefined,
      };
    } catch {
      // Ignore malformed URL and rely on discrete DB_* environment variables
    }
  }

  const host = process.env.DB_HOST || process.env.MYSQLHOST || urlConfig.host || '127.0.0.1';
  const port = Number(process.env.DB_PORT || process.env.MYSQLPORT || urlConfig.port || 3306);
  const user = process.env.DB_USER || process.env.MYSQLUSER || urlConfig.user || 'root';
  const password =
    process.env.DB_PASSWORD !== undefined
      ? process.env.DB_PASSWORD
      : process.env.MYSQLPASSWORD !== undefined
      ? process.env.MYSQLPASSWORD
      : urlConfig.password !== undefined
      ? urlConfig.password
      : '';
  const database =
    process.env.DB_NAME || process.env.MYSQLDATABASE || urlConfig.database || 'ocean_plastic_db';

  const poolConfig = {
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
    maxIdle: Number(process.env.DB_MAX_IDLE) || 10,
    idleTimeout: 60000,
    queueLimit: 0,
    connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT_MS) || 15000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    decimalNumbers: true,
    charset: 'utf8mb4',
  };

  if (String(process.env.DB_SSL || '').toLowerCase() === 'true') {
    poolConfig.ssl = {
      rejectUnauthorized: String(process.env.DB_SSL_REJECT_UNAUTHORIZED || 'true').toLowerCase() !== 'false',
    };
  }

  return poolConfig;
}

const dbConfig = resolveDbConfig();
const pool = mysql.createPool(dbConfig);

/**
 * Returns non-sensitive connection metadata for diagnostics and health checks.
 */
function getDbInfo() {
  return {
    host: dbConfig.host,
    port: dbConfig.port,
    database: dbConfig.database,
  };
}

/**
 * Verifies live MySQL connectivity on startup or health checks.
 */
async function testConnection() {
  const connection = await pool.getConnection();
  try {
    const [[row]] = await connection.query('SELECT 1 AS ok, DATABASE() AS active_database');
    return {
      ok: Boolean(row && row.ok === 1),
      database: (row && row.active_database) || dbConfig.database,
    };
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  testConnection,
  getDbInfo,
};
