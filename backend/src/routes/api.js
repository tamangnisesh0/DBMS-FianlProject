const express = require('express');
const { testConnection } = require('../config/db');
const { getDashboard } = require('../controllers/dashboardController');
const { getProduction, getProductionYearly } = require('../controllers/productionController');
const { getRegions } = require('../controllers/regionsController');
const { getEstimates, searchEstimates } = require('../controllers/estimatesController');
const { getCreatures } = require('../controllers/creaturesController');
const { getReferences } = require('../controllers/referencesController');

const router = express.Router();

// Database & API health check
router.get('/health', async (req, res, next) => {
  try {
    const startedAt = Date.now();
    const check = await testConnection();
    res.json({
      success: true,
      status: 'connected',
      database: check.database,
      latency_ms: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

// Dashboard aggregate statistics & charts
router.get('/dashboard', getDashboard);

// F2: Global Plastic Production (2010-2020)
router.get('/production', getProduction);
router.get('/production/yearly', getProductionYearly);

// F3: Regional Production Comparison (Europe, China, North America)
router.get('/regions', getRegions);

// F1: Ocean Pollution Estimates & Search
router.get('/estimates', getEstimates);
router.get('/estimates/search', searchEstimates);

// F4: Deep-Sea Creature Findings
router.get('/creatures', getCreatures);

// F5: Scientific References & Record Counts
router.get('/references', getReferences);

module.exports = router;
