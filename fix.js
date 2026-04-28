const fs = require('fs');
let code = fs.readFileSync('build_ui.js', 'utf8');
code = code.replace(/\\\$\\{/g, '${');
fs.writeFileSync('build_ui.js', code);
console.log("Fixed build_ui.js");
