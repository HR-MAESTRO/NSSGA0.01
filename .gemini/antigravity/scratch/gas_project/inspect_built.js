const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
const lines = html.split('\n');

console.log('Searching for drawProducersMap in index.html:');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('drawProducersMap') || lines[i].includes('loadAllProducers')) {
    console.log(`Line ${i + 1}: ${lines[i].trim()}`);
  }
}
