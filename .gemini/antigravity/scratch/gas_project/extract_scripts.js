const fs = require('fs');

const rawHtml = fs.readFileSync('index.html', 'utf8');
const scriptMatches = [...rawHtml.matchAll(/<script[\s\S]*?<\/script>/gi)];
const scriptsContent = scriptMatches.map(m => m[0].replace(/<script[\s\S]*?>/gi, '').replace(/<\/script>/gi, '')).join('\n');

fs.writeFileSync('temp.js', scriptsContent, 'utf8');
