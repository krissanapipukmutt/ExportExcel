const ExcelJS = require('exceljs');

const buildExcelBuffer = async (rows, columns) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Export');

  worksheet.columns = columns.map((column) => ({
    header: column.label,
    key: column.alias || column.expression,
    width: column.width || 20
  }));

  rows.forEach((row) => {
    worksheet.addRow(row);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return buffer;
};

module.exports = { buildExcelBuffer };
