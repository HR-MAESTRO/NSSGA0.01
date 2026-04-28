const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
const ids = [...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
const counts = {};
ids.forEach(id => {
    counts[id] = (counts[id] || 0) + 1;
});

console.log('--- Duplicate IDs in index.html ---');
Object.keys(counts).filter(id => counts[id] > 1).forEach(id => {
    console.log(`${id}: ${counts[id]}`);
});
