const fs = require('fs');
const h = fs.readFileSync('Index_original.html', 'utf8');

// Find the second occurrence (the JS one, not CSS)
let idx = 0;
let count = 0;
while (count < 2) {
  idx = h.indexOf('eol-site-img-container', idx + 1);
  count++;
}
// Now look at context around that js occurrence
const start = Math.max(0, idx - 1000);
console.log('=== JS usage of eol-site-img-container ===');
console.log(h.substring(start, idx + 600));
