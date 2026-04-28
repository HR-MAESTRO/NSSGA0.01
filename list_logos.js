const xlsx = require('xlsx');
const path = require('path');
const EXCEL_PATH = path.join(__dirname, 'data', 'State_Associations.xlsx');

const workbook = xlsx.readFile(EXCEL_PATH);
const sheet = workbook.Sheets['State_Associations'];
const data = xlsx.utils.sheet_to_json(sheet);
console.log('--- State Associations Data ---');
data.forEach((r, i) => {
    console.log(`${i+1}. ${r.State} - ${r.Name} - Logo: ${r.Logo_Url}`);
});
