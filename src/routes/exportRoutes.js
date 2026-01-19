const express = require('express');
const { getPool } = require('../db/pool');
const {
  getReportConfig,
  getDefaultReportKey,
  publicConfig
} = require('../config/reportConfig');
const azureAuth = require('../middleware/azureAuth');
const buildQuery = require('../utils/queryBuilder');
const { buildExcelBuffer } = require('../services/exportService');

const router = express.Router();
router.use(azureAuth);

const availableKeys = publicConfig.objects.map((object) => object.key);

const resolveReport = (objectKey) => {
  const key = objectKey || getDefaultReportKey();
  const config = getReportConfig(key);
  if (!config) {
    throw new Error(
      `Unknown objectKey "${objectKey}". Available keys: ${availableKeys.join(', ')}`
    );
  }
  return config;
};

const fetchRows = async (reportConfig, filters) => {
  const pool = await getPool();
  const { query, params, appliedFilters } = buildQuery(filters, reportConfig);
  const request = pool.request();
  params.forEach((param) => {
    request.input(param.name, param.type, param.value);
  });
  const result = await request.query(query);
  return { rows: result.recordset, appliedFilters };
};

router.get('/data', async (req, res) => {
  try {
    const report = resolveReport(req.query.objectKey);
    const { rows } = await fetchRows(report, req.query);
    res.json({ rows, objectKey: report.key });
  } catch (error) {
    console.error('Failed to fetch data:', error);
    res.status(500).json({ message: error.message });
  }
});

router.get('/export', async (req, res) => {
  try {
    const report = resolveReport(req.query.objectKey);
    const { rows } = await fetchRows(report, req.query);
    const buffer = await buildExcelBuffer(rows, report.columns);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${report.key}.xlsx"`);
    res.send(Buffer.from(buffer));
  } catch (error) {
    console.error('Failed to export Excel:', error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
