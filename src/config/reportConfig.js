const sql = require('mssql');

const sanitizeName = (value) => value.replace(/[^a-zA-Z0-9_]/g, '_');

const defaultSqlType = (type) => {
  if (type === 'number') {
    return sql.Decimal(18, 2);
  }
  if (type === 'date') {
    return sql.DateTime;
  }
  return sql.NVarChar;
};

const defaultOperator = (type) => {
  if (type === 'text') {
    return 'like';
  }
  return '=';
};

const reportSources = [
  {
    key: 'salesOrders',
    label: 'Sales Orders',
    description: 'SalesLT.SalesOrderHeader table',
    table: 'SalesLT.SalesOrderHeader',
    limit: 5000,
    defaultOrder: 'OrderDate DESC',
    columns: [
      { expression: 'SalesOrderID', alias: 'salesOrderId', label: 'Order #', type: 'number', sqlType: sql.Int },
      { expression: 'OrderDate', alias: 'orderDate', label: 'Order Date', type: 'date', sqlType: sql.DateTime },
      { expression: 'DueDate', alias: 'dueDate', label: 'Due Date', type: 'date', sqlType: sql.DateTime },
      { expression: 'ShipDate', alias: 'shipDate', label: 'Ship Date', type: 'date', sqlType: sql.DateTime },
      { expression: 'Status', alias: 'status', label: 'Status', type: 'number', sqlType: sql.Int },
      { expression: 'TotalDue', alias: 'totalDue', label: 'Total Due', type: 'number', sqlType: sql.Money },
      { expression: 'ShipCity', alias: 'shipCity', label: 'Ship City', type: 'text', sqlType: sql.NVarChar },
      { expression: 'ShipStateProvince', alias: 'shipState', label: 'Ship State', type: 'text', sqlType: sql.NVarChar },
      { expression: 'ShipPostalCode', alias: 'shipPostalCode', label: 'Ship Postal Code', type: 'text', sqlType: sql.NVarChar }
    ]
  },
  {
    key: 'productCatalog',
    label: 'Product Catalog View',
    description: 'SalesLT.vProductAndDescription view',
    table: 'SalesLT.vProductAndDescription',
    limit: 5000,
    defaultOrder: 'ModifiedDate DESC',
    columns: [
      { expression: 'ProductID', alias: 'productId', label: 'Product ID', type: 'number', sqlType: sql.Int },
      { expression: 'Name', alias: 'productName', label: 'Product Name', type: 'text', sqlType: sql.NVarChar },
      { expression: 'ProductNumber', alias: 'productNumber', label: 'Product Number', type: 'text', sqlType: sql.NVarChar },
      { expression: 'Color', alias: 'color', label: 'Color', type: 'text', sqlType: sql.NVarChar },
      { expression: 'StandardCost', alias: 'standardCost', label: 'Standard Cost', type: 'number', sqlType: sql.Money },
      { expression: 'ListPrice', alias: 'listPrice', label: 'List Price', type: 'number', sqlType: sql.Money },
      { expression: 'Size', alias: 'size', label: 'Size', type: 'text', sqlType: sql.NVarChar },
      { expression: 'Weight', alias: 'weight', label: 'Weight', type: 'number', sqlType: sql.Decimal(18, 2) },
      { expression: 'SellStartDate', alias: 'sellStart', label: 'Sell Start Date', type: 'date', sqlType: sql.DateTime },
      { expression: 'SellEndDate', alias: 'sellEnd', label: 'Sell End Date', type: 'date', sqlType: sql.DateTime },
      { expression: 'DiscontinuedDate', alias: 'discontinued', label: 'Discontinued Date', type: 'date', sqlType: sql.DateTime },
      { expression: 'Culture', alias: 'culture', label: 'Culture', type: 'text', sqlType: sql.NVarChar },
      { expression: 'Description', alias: 'description', label: 'Description', type: 'text', sqlType: sql.NVarChar }
    ]
  }
];

const normalizeColumn = (column) => {
  const type = column.type || 'text';
  const alias = column.alias || sanitizeName(column.expression);
  return {
    ...column,
    alias,
    type,
    sqlType: column.sqlType || defaultSqlType(type)
  };
};

const buildFilterFromColumn = (column) => {
  if (column.filterable === false) {
    return null;
  }

  const filterName = column.filterName || column.alias || sanitizeName(column.expression);
  const filterType = column.filterType || column.type || 'text';

  return {
    name: filterName,
    column: column.filterColumn || column.expression,
    label: column.filterLabel || column.label || column.expression,
    type: filterType,
    operator: (column.filterOperator || defaultOperator(filterType)).toLowerCase(),
    placeholder: column.filterPlaceholder || column.placeholder || '',
    sqlType: column.filterSqlType || column.sqlType || defaultSqlType(filterType)
  };
};

const normalizeReport = (report) => {
  const columns = report.columns.map(normalizeColumn);
  const filters = columns
    .map((column) => buildFilterFromColumn(column))
    .filter(Boolean);

  return {
    ...report,
    columns,
    filters
  };
};

const normalizedReports = reportSources.map((report) => normalizeReport(report));
const reportMap = new Map(normalizedReports.map((report) => [report.key, report]));

const getReportConfig = (key) => reportMap.get(key);
const getDefaultReportKey = () => normalizedReports[0]?.key;

const publicConfig = {
  title: 'SQL Server Export',
  defaultKey: getDefaultReportKey(),
  objects: normalizedReports.map((report) => ({
    key: report.key,
    label: report.label,
    description: report.description || '',
    limit: report.limit,
    columns: report.columns.map((column) => ({
      key: column.alias,
      label: column.label
    })),
    filters: report.filters.map(({ name, label, type, placeholder }) => ({
      name,
      label,
      type,
      placeholder
    }))
  }))
};

module.exports = { getReportConfig, getDefaultReportKey, publicConfig };
