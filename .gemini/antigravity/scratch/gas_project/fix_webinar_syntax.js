const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// The problematic line is:
// previewHtml = '<div ... onclick="window.open(\\''+r.link+'\\', \\'_blank\\')">'
// We want it to be:
// previewHtml = '<div ... onclick="window.open(\''+r.link+'\', \'_blank\')">'
// or better yet, using double quotes for the JS function arguments:
// previewHtml = '<div ... onclick="window.open(&quot;'+r.link+'&quot;, &quot;_blank&quot;)">'

const target = `onclick="window.open(\\\\\\''+r.link+'\\\\\\', \\\\\\'_blank\\\\\\')"`; 
// Wait, my previous patch wrote: onclick="window.open(\\\\''+r.link+'\\\\', \\\\'_blank\\\\')"
// (The number of backslashes is confusing because of the write_to_file vs h.replace)

// Let's just catch the pattern in the file and fix it.
const re = /onclick=\"window\.open\(\\\\{1,}\'\+r\.link\+\\\\{1,}\',\s*\\\\{1,}\'_blank\\\\{1,}\'\)\"/;
if (re.test(h)) {
    h = h.replace(re, 'onclick="window.open(&quot;\'+r.link+\'&quot;, &quot;_blank&quot;)"');
    console.log('Fixed webinar onclick escaping');
} else {
    // If it didn't have as many backslashes
    const re2 = /onclick=\"window\.open\(\\\'?\'+r\.link\+\\\'?\',\s*\\\'?\'_blank\\\'?\'\)\"/;
    h = h.replace(re2, 'onclick="window.open(&quot;\'+r.link+\'&quot;, &quot;_blank&quot;)"');
    console.log('Fixed webinar onclick escaping (regex 2)');
}

fs.writeFileSync('Index_original.html', h);
console.log('Done.');
