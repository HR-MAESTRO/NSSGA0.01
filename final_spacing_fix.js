const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Add literal spacing before the Federal Aid section
const spacingFix = '<div style="height: 60px; clear: both;"></div>';
if (!h.includes('height: 60px; clear: both;')) {
    h = h.replace('<h4>Federal-Aid Highway & Transit Investment</h4>', spacingFix + '\n        <h4>Federal-Aid Highway & Transit Investment</h4>');
}

// 2. Adjust chart logic for tighter grouping
const groupingRefinement = `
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
            
            chartData.addRow([String(y), ho, hs, '$'+(ho+hs).toFixed(1)+'B', null, null, null]);
            chartData.addRow(['', null, null, null, to, ts, '$'+(to+ts).toFixed(1)+'B']);
        });

        const options = {
            isStacked: true,
            chartArea: { width: '85%', height: '70%', bottom: 100, left: 80 },
            colors: ['#002D62', '#4d75a1', '#C8102E', '#d65163'],
            vAxis: { title: 'Billion USD' },
            legend: { position: 'bottom' },
            bar: { groupWidth: '95%' }, // Tighter grouping clusters them together
            annotations: { alwaysOutside: true, textStyle: { fontSize: 9, bold: true } }
        };
        new google.visualization.ColumnChart(document.getElementById('chart_iija_federal_aid')).draw(chartData, options);
    }
`;

// Replace the function
const funcStart = h.indexOf('function drawIIJAFederalAid');
const funcEnd = h.indexOf('let iijaMap;');
if (funcStart !== -1 && funcEnd !== -1) {
    h = h.substring(0, funcStart) + groupingRefinement + '\n\n    ' + h.substring(funcEnd);
    fs.writeFileSync('Index_original.html', h);
    console.log('Final spacing and grouping applied.');
}
