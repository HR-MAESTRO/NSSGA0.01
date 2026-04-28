const fs = require('fs');
const h = fs.readFileSync('Index_original.html', 'utf8');
const idx = h.indexOf('id="EndLifeTab"');
console.log('EndLifeTab div at:', idx);
if (idx > -1) {
  console.log('\n--- EndLifeTab HTML (first 3000 chars) ---');
  console.log(h.substring(idx, idx + 3000));
}

// Check how images are referenced in the End_Life JS
const imgIdx = h.indexOf('bindPopup');
console.log('\n--- bindPopup usage (first) ---');
console.log(h.substring(imgIdx, imgIdx + 800));

// Check server route for End_Life
const serverH = fs.readFileSync('server.js', 'utf8');
const elIdx = serverH.indexOf('End_Life');
console.log('\n--- server.js End_Life handler ---');
console.log(serverH.substring(elIdx, elIdx + 600));
