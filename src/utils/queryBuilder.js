const buildQuery = (rawFilters, config) => {
  const selectColumns = config.columns
    .map((column) => {
      const alias = column.alias || column.expression;
      return `${column.expression} AS [${alias}]`;
    })
    .join(', ');

  const topClause = config.limit ? `TOP (${config.limit}) ` : '';
  let query = `SELECT ${topClause}${selectColumns} FROM ${config.table}`;
  const appliedFilters = [];
  const params = [];
  const whereClauses = [];

  config.filters.forEach((filter) => {
    const rawValue = rawFilters[filter.name];
    if (rawValue === undefined || rawValue === null || rawValue === '') {
      return;
    }

    let value = rawValue;
    if (filter.type === 'number') {
      value = Number(rawValue);
      if (Number.isNaN(value)) {
        throw new Error(`Filter ${filter.name} must be a number`);
      }
    }

    if (filter.type === 'date') {
      const parsed = new Date(rawValue);
      if (Number.isNaN(parsed.getTime())) {
        throw new Error(`Filter ${filter.name} must be a valid date`);
      }
      value = parsed;
    }

    if (filter.operator.toLowerCase() === 'like') {
      value = `%${value}%`;
    }

    const paramName = `p${params.length}`;
    whereClauses.push(`${filter.column} ${filter.operator} @${paramName}`);
    params.push({ name: paramName, type: filter.sqlType, value });
    appliedFilters.push({ name: filter.name, value: rawValue });
  });

  if (whereClauses.length) {
    query += ` WHERE ${whereClauses.join(' AND ')}`;
  }

  if (config.defaultOrder) {
    query += ` ORDER BY ${config.defaultOrder}`;
  }

  return { query, params, appliedFilters };
};

module.exports = buildQuery;
