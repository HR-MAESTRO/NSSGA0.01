const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Fix the EOL image onerror syntax error
const badImgLine = `cardHtml += '<div class="eol-site-img-container"><img src="' + imgSrc + '" alt="' + site.name + '" onerror="this.src=\\'https://via.placeholder.com/250x150?text=Photo+Unavailable\\'"></div>';`;
const goodImgLine = `cardHtml += '<div class="eol-site-img-container"><img src="' + imgSrc + '" alt="' + site.name + '" onerror="this.src=\\\'https://via.placeholder.com/250x150?text=Photo+Unavailable\\\'"></div>';`;

if (h.includes(badImgLine)) {
    h = h.replace(badImgLine, goodImgLine);
    console.log('Fixed EOL image syntax error');
} else {
    // Try a more generic replace if whitespaces differ
    h = h.replace(/onerror=\"this\.src='https:\/\/via\.placeholder\.com\/250x150\?text=Photo\+Unavailable'\"/, "onerror=\"this.src=\\'https://via.placeholder.com/250x150?text=Photo+Unavailable\\'\"");
    console.log('Fixed EOL image syntax error (regex)');
}

// 2. Double check the webinar onclick escaping
// I used \\\\' in the previous patch, which might be overkill or wrong.
// If it's info.innerHTML = '<div ... onclick="window.open(\'url\', \'_blank\')">', then we need backslashes for the inner single quotes.
// The code was: onclick="window.open(\\\\''+r.link+'\\\\', \\\\'_blank\\\\')"
// That would render as onclick="window.open(\'url\', \'_blank\')" which is correct for HTML attribute inside JS string.

fs.writeFileSync('Index_original.html', h);
console.log('Done.');
