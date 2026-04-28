const xlsx = require('xlsx');
const path = require('path');
const workbook = xlsx.readFile('State_Data.xlsx');
const sheet = workbook.Sheets['Salaries'];
const data = xlsx.utils.sheet_to_json(sheet);
if (data.length > 0) {
    console.log('Keys in Salaries sheet:', Object.keys(data[0]));
    console.log('First row:', data[0]);
} else {
    console.log('Salaries sheet is empty or not found');
}
