const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// The missing variables
const vars = '\n    let iijaMap;\n    let iijaStateData;\n    let iijaGeoLayer;\n\n';

// Insert them just before initIIJAStateMap to be safe
const marker = 'function initIIJAStateMap()';
if (h.includes(marker)) {
    h = h.replace(marker, vars + marker);
    fs.writeFileSync('Index_original.html', h);
    console.log('Map variables restored permanently.');
}
