const fs = require('fs');
const h = fs.readFileSync('Index_original.html', 'utf8');

const tabs = [
    'NationalTab', 'StateTab', 'ProducersTab', 'MSHAFatalitiesTab', 'EndLifeTab',
    'PCRTab', 'AggAwareEPDTab', 'LCAReportTab', 'InternshipsTab', 
    'IndustryOccupationsTab', 'MiningSchoolsTab', 'RockpacMissionTab',
    'RockpacTrusteesTab', 'RockpacLegTab', 'RockpacFinOverTab', 'RockpacFinDisTab',
    'RockpacCandTab', 'StateLocalTab', 'IIJATab', 'GrantProgramsTab',
    'EconomicImpactTab'
];

tabs.forEach(id => {
    const regex = new RegExp(`<div[^>]*id=["']${id}["'][^>]*>`, 'i');
    const match = h.match(regex);
    if (!match) {
        console.log(`[NOT FOUND] ${id}`);
        return;
    }
    
    const startIdx = match.index;
    const cleanHtml = h; // simplified
    let depth = 1;
    let p = startIdx + match[0].length;
    const tag = 'div';
    const nextTagRegex = new RegExp(`(<${tag}[\\s/>])|(</${tag}>)`, 'gi');
    nextTagRegex.lastIndex = p;
    
    let m;
    let found = false;
    while ((m = nextTagRegex.exec(cleanHtml)) !== null) {
        if (m[1]) {
            if (!m[1].endsWith('/>')) depth++;
        } else if (m[2]) {
            depth--;
        }
        
        if (depth === 0) {
            const content = cleanHtml.substring(startIdx, m.index + m[0].length);
            console.log(`[OK] ${id} - Length: ${content.length}`);
            found = true;
            break;
        }
    }
    if (!found) {
        console.log(`[FAIL] ${id} - No closing tag found!`);
    }
});
