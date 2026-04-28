const html = require('fs').readFileSync('index.html','utf8');
const marker = 'id="v-supply-prod"';
const start = html.indexOf(marker);
console.log('v-supply-prod starts at char:', start, 'line:', html.substring(0,start).split('\n').length);

// Count div depth from this point
let depth = 0;
let i = start - 5; // back up to get the opening <div
const lines = html.split('\n');
let charCount = 0;
for (let lineNum = 0; lineNum < lines.length; lineNum++) {
  charCount += lines[lineNum].length + 1;
  if (charCount < start - 10) continue;
  
  // Check if this line has our marker
  if (lines[lineNum].includes(marker)) {
    depth = 1;
    console.log('Line', lineNum+1, ':', lines[lineNum].trim().substring(0,80));
    continue;
  }
  
  if (depth > 0) {
    const opens = (lines[lineNum].match(/<div[\s>]/gi) || []).length;
    const closes = (lines[lineNum].match(/<\/div>/gi) || []).length;
    depth += opens - closes;
    
    if (depth <= 0) {
      console.log('Closes at line', lineNum+1, ':', lines[lineNum].trim().substring(0,80));
      // Show what comes AFTER
      for (let j = lineNum+1; j < Math.min(lineNum+4, lines.length); j++) {
        console.log('  After line', j+1, ':', lines[j].trim().substring(0,80));
      }
      break;
    }
  }
}
