const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');
// Fix the unicode escape \u{1F464} which is invalid in a regular string - use the actual character or \uD83D\uDC64
h = h.replace("ph.textContent = '\\u{1F464}';", "ph.textContent = '\\uD83D\\uDC64';");
fs.writeFileSync('Index_original.html', h);
console.log('Fixed unicode escape');
