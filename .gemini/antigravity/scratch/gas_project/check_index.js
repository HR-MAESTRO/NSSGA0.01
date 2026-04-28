const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');

const indEcoStart = html.indexOf('id="v-ind-eco"');
const indEcoEnd = html.indexOf('</div>', indEcoStart + 100); // This is naive but let's see

console.log('v-ind-eco start:', indEcoStart);
const slice = html.substring(indEcoStart, indEcoStart + 2000);
console.log('Slice of v-ind-eco:');
console.log(slice);

const occStart = html.indexOf('id="v-work-occ"');
console.log('v-work-occ start:', occStart);
const slice2 = html.substring(occStart, occStart + 2000);
console.log('Slice of v-work-occ:');
console.log(slice2);
