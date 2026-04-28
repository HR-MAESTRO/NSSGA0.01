const fs = require('fs');
let content = fs.readFileSync('Index_original.html', 'utf8');

const missingFunctions = `
    function drawIIJASurface(data) {
        if (!data || data.length === 0) return;
        const chartData = [['Program', 'Funding']];
        data.forEach(r => chartData.push([r.Program, parseFloat(r['Funding (Billions)'])]));
        const options = { chartArea: { width: '80%', height: '70%' }, colors: ['#8A2C14'], legend: 'none', hAxis: { title: 'Billion USD' } };
        new google.visualization.BarChart(document.getElementById('chart_iija_surface')).draw(google.visualization.arrayToDataTable(chartData), options);
    }

    function drawIIJAMechanism(data) {
        if (!data || data.length === 0) return;
        const chartData = [['Mechanism', 'Funding']];
        data.forEach(r => chartData.push([r['Funding Mechanism'], parseFloat(r['Funding (Billions)'])]));
        const options = { pieHole: 0.4, chartArea: { width: '90%', height: '80%' }, colors: ['#444', '#002D62', '#8A2C14'] };
        new google.visualization.PieChart(document.getElementById('chart_iija_mechanism')).draw(google.visualization.arrayToDataTable(chartData), options);
    }
`;

// Insert them after drawIIJAFunding
const marker = 'new google.visualization.PieChart(document.getElementById(\'chart_iija_funding\')).draw(google.visualization.arrayToDataTable(chartData), options);\n    }';
if (content.includes(marker)) {
    content = content.replace(marker, marker + missingFunctions);
    fs.writeFileSync('Index_original.html', content);
    console.log('Missing functions restored.');
} else {
    // Try simpler marker
    const marker2 = 'drawIIJAFunding(data) {'; 
    // This is riskier, let's just find the end of that function.
    const re = /function drawIIJAFunding\(data\) \{[\s\S]*?\n\s*\}/;
    const match = content.match(re);
    if (match) {
        content = content.replace(match[0], match[0] + missingFunctions);
        fs.writeFileSync('Index_original.html', content);
        console.log('Missing functions restored (regex).');
    } else {
        console.error('Marker not found!');
    }
}
