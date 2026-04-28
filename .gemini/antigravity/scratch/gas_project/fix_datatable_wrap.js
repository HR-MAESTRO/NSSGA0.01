const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// The wrap fix: ensure we use google.visualization.arrayToDataTable
h = h.replace('draw(chartData, options)', 'draw(google.visualization.arrayToDataTable(chartData), options)');

fs.writeFileSync('Index_original.html', h);
console.log('Chart data wrapped correctly.');
