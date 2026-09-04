import * as XLSX from 'xlsx';

export const exportToExcel = (jsonData, filename = 'export', sheetName = 'Report') => {
  if (!jsonData || !jsonData.length) return;

  const worksheet = XLSX.utils.json_to_sheet(jsonData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  XLSX.writeFile(workbook, `${filename}.xlsx`);
};

export const exportToCSV = (jsonData, filename = 'export') => {
  if (!jsonData || !jsonData.length) return;

  const worksheet = XLSX.utils.json_to_sheet(jsonData);
  const csvOutput = XLSX.utils.sheet_to_csv(worksheet);

  const blob = new Blob([csvOutput], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
