const express = require('express');
const cors = require('cors');
require('dotenv').config();

const apiRoutes = require('./routes/api');
const { pool, testConnection, getDbInfo } = require('./config/db');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || '0.0.0.0';

app.disable('x-powered-by');
app.set('trust proxy', 1);

// CORS configuration: allow GitHub Pages production frontend, local Vite dev servers, and CORS_ORIGIN env overrides
const DEFAULT_ALLOWED_ORIGINS = [
  'https://tamangnisesh0.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'http://localhost:3000',
];

const normalizeOrigin = (value) => String(value || '').trim().replace(/\/+$/, '');

const configuredOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const allowAllOrigins = configuredOrigins.includes('*');
const allowedOrigins = new Set([
  ...DEFAULT_ALLOWED_ORIGINS.map(normalizeOrigin),
  ...configuredOrigins.filter((origin) => origin !== '*'),
]);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser clients (health checks, curl, server-to-server) with no Origin header
      if (!origin || allowAllOrigins) {
        return callback(null, true);
      }
      const normalized = normalizeOrigin(origin);
      if (allowedOrigins.has(normalized)) {
        return callback(null, true);
      }
      const corsErr = new Error('Origin not allowed by OceanWatch CORS policy.');
      corsErr.status = 403;
      corsErr.code = 'CORS_ORIGIN_DENIED';
      return callback(corsErr);
    },
    methods: ['GET', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept'],
  })
);

app.use(express.json());

// Safe short-lived HTTP caching for read-only scientific endpoints
app.use('/api', (req, res, next) => {
  if (req.path === '/health') {
    res.set('Cache-Control', 'no-store');
  } else if (req.method === 'GET') {
    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
  }
  next();
});

// Root info endpoint
app.get('/', (req, res) => {
  const dbInfo = getDbInfo();
  res.json({
    name: 'OceanWatch API',
    project: 'DBSN-F2026 - Global Ocean Plastic Pollution Monitoring',
    database: dbInfo.database,
    endpoints: [
      'GET /api/health',
      'GET /api/dashboard',
      'GET /api/production',
      'GET /api/production/yearly',
      'GET /api/regions',
      'GET /api/estimates',
      'GET /api/estimates/search',
      'GET /api/creatures',
      'GET /api/references',
    ],
  });
});

// Mount API routes
app.use('/api', apiRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.originalUrl,
  });
});

// Centralized error handler with helpful, non-sensitive MySQL diagnostics
app.use((err, req, res, next) => {
  console.error('[OceanWatch API Error]', err.code || err.name, err.message);

  let statusCode = err.status || 500;
  let userMessage = 'An unexpected database or server error occurred.';

  if (err.code === 'CORS_ORIGIN_DENIED') {
    statusCode = 403;
    userMessage = 'Request origin is not permitted by the OceanWatch API CORS policy.';
  } else if (
    err.code === 'ECONNREFUSED' ||
    err.code === 'ETIMEDOUT' ||
    err.code === 'ENOTFOUND' ||
    err.code === 'ECONNRESET' ||
    err.code === 'PROTOCOL_CONNECTION_LOST' ||
    err.code === 'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR'
  ) {
    statusCode = 503;
    userMessage =
      'Cannot connect to the MySQL 8.0 server. Ensure the database service is online and DB_HOST/DB_PORT are configured correctly.';
  } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
    statusCode = 500;
    userMessage =
      'MySQL authentication failed. Verify the configured database credentials in your server environment variables.';
  } else if (err.code === 'ER_BAD_DB_ERROR') {
    statusCode = 500;
    userMessage =
      'Configured MySQL database does not exist. Verify DB_NAME and import the OceanWatch SQL backup first.';
  } else if (err.code === 'ER_NO_SUCH_TABLE') {
    statusCode = 500;
    userMessage =
      'Required table missing in the MySQL database. Import database/ocean_plastic_db_railway.sql into your MySQL 8.0 database.';
  }

  res.status(statusCode).json({
    success: false,
    error: userMessage,
    code: err.code || 'INTERNAL_ERROR',
  });
});

const server = app.listen(PORT, HOST, async () => {
  const dbInfo = getDbInfo();
  console.log(`\nOceanWatch API running at http://${HOST}:${PORT}`);
  try {
    const check = await testConnection();
    console.log(
      `Connected to MySQL database "${check.database}" on ${dbInfo.host}:${dbInfo.port}`
    );
  } catch (err) {
    console.warn(
      `Warning: Initial MySQL connection check failed (${err.code || 'CONNECTION_ERROR'}). Verify MySQL environment variables and server status.`
    );
  }
});

// Graceful shutdown so MySQL pool closes cleanly
function shutdown() {
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
