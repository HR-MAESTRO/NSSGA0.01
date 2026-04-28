const fs = require('fs');
const h = fs.readFileSync('Index_original.html', 'utf8');

// Find where image_url is used in the EndLife JS rendering
const idx = h.indexOf('image_url');
console.log('image_url first occurrence at:', idx);
if (idx > -1) {
  console.log('Context:\n', h.substring(idx - 50, idx + 500));
}

// Find eol-site-img-container usage
const idx2 = h.indexOf('eol-site-img');
console.log('\neol-site-img at:', idx2);
if (idx2 > -1) {
  // Look further in the JS (not the CSS)
  const idx3 = h.indexOf('eol-site-img', idx2 + 100);
  console.log('Second occurrence at:', idx3);
  if (idx3 > -1) console.log('JS context:\n', h.substring(idx3 - 50, idx3 + 600));
}

// Check if initEndLifeMap exists
const mapIdx = h.indexOf('function initEndLifeMap');
console.log('\ninitEndLifeMap at:', mapIdx);
// Find the popup content generation
const popupIdx = h.indexOf('bindPopup', h.indexOf('endLifeMap'));
console.log('EndLife bindPopup at:', popupIdx);
if (popupIdx > -1) console.log(h.substring(popupIdx, popupIdx + 600));
