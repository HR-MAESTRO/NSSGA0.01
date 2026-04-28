const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

const groupedSpacerLogic = `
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

        years.forEach((y, index) => {
            const h = data.find(r => r.Year === y && String(r.Programs).includes('Highway')) || {};
            const t = data.find(r => r.Year === y && String(r.Programs).includes('Transit')) || {};
            const ho = parseFloat(h['IIJA Obligation Limit (Billions)']) || 0;
            const hs = parseFloat(h['Supplemental Investment']) || 0;
            const to = parseFloat(t['IIJA Obligation Limit (Billions)']) || 0;
            const ts = parseFloat(t['Supplemental Investment']) || 0;
            
            const hTotal = ho + hs;
            const tTotal = to + ts;

            // Bar 1 of the pair
            chartData.addRow([String(y), ho, hs, (hTotal > 0 ? '$'+hTotal.toFixed(1)+'B' : ''), null, null, null]);
            // Bar 2 of the pair (Touching)
            chartData.addRow(['', null, null, null, to, ts, (tTotal > 0 ? '$'+tTotal.toFixed(1)+'B' : '')]);
            
            // Inject a Spacer Row between years (except after the last year)
            if(index < years.length - 1) {
                chartData.addRow([' ', null, null, null, null, null, null]);
            }
        });

        const options = {
            isStacked: true,
            height: 500,
            chartArea: { width: '85%', height: '70%', bottom: 100, left: 100 },
            colors: ['#002D62', '#4d75a1', '#C8102E', '#d65163'],
            vAxis: { title: 'Billion USD', gridlines: { count: 6 } },
            legend: { position: 'bottom' },
            bar: { groupWidth: '100%' }, // This makes the internal pairs touch
            annotations: { alwaysOutside: true, textStyle: { fontSize: 9, bold: true } }
        };
        new google.visualization.ColumnChart(document.getElementById('chart_iija_federal_aid')).draw(chartData, options);
    }
`;

// Replace the function
const funcStart = h.indexOf('function drawIIJAFederalAid');
const funcEnd = h.indexOf('let iijaMap;');
if (funcStart !== -1 && funcEnd !== -1) {
    h = h.substring(0, funcStart) + groupedSpacerLogic + '\n\n    ' + h.substring(funcEnd);
    fs.writeFileSync('Index_original.html', h);
    console.log('Grouped-Spacer Logic Applied.');
}
