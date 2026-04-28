const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Remove the leaked code at the top
h = h.replace(/const max = Math.max\(\.\.\.data.map\(r => parseFloat\(r\["IIJA Total"\]\)\s*\|\|\s*0\),\s*1000\);/g, '');
h = h.replace(/const val = row \? \(parseFloat\(row\["IIJA Total"\]\) \|\| 0\) : 0;/g, '');

// 2. Fix the Federal-Aid logic (vertical compression and 0.0B labels)
const fixedFedAid = `
    function drawIIJAFederalAid(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_fed_footer', data);
        const years = [...new Set(data.map(r => r.Year))].filter(Boolean).sort();
        
        const chartData = new google.visualization.DataTable();
        chartData.addColumn('string', 'Year');
        chartData.addColumn('number', 'Highway Oblig');
        chartData.addColumn('number', 'Highway Suppl');
        chartData.addColumn({type:'string', role:'annotation'});
        chartData.addColumn('number', 'Transit Oblig');
        chartData.addColumn('number', 'Transit Suppl');
        chartData.addColumn({type:'string', role:'annotation'});

        years.forEach(y => {
            const h = data.find(r => r.Year === y && String(r.Programs).includes('Highway')) || {};
            const t = data.find(r => r.Year === y && String(r.Programs).includes('Transit')) || {};
            
            const ho = parseFloat(h['IIJA Obligation Limit (Billions)']) || 0;
            const hs = parseFloat(h['Supplemental Investment']) || 0;
            const to = parseFloat(t['IIJA Obligation Limit (Billions)']) || 0;
            const ts = parseFloat(t['Supplemental Investment']) || 0;
            
            const hTotal = ho + hs;
            const tTotal = to + ts;

            // Sequential rows for grouped-stacking. 
            // Only add annotation if total > 0.
            chartData.addRow([String(y), ho, hs, (hTotal > 0 ? '$'+hTotal.toFixed(1)+'B' : ''), null, null, null]);
            chartData.addRow(['', null, null, null, to, ts, (tTotal > 0 ? '$'+tTotal.toFixed(1)+'B' : '')]);
        });

        const options = {
            isStacked: true,
            height: 500, // Fixed height to prevent vertical compression
            chartArea: { width: '85%', height: '70%', bottom: 100, left: 100 },
            colors: ['#002D62', '#4d75a1', '#C8102E', '#d65163'],
            vAxis: { title: 'Billion USD' },
            legend: { position: 'bottom' },
            bar: { groupWidth: '98%' }, // Maximized width to remove gaps
            annotations: { alwaysOutside: true, textStyle: { fontSize: 10, bold: true } }
        };
        new google.visualization.ColumnChart(document.getElementById('chart_iija_federal_aid')).draw(chartData, options);
    }
`;

// 3. Ensure Grant Tab is separated
// We'll look for where GrantProgramsTab starts and make sure the previous div is closed
if (h.includes('<div id="GrantProgramsTab"')) {
    const parts = h.split('<div id="GrantProgramsTab"');
    if (!parts[0].trim().endsWith('</div>')) {
        h = parts[0] + '\n</div>\n\n<div id="GrantProgramsTab"' + parts[1];
    }
}

// Replace the function
const start = h.indexOf('function drawIIJAFederalAid');
const next = h.indexOf('function initIIJAStateMap');
if (start !== -1 && next !== -1) {
    h = h.substring(0, start) + fixedFedAid + '\n\n    ' + h.substring(next);
}

fs.writeFileSync('Index_original.html', h);
console.log('Final structure and logic cleanup complete.');
