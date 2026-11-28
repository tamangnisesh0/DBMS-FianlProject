const { pool } = require('../config/db');

/**
 * GET /api/dashboard
 * Aggregates live statistics, production trend (F2), regional data (F3),
 * estimate breakdowns, and deep-sea findings (F4) directly from ocean_plastic_db.
 */
async function getDashboard(req, res, next) {
  try {
    const [
      [countsRows],
      [productionYearly],
      [regionalRows],
      [estimatesBySource],
      [estimatesByConfidence],
      [estimatesByUnit],
      [creaturesRows],
      [keyEstimates],
      [oceansRows],
      [referencesRows],
    ] = await Promise.all([
      pool.query(`
        SELECT
          (SELECT COUNT(*) FROM Plastic_production) AS production_years,
          (SELECT COUNT(*) FROM Estimate) AS total_estimates,
          (SELECT COUNT(*) FROM Deep_sea_finding) AS total_creatures,
          (SELECT COUNT(*) FROM \`Reference\`) AS total_references,
          (SELECT COUNT(*) FROM Ocean) AS total_oceans,
          (SELECT COUNT(*) FROM Ocean_location_region) AS total_regions,
          (SELECT COUNT(*) FROM Regional_production) AS total_regional_records
      `),
      pool.query(`
        SELECT
          year,
          global_mt AS world_production_mt,
          global_mt - LAG(global_mt) OVER (ORDER BY year) AS yearly_change_mt,
          ROUND(((global_mt - LAG(global_mt) OVER (ORDER BY year)) / LAG(global_mt) OVER (ORDER BY year)) * 100, 2) AS yearly_change_pct,
          SUM(global_mt) OVER (ORDER BY year) AS cumulative_mt
        FROM Plastic_production
        ORDER BY year ASC
      `),
      pool.query(`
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
        ORDER BY rp.year ASC, r.region_id ASC
      `),
      pool.query(`
        SELECT
          source_type,
          COUNT(*) AS record_count
        FROM Estimate
        GROUP BY source_type
        ORDER BY record_count DESC, source_type ASC
      `),
      pool.query(`
        SELECT
          confidence,
          COUNT(*) AS record_count
        FROM Estimate
        GROUP BY confidence
        ORDER BY record_count DESC, confidence ASC
      `),
      pool.query(`
        SELECT
          unit,
          COUNT(*) AS record_count
        FROM Estimate
        GROUP BY unit
        ORDER BY record_count DESC, unit ASC
      `),
      pool.query(`
        SELECT
          d.finding_id,
          d.creature,
          d.effect,
          d.year,
          d.confidence,
          r.citation,
          r.doi
        FROM Deep_sea_finding d
        JOIN \`Reference\` r ON d.reference_id = r.reference_id
        ORDER BY d.finding_id ASC
      `),
      pool.query(`
        SELECT
          e.estimate_id,
          e.period,
          e.measure,
          e.value,
          e.unit,
          e.source_type,
          e.confidence,
          o.ocean_name,
          r.citation,
          r.doi
        FROM Estimate e
        JOIN \`Reference\` r ON e.reference_id = r.reference_id
        LEFT JOIN Ocean o ON e.ocean_id = o.ocean_id
        WHERE e.estimate_id IN (1, 3, 4, 5, 11, 16, 45)
        ORDER BY FIELD(e.estimate_id, 1, 5, 45, 3, 11, 4, 16)
      `),
      pool.query(`
        SELECT
          o.ocean_id,
          o.ocean_name,
          COUNT(e.estimate_id) AS linked_estimates
        FROM Ocean o
        LEFT JOIN Estimate e ON o.ocean_id = e.ocean_id
        GROUP BY o.ocean_id, o.ocean_name
        ORDER BY o.ocean_id ASC
      `),
      pool.query(`
        SELECT
          r.reference_id,
          r.citation,
          r.doi,
          COUNT(DISTINCT e.estimate_id) AS estimate_records,
          COUNT(DISTINCT d.finding_id) AS creature_records,
          COUNT(DISTINCT e.estimate_id) + COUNT(DISTINCT d.finding_id) AS total_records
        FROM \`Reference\` r
        LEFT JOIN Estimate e ON r.reference_id = e.reference_id
        LEFT JOIN Deep_sea_finding d ON r.reference_id = d.reference_id
        GROUP BY r.reference_id, r.citation, r.doi
        ORDER BY total_records DESC, r.reference_id ASC
      `),
    ]);

    const counts = countsRows[0] || {};
    const formattedProduction = productionYearly.map((row) => ({
      year: Number(row.year),
      world_production_mt: Number(row.world_production_mt),
      yearly_change_mt: row.yearly_change_mt === null ? null : Number(row.yearly_change_mt),
      yearly_change_pct: row.yearly_change_pct === null ? null : Number(row.yearly_change_pct),
      cumulative_mt: Number(row.cumulative_mt),
    }));

    const firstYear = formattedProduction[0] || null;
    const latestYear = formattedProduction[formattedProduction.length - 1] || null;
    const peakYear = formattedProduction.reduce(
      (max, item) => (!max || item.world_production_mt > max.world_production_mt ? item : max),
      null
    );

    const overallGrowthPct =
      firstYear && latestYear && firstYear.world_production_mt > 0
        ? Number(
            (
              ((latestYear.world_production_mt - firstYear.world_production_mt) /
                firstYear.world_production_mt) *
              100
            ).toFixed(2)
          )
        : null;

    const highConfidenceCreatures = creaturesRows.filter(
      (c) => String(c.confidence).toLowerCase() === 'high'
    ).length;

    const highConfidenceEstimates = estimatesByConfidence
      .filter((c) => String(c.confidence).toLowerCase() === 'high')
      .reduce((sum, item) => sum + Number(item.record_count), 0);

    res.json({
      success: true,
      data: {
        counts: {
          production_years: Number(counts.production_years || 0),
          total_estimates: Number(counts.total_estimates || 0),
          total_creatures: Number(counts.total_creatures || 0),
          total_references: Number(counts.total_references || 0),
          total_oceans: Number(counts.total_oceans || 0),
          total_regions: Number(counts.total_regions || 0),
          total_regional_records: Number(counts.total_regional_records || 0),
          high_confidence_estimates: highConfidenceEstimates,
          high_confidence_creatures: highConfidenceCreatures,
        },
        productionSummary: {
          start_year: firstYear ? firstYear.year : null,
          end_year: latestYear ? latestYear.year : null,
          start_production_mt: firstYear ? firstYear.world_production_mt : null,
          latest_production_mt: latestYear ? latestYear.world_production_mt : null,
          peak_year: peakYear ? peakYear.year : null,
          peak_production_mt: peakYear ? peakYear.world_production_mt : null,
          cumulative_mt: latestYear ? latestYear.cumulative_mt : null,
          overall_growth_pct: overallGrowthPct,
        },
        productionYearly: formattedProduction,
        regionalComparison: regionalRows.map((row) => ({
          region_id: Number(row.region_id),
          region: row.region,
          year: Number(row.year),
          regional_production_mt: Number(row.regional_production_mt),
          world_production_mt: Number(row.world_production_mt),
          share_of_world_pct: Number(row.share_of_world_pct),
          note: row.note,
        })),
        estimatesBySource: estimatesBySource.map((row) => ({
          source_type: row.source_type,
          record_count: Number(row.record_count),
        })),
        estimatesByConfidence: estimatesByConfidence.map((row) => ({
          confidence: row.confidence,
          record_count: Number(row.record_count),
        })),
        estimatesByUnit: estimatesByUnit.map((row) => ({
          unit: row.unit,
          record_count: Number(row.record_count),
        })),
        creatures: creaturesRows,
        keyEstimates,
        oceans: oceansRows.map((row) => ({
          ocean_id: Number(row.ocean_id),
          ocean_name: row.ocean_name,
          linked_estimates: Number(row.linked_estimates),
        })),
        references: referencesRows.map((row) => ({
          reference_id: Number(row.reference_id),
          citation: row.citation,
          doi: row.doi,
          estimate_records: Number(row.estimate_records),
          creature_records: Number(row.creature_records),
          total_records: Number(row.total_records),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
};
