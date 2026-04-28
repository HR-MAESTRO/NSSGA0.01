const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

// Read the Excel file
const workbook = XLSX.readFile(path.join(__dirname, 'State_Data.xlsx'));

// Convert each sheet to JSON
const data = {};
workbook.SheetNames.forEach(sheetName => {
    const worksheet = workbook.Sheets[sheetName];
    // Use defval: null to preserve empty cells
    data[sheetName] = XLSX.utils.sheet_to_json(worksheet, { defval: null });
    console.log(`Loaded ${data[sheetName].length} rows from sheet: ${sheetName}`);
});

// Save to JSON file
fs.writeFileSync(
    path.join(__dirname, 'data.json'),
    JSON.stringify(data, null, 2)
);

console.log('\n✓ Conversion complete! Data saved to data.json');
console.log('Available sheets:', Object.keys(data).join(', '));
