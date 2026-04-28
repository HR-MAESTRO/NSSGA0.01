const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// The line fix: replace chartData.addRow with chartData.push
h = h.replace(/chartData\.addRow/g, 'chartData.push');

fs.writeFileSync('Index_original.html', h);
console.log('Fixed addRow typo to push.');
