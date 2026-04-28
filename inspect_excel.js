const xlsx = require('xlsx');
const path = require('path');
const EXCEL_PATH = path.join(__dirname, 'State_Data.xlsx');

if (require('fs').existsSync(EXCEL_PATH)) {
    const workbook = xlsx.readFile(EXCEL_PATH);
    workbook.SheetNames.forEach(sheetName => {
        const sheet = workbook.Sheets[sheetName];
        const data = xlsx.utils.sheet_to_json(sheet);
        console.log(`--- Sheet: ${sheetName} ---`);
        if (data.length > 0) {
            console.log('Columns:', Object.keys(data[0]));
        }
    });
} else {
    console.log('State_Data.xlsx not found');
}
