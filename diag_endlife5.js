const fs = require('fs');
const h = fs.readFileSync('Index_original.html', 'utf8');

// Find ALL occurrences of eol-site-img-container
let idx = 0;
let count = 0;
while (true) {
  idx = h.indexOf('eol-site-img-container', idx);
  if (idx === -1) break;
  count++;
  console.log(`Occurrence ${count} at char ${idx}:`);
  console.log(h.substring(idx, idx + 100));
  console.log('---');
  idx++;
}

// Also search for where imgSrc is set
const imgSrcIdx = h.indexOf('imgSrc');
console.log('\nimgSrc at:', imgSrcIdx);
if (imgSrcIdx > -1) console.log(h.substring(imgSrcIdx - 100, imgSrcIdx + 300));

// Find the initEndLifeMap function and look for renderSites call
const fnIdx = h.indexOf('function initEndLifeMap');
console.log('\ninitEndLifeMap starts at:', fnIdx);
// Find renderEndLife or similar
const renderIdx = h.indexOf('renderEndLife');
console.log('renderEndLife at:', renderIdx);
if (renderIdx > -1) console.log(h.substring(renderIdx, renderIdx + 600));
