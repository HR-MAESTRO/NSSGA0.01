const XLSX = require('xlsx');
const wb = XLSX.readFile('State_Data.xlsx');

// Check Downstream sheet
console.log('===== DOWNSTREAM SHEET =====');
const ds = wb.Sheets['Downstream'];
const dsRange = XLSX.utils.decode_range(ds['!ref']);
console.log('Columns:');
for (let C = dsRange.s.c; C <= dsRange.e.c; C++) {
    const addr = XLSX.utils.encode_col(C) + '1';
    const cell = ds[addr];
    if (cell) console.log(`  Column ${XLSX.utils.encode_col(C)}: "${cell.v}"`);
}

console.log('\nFirst 3 data rows:');
for (let R = 2; R <= Math.min(4, dsRange.e.r + 1); R++) {
    const row = {};
    for (let C = dsRange.s.c; C <= dsRange.e.c; C++) {
        const addr = XLSX.utils.encode_col(C) + R;
        const cell = ds[addr];
        const colName = ds[XLSX.utils.encode_col(C) + '1'];
        if (cell && colName) row[colName.v] = cell.v;
    }
    console.log(`  Row ${R}:`, row);
}

// Check DS_Pie sheet
console.log('\n===== DS_PIE SHEET =====');
const dsp = wb.Sheets['DS_Pie'];
const dspRange = XLSX.utils.decode_range(dsp['!ref']);
console.log('Columns:');
for (let C = dspRange.s.c; C <= dspRange.e.c; C++) {
    const addr = XLSX.utils.encode_col(C) + '1';
    const cell = dsp[addr];
    if (cell) console.log(`  Column ${XLSX.utils.encode_col(C)}: "${cell.v}"`);
}
