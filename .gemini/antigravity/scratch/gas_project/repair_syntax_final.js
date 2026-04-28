const fs = require('fs');
let content = fs.readFileSync('Index_original.html', 'utf8');

// The regex I used earlier stopped at the first "}" it saw, which was inside the options object.
// I will now replace the mangled functions with a much safer string replacement.

const distinctPalette = "['#002D62', '#8A2C14', '#EAAA00', '#007C92', '#53565A', '#E35205', '#24135F']";

const startMarker = '// --- STATE & LOCAL / IIJA LOGIC ---';
const endMarker = '  </script>';

const cleanLogic = `
    // --- STATE & LOCAL / IIJA LOGIC ---
    function toggleIIJASection(section, btn) {
        document.getElementById('iija_overview_section').style.display = (section === 'overview') ? 'block' : 'none';
        document.getElementById('iija_states_section').style.display = (section === 'states') ? 'block' : 'none';
        
        const btns = btn.parentNode.querySelectorAll('.small-pill-btn');
        btns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        if (section === 'states') {
            setTimeout(initIIJAStateMap, 100);
        } else {
            loadIIJAData(); 
        }
    }

    function loadStateLocalData() {
        google.script.run.withSuccessHandler(drawDOTBudgetChart).getStateDOTBudget();
        google.script.run.withSuccessHandler(drawDOTSpendingChart).getStateDOTSpending();
        google.script.run.withSuccessHandler(drawConstructionActivityChart).getConstructionActivity();
    }

    function drawDOTBudgetChart(data) {
        if (!data || data.length === 0) return;
        const chartData = [['Year', 'Budget Authority', 'Highway & Bridge Capital']];
        data.forEach(r => chartData.push([String(r.Year), parseFloat(r['Budget Authority (Billions)']), parseFloat(r['Highway & Bridge Capital (Billions)'])]));
        const options = { chartArea: { width: '85%', height: '70%' }, legend: { position: 'top' }, colors: ['#002D62', '#8A2C14'], vAxis: { title: 'Billion USD' } };
        new google.visualization.ColumnChart(document.getElementById('chart_dot_budget')).draw(google.visualization.arrayToDataTable(chartData), options);
    }

    function drawDOTSpendingChart(data) {
        if (!data || data.length === 0) return;
        const chartData = [['Category', 'Percent']];
        data.forEach(r => chartData.push([r.Category, parseFloat(r.Percent)]));
        const options = { chartArea: { width: '90%', height: '80%' }, pieHole: 0.4, colors: ${distinctPalette}, legend: { position: 'right' } };
        new google.visualization.PieChart(document.getElementById('chart_dot_spending')).draw(google.visualization.arrayToDataTable(chartData), options);
    }

    function drawConstructionActivityChart(data) {
        if (!data || data.length === 0) return;
        const years = [...new Set(data.map(r => r.Year))].sort();
        const cats = [...new Set(data.map(r => r.Category))];
        const header = ['Year'];
        cats.forEach(c => { header.push(c); header.push({ role: 'annotation' }); });
        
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

        const options = { chartArea: { width: '85%', height: '70%' }, legend: { position: 'top' }, colors: ${distinctPalette}, annotations: { alwaysOutside: false } };
        new google.visualization.ColumnChart(document.getElementById('chart_construction_activity')).draw(google.visualization.arrayToDataTable(rows), options);
    }

    function loadIIJAData() {
        google.script.run.withSuccessHandler(drawIIJAFunding).getIIJAFundingBreakdown();
        google.script.run.withSuccessHandler(drawIIJASurface).getIIJASurfaceBreakdown();
        google.script.run.withSuccessHandler(drawIIJAMechanism).getIIJAHighwayFunding();
        google.script.run.withSuccessHandler(drawIIJAFederalAid).getIIJAFederalAid();
    }

    function drawIIJAFunding(data) {
        if (!data || data.length === 0) return;
        const chartData = [['Category', 'Funding']];
        data.forEach(r => chartData.push([r.Category, parseFloat(r['Funding (Billions)'])]));
        const options = { pieHole: 0.4, chartArea: { width: '90%', height: '80%' }, colors: ${distinctPalette} };
        new google.visualization.PieChart(document.getElementById('chart_iija_funding')).draw(google.visualization.arrayToDataTable(chartData), options);
    }

    function drawIIJAFederalAid(data) {
        if (!data || data.length === 0) return;
        const years = [...new Set(data.map(r => r.Year))].sort();
        const progs = [...new Set(data.map(r => r.Programs))];
        const header = ['Year'];
        progs.forEach(p => { header.push(p + ' (Obligation)'); header.push(p + ' (Supplemental)'); });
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
        const options = { isStacked: true, chartArea: { width: '80%', height: '70%' }, legend: { position: 'bottom' }, colors: ['#002D62', '#1a3a5f', '#8A2C14', '#a14731'], vAxis: { title: 'Billion USD' } };
        new google.visualization.ColumnChart(document.getElementById('chart_iija_federal_aid')).draw(google.visualization.arrayToDataTable(rows), options);
    }

    let iijaMap;
    let iijaStateData;
    function initIIJAStateMap() {
        if (iijaMap) return; 
        iijaMap = L.map('iija_state_map').setView([37.8, -96], 4);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(iijaMap);
        google.script.run.withSuccessHandler(function(data) {
            iijaStateData = data;
            fetch('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json')
                .then(res => res.json())
                .then(geojson => {
                    L.geoJson(geojson, {
                        style: function(feature) {
                            const stateRow = data.find(r => r.State === feature.properties.name);
                            const val = stateRow ? parseFloat(stateRow['IIJA Total (FY 2022-2026)']) : 0;
                            return { fillOpacity: 0.7, weight: 1, color: 'white', fillColor: getIIJAColor(val) };
                        },
                        onEachFeature: function(feature, layer) {
                            layer.on({ click: (e) => { updateIIJAStateBar(feature.properties.name); L.DomEvent.stopPropagation(e); } });
                        }
                    }).addTo(iijaMap);
                    iijaMap.on('click', () => updateIIJAStateBar('US Total'));
                    updateIIJAStateBar('US Total');
                });
        }).getIIJAStateFormula();
    }

    function getIIJAColor(d) {
        return d > 15000 ? '#002D62' : d > 10000 ? '#0d3a71' : d > 5000 ? '#1a4780' : d > 2000 ? '#33629e' : '#8db3e2';
    }

    function updateIIJAStateBar(stateName) {
        document.getElementById('iija_bar_title').innerText = stateName + ': Funding (FY 21 - FY 26)';
        const years = ['FY 2021', 'FY 2022', 'FY 2023', 'FY 2024', 'FY 2025', 'FY 2026'];
        const chartData = [['Year', 'Millions USD']];
        if (stateName === 'US Total') {
            years.forEach(yr => { chartData.push([yr, iijaStateData.reduce((acc, row) => acc + (parseFloat(row[yr]) || 0), 0)]); });
        } else {
            const row = iijaStateData.find(r => r.State === stateName);
            years.forEach(yr => chartData.push([yr, row ? parseFloat(row[yr]) : 0]));
        }
        const options = { chartArea: { width: '80%', height: '80%' }, hAxis: { title: 'Millions USD' }, colors: ['#002D62'], legend: 'none' };
        new google.visualization.BarChart(document.getElementById('chart_iija_state_bar')).draw(google.visualization.arrayToDataTable(chartData), options);
    }
`;

const startIdx = content.indexOf(startMarker);
const endIdx = content.lastIndexOf(endMarker);

if (startIdx !== -1 && endIdx !== -1) {
    const newContent = content.substring(0, startIdx) + cleanLogic + '\n' + content.substring(endIdx);
    fs.writeFileSync('Index_original.html', newContent);
    console.log('Final syntax repair complete.');
} else {
    console.log('Could not find markers for replacement.');
}
