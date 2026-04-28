const xlsx = require('xlsx');
const path = require('path');
const EXCEL_PATH = path.join(__dirname, 'State_Data.xlsx');

const workbook = xlsx.readFile(EXCEL_PATH);
const sheets = ['Imports', 'Salaries', 'Market_Sectors', 'Economic_Impact'];
sheets.forEach(s => {
    if (workbook.SheetNames.includes(s)) {
        console.log(`--- ${s} ---`);
        console.log(Object.keys(xlsx.utils.sheet_to_json(workbook.Sheets[s])[0] || {}));
    } else {
        console.log(`Sheet ${s} NOT FOUND`);
    }
});
