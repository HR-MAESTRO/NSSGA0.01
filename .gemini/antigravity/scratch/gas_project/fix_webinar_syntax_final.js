const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// Target: something like onclick="window.open(\\''+r.link+'\\', \\'_blank\\')"
// We want: onclick="window.open(\''+r.link+'\', \'_blank\')"

const re = /onclick=\"window\.open\(\\\\{1,}\'\+r\.link\+\\\\{1,}\',\s*\\\\{1,}\'_blank\\\\{1,}\'\)\"/;
if (re.test(h)) {
    // Replace with exactly one backslash before the quote
    h = h.replace(re, 'onclick="window.open(\\\'\'+r.link+\'\\\', \\\'_blank\\\')"');
    console.log('Fixed webinar onclick escaping (Final)');
} else {
    console.log('Could not find problematic escaping');
}

fs.writeFileSync('Index_original.html', h);
console.log('Done.');
