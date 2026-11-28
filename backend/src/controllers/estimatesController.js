const { pool } = require('../config/db');

/**
 * Shared F1 query builder for GET /api/estimates and GET /api/estimates/search.
 * Implements Database System Function F1:
 * Browse/search plastic estimates (filter by period, measure, source_type, ocean, confidence)
 * with JOIN to Reference and LEFT JOIN to Ocean, plus pagination.
 */
async function queryEstimates(req, res, next) {
  try {
    const {
      q = '',
      measure = '',
      unit = '',
      period = '',
      source_type = '',
      ocean = '',
      confidence = '',
      exact = 'false',
    } = req.query;

    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 15));
    const offset = (page - 1) * limit;
    const useExact = exact === 'true';

    const conditions = [];
    const params = [];

    const trimmedQuery = q.trim();
    if (trimmedQuery) {
      const likeTerm = `%${trimmedQuery}%`;
      conditions.push(
        '(e.measure LIKE ? OR e.value LIKE ? OR e.unit LIKE ? OR e.period LIKE ? OR e.source_type LIKE ? OR r.citation LIKE ? OR o.ocean_name LIKE ?)'
      );
      params.push(likeTerm, likeTerm, likeTerm, likeTerm, likeTerm, likeTerm, likeTerm);
    }

    const trimmedMeasure = measure.trim();
    if (trimmedMeasure && trimmedMeasure !== 'all') {
      const likeMeasure = `%${trimmedMeasure}%`;
      conditions.push('e.measure LIKE ?');
      params.push(likeMeasure);
    }

    const trimmedUnit = unit.trim();
    if (trimmedUnit && trimmedUnit !== 'all') {
      conditions.push('e.unit = ?');
      params.push(trimmedUnit);
    }

    const trimmedPeriod = period.trim();
    if (trimmedPeriod && trimmedPeriod !== 'all') {
      if (useExact) {
        conditions.push('e.period = ?');
        params.push(trimmedPeriod);
      } else {
        conditions.push('e.period LIKE ?');
        params.push(`%${trimmedPeriod}%`);
      }
    }

    const trimmedSource = source_type.trim();
    if (trimmedSource && trimmedSource !== 'all') {
      if (useExact) {
        conditions.push('e.source_type = ?');
        params.push(trimmedSource);
      } else {
        conditions.push('e.source_type LIKE ?');
        params.push(`%${trimmedSource}%`);
      }
    }

    const trimmedOcean = ocean.trim();
    if (trimmedOcean && trimmedOcean !== 'all') {
      if (trimmedOcean.toLowerCase() === 'global') {
        conditions.push('e.ocean_id IS NULL');
      } else {
        conditions.push('o.ocean_name LIKE ?');
        params.push(`%${trimmedOcean}%`);
      }
    }

    const trimmedConfidence = confidence.trim();
    if (trimmedConfidence && trimmedConfidence !== 'all') {
      conditions.push('e.confidence = ?');
      params.push(trimmedConfidence);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const baseJoins = `
      FROM Estimate e
      JOIN \`Reference\` r ON e.reference_id = r.reference_id
      LEFT JOIN Ocean o ON e.ocean_id = o.ocean_id
      ${whereClause}
    `;

    const [
      [countRows],
      [dataRows],
      [periodOptions],
      [unitOptions],
      [sourceOptions],
      [oceanOptions],
      [confidenceOptions],
    ] = await Promise.all([
      pool.query(`SELECT COUNT(*) AS total ${baseJoins}`, params),
      pool.query(
        `
        SELECT
          e.estimate_id,
          e.period,
          e.measure,
          e.value,
          e.unit,
          e.source_type,
          e.confidence,
          e.ocean_id,
          o.ocean_name,
          e.reference_id,
          r.citation,
          r.doi
        ${baseJoins}
        ORDER BY e.estimate_id ASC
        LIMIT ? OFFSET ?
        `,
        [...params, limit, offset]
      ),
      pool.query('SELECT DISTINCT period FROM Estimate ORDER BY period ASC'),
      pool.query('SELECT DISTINCT unit FROM Estimate ORDER BY unit ASC'),
      pool.query('SELECT DISTINCT source_type FROM Estimate ORDER BY source_type ASC'),
      pool.query('SELECT ocean_id, ocean_name FROM Ocean ORDER BY ocean_id ASC'),
      pool.query('SELECT DISTINCT confidence FROM Estimate ORDER BY confidence ASC'),
    ]);

    const total = Number(countRows[0]?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    res.json({
      success: true,
      functionCode: 'F1',
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      filters: {
        periods: periodOptions.map((r) => r.period),
        units: unitOptions.map((r) => r.unit),
        sourceTypes: sourceOptions.map((r) => r.source_type),
        oceans: oceanOptions.map((r) => ({
          ocean_id: Number(r.ocean_id),
          ocean_name: r.ocean_name,
        })),
        confidences: confidenceOptions.map((r) => r.confidence),
      },
      data: dataRows.map((row) => ({
        estimate_id: Number(row.estimate_id),
        period: row.period,
        measure: row.measure,
        value: row.value,
        unit: row.unit,
        source_type: row.source_type,
        confidence: row.confidence,
        ocean_id: row.ocean_id === null ? null : Number(row.ocean_id),
        ocean_name: row.ocean_name || null,
        reference_id: Number(row.reference_id),
        citation: row.citation,
        doi: row.doi,
      })),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getEstimates: queryEstimates,
  searchEstimates: queryEstimates,
};
