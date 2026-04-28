const xlsx = require('xlsx');
const path = require('path');
const EXCEL_PATH = path.join(__dirname, 'data', 'State_Associations.xlsx');

const workbook = xlsx.readFile(EXCEL_PATH);
workbook.SheetNames.forEach(s => {
    const data = xlsx.utils.sheet_to_json(workbook.Sheets[s]);
    console.log(`--- Sheet: ${s} ---`);
    if (data.length > 0) {
        console.log('Columns:', Object.keys(data[0]));
        console.log('Sample Row:', data[0]);
    } else {
        console.log('No data');
    }
});
