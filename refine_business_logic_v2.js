const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

const distinctPalette = "['#002D62', '#C8102E', '#EAAA00', '#007C92', '#53565A', '#E35205', '#24135F']";

const jsLogic = `
    // --- STATE & LOCAL / IIJA LOGIC ---
    function loadStateLocalData() {
        console.log("Loading State & Local data...");
        google.script.run.withSuccessHandler(drawDOTBudgetChart).getStateDOTBudget();
        google.script.run.withSuccessHandler(drawDOTSpendingChart).getStateDOTSpending();
        google.script.run.withSuccessHandler(drawConstructionActivityChart).getConstructionActivity();
    }

    function setFootnote(id, data) {
        const el = document.getElementById(id);
        if (!el || !data || data.length === 0) return;
        const sub = data[0]; 
        let text = "";
        if (sub.Source) text += "<strong>Source:</strong> " + sub.Source;
        if (sub.Footnote) text += (text ? " | " : "") + "<strong>Note:</strong> " + sub.Footnote;
        if (sub.Footnotes) text += (text ? " | " : "") + "<strong>Note:</strong> " + sub.Footnotes;
        el.innerHTML = text;
    }

    function drawDOTBudgetChart(data) {
        if (!data || data.length === 0) return;
        setFootnote('dot_budget_footer', data);
        const chartData = [['Year', 'Budget Authority', 'Highway & Bridge Capital']];
        data.forEach(r => { if(r.Year) chartData.push([String(r.Year), parseFloat(r['Budget Authority (Billions)']), parseFloat(r['Highway & Bridge Capital (Billions)'])]); });
        const options = { chartArea: { width: '85%', height: '70%' }, legend: { position: 'top' }, colors: ['#002D62', '#C8102E'], vAxis: { title: 'Billion USD' } };
        new google.visualization.ColumnChart(document.getElementById('chart_dot_budget')).draw(google.visualization.arrayToDataTable(chartData), options);
    }

    function drawDOTSpendingChart(data) {
        if (!data || data.length === 0) return;
        setFootnote('dot_spending_footer', data);
        const chartData = [['Category', 'Percent']];
        data.forEach(r => { if(r.Category) chartData.push([r.Category, parseFloat(r.Percent)]); });
        const options = { chartArea: { width: '90%', height: '80%' }, pieHole: 0.4, colors: ${distinctPalette}, legend: { position: 'right' } };
        new google.visualization.PieChart(document.getElementById('chart_dot_spending')).draw(google.visualization.arrayToDataTable(chartData), options);
    }

    function drawConstructionActivityChart(data) {
        if (!data || data.length === 0) return;
        setFootnote('construction_footer', data);
        const years = [...new Set(data.map(r => r.Year))].filter(Boolean).sort();
        const cats = [...new Set(data.map(r => r.Category))].filter(Boolean);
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

        const options = { chartArea: { width: '85%', height: '70%' }, legend: { position: 'top' }, colors: ${distinctPalette}, vAxis: { title: 'Billion USD' }, annotations: { alwaysOutside: false } };
        new google.visualization.ColumnChart(document.getElementById('chart_construction_activity')).draw(google.visualization.arrayToDataTable(rows), options);
    }

    function loadIIJAData() {
        google.script.run.withSuccessHandler(drawIIJAFunding).getIIJAFundingBreakdown();
        google.script.run.withSuccessHandler(drawIIJASurface).getIIJASurfaceBreakdown();
        google.script.run.withSuccessHandler(drawIIJAMechanism).getIIJAHighwayFunding();
        google.script.run.withSuccessHandler(drawIIJAFederalAid).getIIJAFederalAid();
        initIIJAStateMap(); 
    }

    function drawIIJAFunding(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_funding_footer', data);
        // Sort High to Low
        data.sort((a,b) => parseFloat(b['Funding (Billions)']) - parseFloat(a['Funding (Billions)']));
        
        const chartData = [['Category', 'Funding']];
        data.forEach(r => { if(r.Category) chartData.push([r.Category, parseFloat(r['Funding (Billions)'])]); });
        
        const options = { 
            pieHole: 0.4, 
            chartArea: { width: '90%', height: '80%' }, 
            colors: ${distinctPalette},
            legend: { position: 'right', alignment: 'center' },
            tooltip: { text: 'value' },
            pieSliceText: 'none'
        };
        const view = google.visualization.arrayToDataTable(chartData);
        var formatter = new google.visualization.NumberFormat({prefix: '$', suffix: 'B'});
        formatter.format(view, 1);
        new google.visualization.PieChart(document.getElementById('chart_iija_funding')).draw(view, options);
    }

    function drawIIJASurface(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_surface_footer', data);
        data.sort((a,b) => parseFloat(b['Funding (Billions)']) - parseFloat(a['Funding (Billions)']));
        const chartData = [['Program', 'Funding']];
        data.forEach(r => { if(r.Program) chartData.push([r.Program, parseFloat(r['Funding (Billions)'])]); });
        const options = { chartArea: { width: '70%', height: '70%' }, colors: ['#C8102E'], legend: 'none', hAxis: { title: 'Billion USD' } };
        new google.visualization.BarChart(document.getElementById('chart_iija_surface')).draw(google.visualization.arrayToDataTable(chartData), options);
    }

    function drawIIJAMechanism(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_mechanism_footer', data);
        const chartData = [['Mechanism', 'Funding']];
        data.forEach(r => { if(r['Funding Mechanism']) chartData.push([r['Funding Mechanism'], parseFloat(r['Funding (Billions)'])]); });
        const options = { pieHole: 0.4, chartArea: { width: '90%', height: '80%' }, colors: ['#53565A', '#002D62', '#C8102E'] };
        new google.visualization.PieChart(document.getElementById('chart_iija_mechanism')).draw(google.visualization.arrayToDataTable(chartData), options);
    }

    function drawIIJAFederalAid(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_fed_footer', data);
        const years = [...new Set(data.map(r => r.Year))].filter(Boolean).sort();
        const progs = [...new Set(data.map(r => r.Programs))].filter(Boolean);
        
        const header = ['Year'];
        progs.forEach(p => { header.push(p + ' (Oblig.)'); header.push(p + ' (Suppl.)'); });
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
        const options = { isStacked: false, chartArea: { width: '80%', height: '70%', bottom: 100 }, legend: { position: 'bottom' }, colors: ['#002D62', '#EAAA00', '#C8102E', '#007C92'], vAxis: { title: 'Billion USD' } };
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
            setFootnote('iija_state_bar_footer', data);
            fetch('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json')
                .then(res => res.json())
                .then(geojson => {
                    const geo = L.geoJson(geojson, {
                        style: function(feature) {
                            const stateRow = data.find(r => String(r.State).trim() === String(feature.properties.name).trim());
                            const val = stateRow ? parseFloat(stateRow['IIJA Total (FY 2022-2026)']) : 0;
                            return { fillOpacity: 0.8, weight: 1.5, color: '#fff', fillColor: getIIJAColor(val) };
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
        return d > 12000 ? '#002D62' : d > 8000 ? '#0d3a71' : d > 5000 ? '#1a4780' : d > 2000 ? '#33629e' : '#8db3e2';
    }

    function updateIIJAStateBar(stateName) {
        document.getElementById('iija_bar_title').innerText = stateName + ': Funding Breakdown';
        const years = ['FY 2026', 'FY 2025', 'FY 2024', 'FY 2023', 'FY 2022', 'FY 2021']; 
        const chartData = [['Year', 'Million USD', {role: 'style'}, {role: 'annotation'}]];
        
        if (stateName === 'US Total') {
            years.forEach(yr => { 
                const sum = iijaStateData.reduce((acc, row) => acc + (parseFloat(row[yr]) || 0), 0);
                chartData.push([yr, sum, '#002D62', sum.toLocaleString()]); 
            });
        } else {
            const row = iijaStateData.find(r => String(r.State).trim() === String(stateName).trim());
            years.forEach(yr => {
                const val = row ? parseFloat(row[yr]) : 0;
                chartData.push([yr, val, '#C8102E', val.toLocaleString()]);
            });
        }
        const options = { 
            chartArea: { width: '70%', height: '80%', left: 80, bottom: 50 }, 
            hAxis: { title: 'Million USD', gridlines: { color: '#eee' } }, 
            legend: 'none',
            annotations: { alwaysOutside: true }
        };
        new google.visualization.BarChart(document.getElementById('chart_iija_state_bar')).draw(google.visualization.arrayToDataTable(chartData), options);
    }
`;

const startMarker = '// --- STATE & LOCAL / IIJA LOGIC ---';
const endMarker = '  </script>';
const sIdx = h.indexOf(startMarker);
const eIdx = h.lastIndexOf(endMarker);

if (sIdx !== -1 && eIdx !== -1) {
    h = h.substring(0, sIdx) + jsLogic + '\n' + h.substring(eIdx);
    fs.writeFileSync('Index_original.html', h);
    console.log('JS logic refined and injected.');
}
