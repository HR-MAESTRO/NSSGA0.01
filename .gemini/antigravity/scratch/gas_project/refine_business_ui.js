const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Update the CSS for better spacing at the bottom
h = h.replace('.dash-header {', '.dash-header { padding-top: 10px;');
h = h.replace('margin-bottom: 20px; }', 'margin-bottom: 40px; }');

// 2. High-Contrast Palette
const distinctPalette = "['#002D62', '#8A2C14', '#EAAA00', '#007C92', '#53565A', '#E35205', '#24135F']";

// 3. Update drawDOTSpendingChart
const newSpending = `
    function drawDOTSpendingChart(data) {
        if (!data || data.length === 0) return;
        const chartData = [['Category', 'Percent']];
        data.forEach(r => chartData.push([r.Category, parseFloat(r.Percent)]));
        const options = {
            chartArea: { width: '90%', height: '80%' },
            pieHole: 0.4,
            colors: ${distinctPalette},
            legend: { position: 'right', textStyle: { fontSize: 11 } }
        };
        new google.visualization.PieChart(document.getElementById('chart_dot_spending')).draw(google.visualization.arrayToDataTable(chartData), options);
    }`;

// 4. Update drawConstructionActivityChart (Bar/Column with side-by-side and values)
const newConstruction = `
    function drawConstructionActivityChart(data) {
        if (!data || data.length === 0) return;
        const years = [...new Set(data.map(r => r.Year))].sort();
        const cats = [...new Set(data.map(r => r.Category))];
        
        // Header: ['Year', 'Cat1', {role:'annotation'}, 'Cat2', {role:'annotation'}...]
        const header = ['Year'];
        cats.forEach(c => {
            header.push(c);
            header.push({ role: 'annotation' });
        });
        
        const rows = [header];
        years.forEach(y => {
            const row = [String(y)];
            cats.forEach(c => {
                const item = data.find(r => r.Year === y && r.Category === c);
                const val = item ? parseFloat(item['Amount (Billions)']) : 0;
                row.push(val);
                row.push(val > 0 ? val.toFixed(1) : '');
            });
            rows.push(row);
        });

        const options = {
            chartArea: { width: '85%', height: '70%' },
            legend: { position: 'top', textStyle: { fontSize: 11 } },
            vAxis: { title: 'Billion USD' },
            colors: ${distinctPalette},
            annotations: { alwaysOutside: false, textStyle: { fontSize: 10, bold: true } },
            bar: { groupWidth: '75%' }
        };
        new google.visualization.ColumnChart(document.getElementById('chart_construction_activity')).draw(google.visualization.arrayToDataTable(rows), options);
    }`;

// 5. Update drawIIJAFunding colors
const newIIJAFunding = `
    function drawIIJAFunding(data) {
        if (!data || data.length === 0) return;
        const chartData = [['Category', 'Funding']];
        data.forEach(r => chartData.push([r.Category, parseFloat(r['Funding (Billions)'])]));
        const options = { pieHole: 0.4, chartArea: { width: '90%', height: '80%' }, legend: { position: 'right' }, colors: ${distinctPalette} };
        new google.visualization.PieChart(document.getElementById('chart_iija_funding')).draw(google.visualization.arrayToDataTable(chartData), options);
    }`;

// 6. Update drawIIJAFederalAid (Grouped by Year, colored by Program)
const newIIJAFedAid = `
    function drawIIJAFederalAid(data) {
        if (!data || data.length === 0) return;
        const years = [...new Set(data.map(r => r.Year))].sort();
        const progs = [...new Set(data.map(r => r.Programs))];
        
        const header = ['Year'];
        progs.forEach(p => {
            header.push(p + ' (Obligation)');
            header.push(p + ' (Supplemental)');
        });

        const rows = [header];
        years.forEach(y => {
            const row = [String(y)];
            progs.forEach(p => {
                const item = data.find(r => r.Year === y && r.Programs === p);
                row.push(item ? parseFloat(item['IIJA Obligation Limit (Billions)']) : 0);
                row.push(item ? parseFloat(item['Supplemental Investment']) : 0);
            });
            rows.push(row);
        });

        const options = {
            isStacked: true,
            chartArea: { width: '80%', height: '70%' },
            legend: { position: 'bottom', textStyle: { fontSize: 10 } },
            colors: ['#002D62', '#1a3a5f', '#8A2C14', '#a14731'], // Alternate dark/light for highway/transit
            vAxis: { title: 'Billion USD' },
            hAxis: { title: 'Fiscal Year' }
        };
        new google.visualization.ColumnChart(document.getElementById('chart_iija_federal_aid')).draw(google.visualization.arrayToDataTable(rows), options);
    }`;

// Surgical replacement of the whole functions
function replaceFn(content, name, newBody) {
    const re = new RegExp(`function ${name}\\s*\\(data\\)\\s*{[\\s\\S]*?}`, 'g');
    return content.replace(re, newBody);
}

h = replaceFn(h, 'drawDOTSpendingChart', newSpending);
h = replaceFn(h, 'drawConstructionActivityChart', newConstruction);
h = replaceFn(h, 'drawIIJAFunding', newIIJAFunding);
h = replaceFn(h, 'drawIIJAFederalAid', newIIJAFedAid);

// Increase margin for IIJA containers
h = h.replace('id="iija_overview_section">', 'id="iija_overview_section" style="padding-bottom: 80px;">');

fs.writeFileSync('Index_original.html', h);
console.log('UI refinement complete.');
