const fs = require('fs');
let html = fs.readFileSync('Index_original.html', 'utf8');

// 1. Remove the injected initMiningSchoolsMap function
const funcRegex = /let miningSchoolsMap = null;[\s\S]*? setTimeout\(function\(\) \{[\s\S]*?if \(miningSchoolsMap\) miningSchoolsMap\.invalidateSize\(\);[\s\S]*?\}, 250\);\s*\}/g;
html = html.replace(funcRegex, '');

// 2. Remove duplicated/broken calls in handlers
const brokenHandler = /\.withSuccessHandler\(function\(data\) \{[\s\S]*?\}\s*\)\s*\.withFailureHandler/g;
html = html.replace(brokenHandler, '.withSuccessHandler(function(data) {\n          if (!data || data.length === 0) return;\n          renderMiningSchoolsList(data);\n        })\n        .withFailureHandler');

// 3. Remove duplicated renderMiningSchoolsList
const dupRender = /function renderMiningSchoolsList\(data\) \{[\s\S]*?\}\s*function renderMiningSchoolsList\(data\) \{/g;
html = html.replace(dupRender, 'function renderMiningSchoolsList(data) {');

fs.writeFileSync('Index_original.html', html);
console.log('Fixed Index_original.html');
