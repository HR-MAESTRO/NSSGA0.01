const fs = require('fs');
let html = fs.readFileSync('Index_original.html', 'utf8');

// The lines are 662 to 677
const lines = html.split('\n');
lines.splice(661, 16); // 16 lines from 662 (0-indexed 661)

fs.writeFileSync('Index_original.html', lines.join('\n'));
console.log('Deleted lines 662-677 in Index_original.html');
