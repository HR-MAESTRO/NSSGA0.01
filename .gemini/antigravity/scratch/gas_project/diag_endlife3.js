const fs = require('fs');
const h = fs.readFileSync('Index_original.html', 'utf8');

// Find the full renderEndLifeSites function or the card building code
const idx = h.indexOf('eol-site-img-container');
// Search backwards for the card loop start
const start = Math.max(0, idx - 2000);
const block = h.substring(start, idx + 800);
console.log('=== Code around eol-site-img-container ===');
console.log(block);
