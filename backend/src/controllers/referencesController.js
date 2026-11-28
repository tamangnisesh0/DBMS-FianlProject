const { pool } = require('../config/db');

/**
 * GET /api/references
 * Implements Database System Function F5:
 * Reference lookup returning citation, DOI, count of associated estimate records,
 * count of associated deep-sea creature records, and total records.
 * Supports optional parameterized ?q= (citation/DOI search) and ?type= (all|estimates|creatures).
 */
async function getReferences(req, res, next) {
  try {
    const conditions = [];
    const havingConditions = [];
    const params = [];

    if (req.query.q && req.query.q.trim()) {
      const term = `%${req.query.q.trim()}%`;
      conditions.push('(r.citation LIKE ? OR r.doi LIKE ?)');
      params.push(term, term);
    }

    if (req.query.type === 'estimates') {
      havingConditions.push('COUNT(DISTINCT e.estimate_id) > 0');
    } else if (req.query.type === 'creatures') {
      havingConditions.push('COUNT(DISTINCT d.finding_id) > 0');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const havingClause =
      havingConditions.length > 0 ? `HAVING ${havingConditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `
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
      ${whereClause}
      GROUP BY r.reference_id, r.citation, r.doi
      ${havingClause}
      ORDER BY r.reference_id ASC
      `,
      params
    );

    const data = rows.map((row) => ({
      reference_id: Number(row.reference_id),
      citation: row.citation,
      doi: row.doi,
      estimate_records: Number(row.estimate_records),
      creature_records: Number(row.creature_records),
      total_records: Number(row.total_records),
    }));

    const totals = data.reduce(
      (acc, item) => ({
        estimate_records: acc.estimate_records + item.estimate_records,
        creature_records: acc.creature_records + item.creature_records,
        total_records: acc.total_records + item.total_records,
        with_valid_doi:
          acc.with_valid_doi + (item.doi && item.doi.startsWith('http') ? 1 : 0),
      }),
      { estimate_records: 0, creature_records: 0, total_records: 0, with_valid_doi: 0 }
    );

    res.json({
      success: true,
      functionCode: 'F5',
      count: data.length,
      summary: totals,
      data,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getReferences,
};
