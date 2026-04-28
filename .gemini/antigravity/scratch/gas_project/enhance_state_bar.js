const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

const enhancedStateBarLogic = `
    function updateIIJAStateBar(stateName) {
        const years = ['FY 2026', 'FY 2025', 'FY 2024', 'FY 2023', 'FY 2022', 'FY 2021']; 
        const chartData = [['Year', 'Million USD', {role: 'style'}, {role: 'annotation'}]];
        
        let iijaSum = 0;
        const iijaYears = ['FY 2026', 'FY 2025', 'FY 2024', 'FY 2023', 'FY 2022'];

        if (stateName === 'US Total') {
            years.forEach(yr => { 
                const sum = iijaStateData.reduce((acc, row) => acc + (parseFloat(String(row[yr]).replace(/[$,\\s]/g, '')) || 0), 0);
                if (iijaYears.includes(yr)) iijaSum += sum;
                
                // Color Code: Deep Navy for IIJA years, Grey for Baseline
                const barStyle = iijaYears.includes(yr) ? '#002D62' : '#b2c1d1';
                chartData.addRow([yr, sum, barStyle, Math.round(sum).toLocaleString()]); 
            });
        } else {
            const row = iijaStateData.find(r => String(r.State).trim().toLowerCase() === String(stateName).trim().toLowerCase());
            years.forEach(yr => {
                const val = row ? (parseFloat(String(row[yr]).replace(/[$,\\s]/g, '')) || 0) : 0;
                if (iijaYears.includes(yr)) iijaSum += val;
                
                const barStyle = iijaYears.includes(yr) ? '#C8102E' : '#b2c1d1'; // Red highlight for states
                chartData.addRow([yr, val, barStyle, Math.round(val).toLocaleString()]);
            });
        }

        // Update Title with formatted total (Convert to Billion if large)
        let totalDisplay = "";
        if (iijaSum > 1000) {
            totalDisplay = ' | Total IIJA = $' + (iijaSum / 1000).toFixed(2) + ' B';
        } else {
            totalDisplay = ' | Total IIJA = $' + Math.round(iijaSum).toLocaleString() + ' M';
        }
        document.getElementById('iija_bar_title').innerHTML = stateName + ': Funding Breakdown <span style="color:#8A2C14; font-weight:bold; font-size:14px; margin-left:10px;">' + totalDisplay + '</span>';

        const options = { 
            chartArea: { width: '65%', height: '80%', left: 80, bottom: 65 }, 
            hAxis: { title: 'Million USD', gridlines: { color: '#eee' } }, 
            legend: 'none',
            annotations: { alwaysOutside: true, textStyle: { fontSize: 11, bold: true } }
        };
        new google.visualization.BarChart(document.getElementById('chart_iija_state_bar')).draw(chartData, options);
    }
`;

// Replace the function
const start = h.indexOf('function updateIIJAStateBar');
const end = h.indexOf('function drawIIJAFederalAid'); // Previous function... wait.
// In the current file, updateIIJAStateBar is at the end.
const endFile = h.lastIndexOf('</script>');

if (start !== -1 && endFile !== -1) {
    h = h.substring(0, start) + enhancedStateBarLogic + '\n    ' + h.substring(endFile);
    fs.writeFileSync('Index_original.html', h);
    console.log('State bar chart enhanced with IIJA highlights.');
}
