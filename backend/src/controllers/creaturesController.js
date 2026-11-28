const { pool } = require('../config/db');

/**
 * GET /api/creatures
 * Implements Database System Function F4:
 * List deep-sea creature findings joined with their scientific references.
 * Supports optional parameterized ?q=, ?year=, and ?confidence= filters.
 */
async function getCreatures(req, res, next) {
  try {
    const conditions = [];
    const params = [];

    if (req.query.q && req.query.q.trim()) {
      const term = `%${req.query.q.trim()}%`;
      conditions.push('(d.creature LIKE ? OR d.effect LIKE ? OR r.citation LIKE ?)');
      params.push(term, term, term);
    }

    if (req.query.year && req.query.year !== 'all') {
      const year = Number.parseInt(req.query.year, 10);
      if (!Number.isNaN(year)) {
        conditions.push('d.year = ?');
        params.push(year);
      }
    }

    if (req.query.confidence && req.query.confidence !== 'all') {
      conditions.push('d.confidence = ?');
      params.push(req.query.confidence.trim());
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[rows], [yearsRows], [confRows]] = await Promise.all([
      pool.query(
        `
        SELECT
          d.finding_id,
          d.creature,
          d.effect,
          d.year,
          d.confidence,
          d.reference_id,
          r.citation,
          r.doi
        FROM Deep_sea_finding d
        JOIN \`Reference\` r ON d.reference_id = r.reference_id
        ${whereClause}
        ORDER BY d.finding_id ASC
        `,
        params
      ),
      pool.query('SELECT DISTINCT year FROM Deep_sea_finding ORDER BY year DESC'),
      pool.query('SELECT DISTINCT confidence FROM Deep_sea_finding ORDER BY confidence ASC'),
    ]);

    res.json({
      success: true,
      functionCode: 'F4',
      count: rows.length,
      filters: {
        years: yearsRows.map((r) => Number(r.year)),
        confidences: confRows.map((r) => r.confidence),
      },
      data: rows.map((row) => ({
        finding_id: Number(row.finding_id),
        creature: row.creature,
        effect: row.effect,
        year: Number(row.year),
        confidence: row.confidence,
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
  getCreatures,
};
