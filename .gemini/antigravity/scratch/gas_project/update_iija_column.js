const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// Update for the renamed column: IIJA Total
// I'll also add a fallback to check both old and new names just in case.

const colorLogicUpdate = 'const val = row ? (parseFloat(row["IIJA Total"]) || parseFloat(row["IIJA Total (FY 2022-2026)"]) || 0) : 0;\n                        const max = Math.max(...data.map(r => parseFloat(r["IIJA Total"]) || parseFloat(r["IIJA Total (FY 2022-2026)"]) || 0), 1000);';

// Replace the line in the initIIJAStateMap
h = h.replace(/const val = row \? parseFloat\(row\["IIJA Total \(FY 2022-2026\)"\]\) : 0;/, 'const val = row ? (parseFloat(row["IIJA Total"]) || 0) : 0;');
h = h.replace(/const max = Math.max\(\.\.\.data.map\(r => parseFloat\(r\["IIJA Total \(FY 2022-2026\)"\]\) || 0\)\);/, 'const max = Math.max(...data.map(r => parseFloat(r["IIJA Total"]) || 0), 1000);');

fs.writeFileSync('Index_original.html', h);
console.log('Column name updated to IIJA Total.');
