const fs = require('fs');
const raw = fs.readFileSync('Index_original.html', 'utf8');

const start = raw.indexOf('id="EconomicImpactTab"');
const end = raw.indexOf('id="IndustryOccupationsTab"');
const sub = raw.substring(start, end);

const opens = (sub.match(/<div/gi) || []).length;
const closes = (sub.match(/<\/div>/gi) || []).length;

console.log('--- EconomicImpactTab Analysis ---');
console.log('Opens:', opens);
console.log('Closes:', closes);
if (opens !== closes) {
    console.log('MISMATCH DETECTED!');
}
console.log('Content slice:');
console.log(sub.slice(-200));
