const express = require('express');
const cors = require('cors');
require('dotenv').config();

const apiRoutes = require('./routes/api');
const { pool, testConnection } = require('./config/db');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.disable('x-powered-by');

// CORS configuration
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    methods: ['GET', 'OPTIONS'],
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
  res.json({
    name: 'OceanWatch API',
    project: 'DBSN-F2026 - Global Ocean Plastic Pollution Monitoring',
    database: process.env.DB_NAME || 'ocean_plastic_db',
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

// Centralized error handler with helpful MySQL diagnostics
app.use((err, req, res, next) => {
  console.error('[OceanWatch API Error]', err.code || err.name, err.message);

  let statusCode = err.status || 500;
  let userMessage = 'An unexpected database or server error occurred.';

  if (err.code === 'ECONNREFUSED' || err.code === 'PROTOCOL_CONNECTION_LOST') {
    statusCode = 503;
    userMessage =
      'Cannot connect to MySQL server. Ensure MySQL 8.0 is running and DB_HOST/DB_PORT in backend/.env are correct.';
  } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
    statusCode = 500;
    userMessage =
      'MySQL authentication failed. Verify DB_USER and DB_PASSWORD in backend/.env.';
  } else if (err.code === 'ER_BAD_DB_ERROR') {
    statusCode = 500;
    userMessage =
      'Database "ocean_plastic_db" does not exist. Import schema.sql and data.sql into MySQL 8.0 first.';
  } else if (err.code === 'ER_NO_SUCH_TABLE') {
    statusCode = 500;
    userMessage =
      'Required table missing in ocean_plastic_db. Re-run schema.sql and data.sql.';
  }

  res.status(statusCode).json({
    success: false,
    error: userMessage,
    code: err.code || 'INTERNAL_ERROR',
  });
});

const server = app.listen(PORT, async () => {
  console.log(`\nOceanWatch API running at http://localhost:${PORT}`);
  try {
    await testConnection();
    console.log(
      `Connected to MySQL database "${process.env.DB_NAME || 'ocean_plastic_db'}" on ${
        process.env.DB_HOST || '127.0.0.1'
      }:${process.env.DB_PORT || 3306}`
    );
  } catch (err) {
    console.warn(
      `Warning: Initial MySQL connection check failed (${err.code || err.message}). Configure backend/.env and ensure MySQL 8.0 is running.`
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
