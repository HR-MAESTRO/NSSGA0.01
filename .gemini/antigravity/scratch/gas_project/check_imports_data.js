const xlsx = require('xlsx');
const path = require('path');
const EXCEL_PATH = path.join(__dirname, 'State_Data.xlsx');

const workbook = xlsx.readFile(EXCEL_PATH);
const data = xlsx.utils.sheet_to_json(workbook.Sheets['Imports']);
console.log('--- Imports Sheet Sample ---');
console.log(data.slice(0, 5));
