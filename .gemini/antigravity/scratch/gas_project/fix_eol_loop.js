const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Fix the onerror loop by adding this.onerror=null
const oldImg = /onerror=\"this\.src=\\\'https:\/\/via\.placeholder\.com\/250x150\?text=Photo\+Unavailable\\\'\"/;
const newImg = 'onerror="this.onerror=null;this.src=\\\'https://via.placeholder.com/250x150?text=Photo+Unavailable\\\'"';

if (rePatternMatches(h, oldImg)) {
    h = h.replace(oldImg, newImg);
    console.log('Fixed EOL image onerror loop');
}

// 2. Add debug logging to initEndLifeMap
const oldFetch = 'google.script.run.withSuccessHandler(function (data) {';
const newFetch = 'google.script.run.withSuccessHandler(function (data) {\n          console.log(\"[EndLife] Received data:\", data ? data.length : 0, data ? data[0] : \"null\");';

if (h.includes(oldFetch)) {
    h = h.replace(oldFetch, newFetch);
    console.log('Added EOL debug logging');
}

fs.writeFileSync('Index_original.html', h);
console.log('Done.');

function rePatternMatches(str, re) {
    return re.test(str);
}
