const { pool } = require('../config/db');

/**
 * GET /api/production
 * Returns global plastic production records from Plastic_production.
 * Optional query params: startYear, endYear.
 */
async function getProduction(req, res, next) {
  try {
    const conditions = [];
    const params = [];

    if (req.query.startYear) {
      const startYear = Number.parseInt(req.query.startYear, 10);
      if (!Number.isNaN(startYear)) {
        conditions.push('p.year >= ?');
        params.push(startYear);
      }
    }

    if (req.query.endYear) {
      const endYear = Number.parseInt(req.query.endYear, 10);
      if (!Number.isNaN(endYear)) {
        conditions.push('p.year <= ?');
        params.push(endYear);
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `
      SELECT
        p.year,
        p.global_mt,
        p.ocean_id,
        o.ocean_name
      FROM Plastic_production p
      LEFT JOIN Ocean o ON p.ocean_id = o.ocean_id
      ${whereClause}
      ORDER BY p.year ASC
      `,
      params
    );

    const data = rows.map((row) => ({
      year: Number(row.year),
      global_mt: Number(row.global_mt),
      ocean_id: row.ocean_id === null ? null : Number(row.ocean_id),
      ocean_name: row.ocean_name || null,
    }));

    res.json({
      success: true,
      count: data.length,
      data,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/production/yearly
 * Implements Database System Function F2:
 * World production per year (2010-2020) with yearly change in Mt,
 * percentage change, and cumulative production using MySQL 8 window functions.
 */
async function getProductionYearly(req, res, next) {
  try {
    const [rows] = await pool.query(`
      SELECT
        year,
        global_mt AS world_production_mt,
        global_mt - LAG(global_mt) OVER (ORDER BY year) AS yearly_change_mt,
        ROUND(((global_mt - LAG(global_mt) OVER (ORDER BY year)) / LAG(global_mt) OVER (ORDER BY year)) * 100, 2) AS yearly_change_pct,
        SUM(global_mt) OVER (ORDER BY year) AS cumulative_mt
      FROM Plastic_production
      ORDER BY year ASC
    `);

    const formatted = rows.map((row) => ({
      year: Number(row.year),
      world_production_mt: Number(row.world_production_mt),
      yearly_change_mt: row.yearly_change_mt === null ? null : Number(row.yearly_change_mt),
      yearly_change_pct: row.yearly_change_pct === null ? null : Number(row.yearly_change_pct),
      cumulative_mt: Number(row.cumulative_mt),
    }));

    const first = formatted[0] || null;
    const last = formatted[formatted.length - 1] || null;
    const peak = formatted.reduce(
      (max, item) => (!max || item.world_production_mt > max.world_production_mt ? item : max),
      null
    );
    const largestJump = formatted.reduce(
      (max, item) =>
        item.yearly_change_mt !== null &&
        (!max || item.yearly_change_mt > max.yearly_change_mt)
          ? item
          : max,
      null
    );

    const avgProduction =
      formatted.length > 0
        ? Number(
            (
              formatted.reduce((sum, item) => sum + item.world_production_mt, 0) /
              formatted.length
            ).toFixed(2)
          )
        : null;

    const totalGrowthMt =
      first && last
        ? Number((last.world_production_mt - first.world_production_mt).toFixed(2))
        : null;

    const totalGrowthPct =
      first && last && first.world_production_mt > 0
        ? Number(
            (
              ((last.world_production_mt - first.world_production_mt) /
                first.world_production_mt) *
              100
            ).toFixed(2)
          )
        : null;

    res.json({
      success: true,
      functionCode: 'F2',
      count: formatted.length,
      summary: {
        start_year: first ? first.year : null,
        end_year: last ? last.year : null,
        start_production_mt: first ? first.world_production_mt : null,
        end_production_mt: last ? last.world_production_mt : null,
        peak_year: peak ? peak.year : null,
        peak_production_mt: peak ? peak.world_production_mt : null,
        largest_increase_year: largestJump ? largestJump.year : null,
        largest_increase_mt: largestJump ? largestJump.yearly_change_mt : null,
        total_growth_mt: totalGrowthMt,
        total_growth_pct: totalGrowthPct,
        cumulative_mt: last ? last.cumulative_mt : null,
        average_annual_mt: avgProduction,
      },
      data: formatted,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProduction,
  getProductionYearly,
};
