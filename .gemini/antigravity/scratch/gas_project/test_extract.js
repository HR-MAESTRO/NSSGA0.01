const fs = require('fs');
const rawHtml = fs.readFileSync('Index_original.html', 'utf8');

const scriptMatches = [...rawHtml.matchAll(/<script[\s\S]*?<\/script>/gi)];
let cleanHtml = rawHtml;
scriptMatches.reverse().forEach(m => {
    cleanHtml = cleanHtml.substring(0, m.index) + cleanHtml.substring(m.index + m[0].length);
});

function extractById(id, tag) {
    const startStr = `id="${id}"`;
    const startIdx = cleanHtml.indexOf(startStr);
    if (startIdx === -1) {
        return 'NOT FOUND';
    }
    const tagStartIdx = cleanHtml.lastIndexOf(`<${tag}`, startIdx);
    let depth = 1;
    let p = cleanHtml.indexOf('>', tagStartIdx) + 1;
    while (depth > 0 && p < cleanHtml.length) {
        const nextOpen = cleanHtml.indexOf(`<${tag}`, p);
        const nextClose = cleanHtml.indexOf(`</${tag}>`, p);
        if (nextClose === -1) break;
        if (nextOpen !== -1 && nextOpen < nextClose) {
            depth++;
            p = nextOpen + 1;
        } else {
            depth--;
            p = nextClose + 1;
        }
    }
    const endPos = p + tag.length + 2; 
    return cleanHtml.substring(tagStartIdx, endPos);
}

const content = extractById('IndustryOccupationsTab', 'div');
console.log('IndustryOccupationsTab length:', content.length);
if (content.includes('RBAFTab')) {
    console.log('ERROR: RBAFTab is INSIDE IndustryOccupationsTab extraction!');
} else {
    console.log('IndustryOccupationsTab extraction looks clean.');
}

