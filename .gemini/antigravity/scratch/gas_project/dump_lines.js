const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
const lines = html.split('\n');

for (let i = 9499; i < Math.min(lines.length, 9600); i++) {
  console.log(`${i + 1}: ${lines[i]}`);
}
