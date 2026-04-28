const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Force the spacing in the HTML for the Federal-Aid card
h = h.replace('id="chart_iija_federal_aid"', 'style="margin-top: 40px;" id="chart_iija_federal_aid"');

// 2. Update the JS Logic for Grouped-Stacking
const groupedStackLogic = `
    function drawIIJAFederalAid(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_fed_footer', data);
        const years = [...new Set(data.map(r => r.Year))].filter(Boolean).sort();
        
        // Sequential Row Hack for Grouped Stacks
        // Header needs to include the two stacks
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
            
            // Push two separate rows for the same Year to get two side-by-side bars
            // First Row: Highway Values, Transit Null
            chartData.addRow([String(y), ho, hs, '$'+(ho+hs).toFixed(1)+'B', null, null, null]);
            // Second Row: Year empty string (to group), Highway Null, Transit Values
            chartData.addRow(['', null, null, null, to, ts, '$'+(to+ts).toFixed(1)+'B']);
        });

        const options = {
            isStacked: true,
            chartArea: { width: '85%', height: '70%', bottom: 100 },
            colors: ['#002D62', '#4d75a1', '#C8102E', '#d65163'],
            vAxis: { title: 'Billion USD', gridlines: {count: 5} },
            legend: { position: 'bottom' },
            bar: { groupWidth: '85%' },
            annotations: { alwaysOutside: true, textStyle: { fontSize: 10, bold: true } }
        };
        new google.visualization.ColumnChart(document.getElementById('chart_iija_federal_aid')).draw(chartData, options);
    }
`;

// Replace the function
const start = h.indexOf('function drawIIJAFederalAid');
const end = h.indexOf('var iijaMap;'); // or next function
const next = h.indexOf('function initIIJAStateMap');

if (start !== -1 && next !== -1) {
    h = h.substring(0, start) + groupedStackLogic + '\n\n    ' + h.substring(next);
    fs.writeFileSync('Index_original.html', h);
    console.log('Grouped-Stack Logic Applied.');
}
