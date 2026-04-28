const xlsx = require('xlsx');
const path = require('path');
const EXCEL_PATH = path.join(__dirname, 'State_Data.xlsx');

const workbook = xlsx.readFile(EXCEL_PATH);
workbook.SheetNames.forEach(s => {
    const data = xlsx.utils.sheet_to_json(workbook.Sheets[s]);
    if (data.length > 0) {
        const keys = Object.keys(data[0]);
        if (keys.some(k => /import/i.test(k)) || /import/i.test(s)) {
            console.log(`--- Sheet: ${s} ---`);
            console.log('Columns:', keys);
        }
    }
});
