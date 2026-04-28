const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// Final, targeted replacement for the problematic line 5052
h = h.replace(".draw(chartData, options);", ".draw(google.visualization.arrayToDataTable(chartData), options);");

fs.writeFileSync('Index_original.html', h);
console.log('Line 5052 fixed successfully.');
