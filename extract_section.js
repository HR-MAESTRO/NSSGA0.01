const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');

function getSection(id) {
    const start = html.indexOf(`id="${id}"`);
    if (start === -1) return 'NOT FOUND';
    // Find the end of the view-section div
    // A view-section starts with <div id="v-..." class="view-section">
    // and ends with its own </div>
    let depth = 1;
    let p = html.indexOf('>', start) + 1;
    while (depth > 0 && p < html.length) {
        const nextOpen = html.indexOf('<div', p);
        const nextClose = html.indexOf('</div>', p);
        if (nextClose === -1) break;
        if (nextOpen !== -1 && nextOpen < nextClose) {
            depth++;
            p = nextOpen + 1;
        } else {
            depth--;
            p = nextClose + 1;
        }
    }
    return html.substring(start, p + 5);
}

['v-ind-eco', 'v-found-rbaf', 'v-work-occ'].forEach(id => {
    const content = getSection(id);
    console.log(`--- ${id} ---`);
    console.log(`Length: ${content.length}`);
    if (content.includes('id="RBAFTab"')) console.log('CONTAINS RBAFTab');
    if (content.includes('id="IndustryOccupationsTab"')) console.log('CONTAINS IndustryOccupationsTab');
    console.log('Last 100 chars:', content.slice(-100));
});
