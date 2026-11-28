const { pool } = require('../config/db');

/**
 * GET /api/regions
 * Implements Database System Function F3:
 * Regional production comparison (Europe, China, North America)
 * joined with Ocean_location_region and Plastic_production for world share %.
 * Supports optional ?year= and ?region= parameterized filters.
 */
async function getRegions(req, res, next) {
  try {
    const conditions = [];
    const params = [];

    if (req.query.year && req.query.year !== 'all') {
      const year = Number.parseInt(req.query.year, 10);
      if (!Number.isNaN(year)) {
        conditions.push('rp.year = ?');
        params.push(year);
      }
    }

    if (req.query.region && req.query.region !== 'all') {
      conditions.push('r.location_name = ?');
      params.push(req.query.region.trim());
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[rows], [availableYearsRows], [regionsListRows]] = await Promise.all([
      pool.query(
        `
        SELECT
          r.region_id,
          r.location_name AS region,
          rp.year,
          rp.production_mt AS regional_production_mt,
          p.global_mt AS world_production_mt,
          ROUND((rp.production_mt / p.global_mt) * 100, 2) AS share_of_world_pct,
          rp.note
        FROM Regional_production rp
        JOIN Ocean_location_region r ON rp.region_id = r.region_id
        JOIN Plastic_production p ON rp.year = p.year
        ${whereClause}
        ORDER BY rp.year ASC, r.region_id ASC
        `,
        params
      ),
      pool.query(`
        SELECT DISTINCT rp.year, p.global_mt AS world_production_mt
        FROM Regional_production rp
        JOIN Plastic_production p ON rp.year = p.year
        ORDER BY rp.year ASC
      `),
      pool.query(`
        SELECT region_id, location_name
        FROM Ocean_location_region
        ORDER BY region_id ASC
      `),
    ]);

    const data = rows.map((row) => ({
      region_id: Number(row.region_id),
      region: row.region,
      year: Number(row.year),
      regional_production_mt: Number(row.regional_production_mt),
      world_production_mt: Number(row.world_production_mt),
      share_of_world_pct: Number(row.share_of_world_pct),
      note: row.note || '',
    }));

    res.json({
      success: true,
      functionCode: 'F3',
      count: data.length,
      filters: {
        years: availableYearsRows.map((row) => ({
          year: Number(row.year),
          world_production_mt: Number(row.world_production_mt),
        })),
        regions: regionsListRows.map((row) => ({
          region_id: Number(row.region_id),
          location_name: row.location_name,
        })),
      },
      data,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getRegions,
};
