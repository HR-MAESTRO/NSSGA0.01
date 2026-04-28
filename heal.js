const fs = require('fs');

const origPath = 'Index_original.html';
const deskPath = 'C:\\Users\\HadiRashidi\\Desktop\\Index.html';

const origHTML = fs.readFileSync(origPath, 'utf8');
const deskHTML = fs.readFileSync(deskPath, 'utf8');

// 1. Find boundaries in Desktop Index.html
const deskStart = deskHTML.indexOf('const fgOptions = {', deskHTML.indexOf('function drawChart('));
const deskEnd = deskHTML.indexOf('new google.visualization.ComboChart(fgDiv).draw(fgTable, fgOptions);', deskHTML.indexOf('function drawNationalTopChart('));

if (deskStart === -1 || deskEnd === -1) {
    console.error("Could not find boundaries in Desktop Index.html");
    process.exit(1);
}

const pristineChunk = deskHTML.substring(deskStart, deskEnd);
console.log('Extracted pristine chunk length:', pristineChunk.length);

// 2. Find boundaries in Index_original.html
// In the broken Index_original.html, it starts at our injected `const showGDP = document.getElementById('stateShowGDP')...` or `const fgOptions = {` inside drawChart.
// Wait, looking at the broken file:
//       const showGDP = document.getElementById('stateShowGDP') ? document.getElementById('stateShowGDP').checked : true;
//       const fgTable = new google.visualization.DataTable(); ...
// then fgOptions. 
// Actually, earlier I searched for:
const corruptedStartIdx = origHTML.indexOf("const showGDP = document.getElementById('stateShowGDP')");
const nextCombo = origHTML.indexOf('new google.visualization.ComboChart(fgDiv).draw(fgTable, fgOptions);', corruptedStartIdx);

let corruptedEndIdx = nextCombo;
if (corruptedStartIdx === -1 || corruptedEndIdx === -1) {
    console.error("Could not find boundaries in Index_original", { corruptedStartIdx, corruptedEndIdx });
    process.exit(1);
}

// Ensure the pristineChunk doesn't overlap or miss things. 
// Pristine slice: from "const fgOptions = {" inside drawChart, down to "new google.visualization.ComboChart..."
// Original broken slice: from "const showGDP = ..." (which is roughly where const fgOptions originally was)
// down to "new google.visualization.ComboChart..."

const restoredHTML = origHTML.substring(0, corruptedStartIdx) + pristineChunk + origHTML.substring(corruptedEndIdx);
fs.writeFileSync(origPath, restoredHTML, 'utf8');
console.log('Restoration complete! File length is now:', restoredHTML.length);
