const fs = require('fs');
const rawHtml = fs.readFileSync('Index_original.html', 'utf8');
const scriptMatches = [...rawHtml.matchAll(/<script[\s\S]*?<\/script>/gi)];
let cleanHtml = rawHtml;
scriptMatches.reverse().forEach(m => {
    cleanHtml = cleanHtml.substring(0, m.index) + cleanHtml.substring(m.index + m[0].length);
});

const start = cleanHtml.indexOf('id="EconomicImpactTab"');
console.log(cleanHtml.substring(start, start + 2000));
