const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Spacing fix: Add padding to the footer and margin to the header
h = h.replace('.dash-footer {', '.dash-footer { padding-bottom: 40px; border-bottom: 1px transparent; ');
h = h.replace('.dash-header {', '.dash-header { margin-top: 20px; ');

const jsLogic = `
    // --- FINAL REFINED DASHBOARD LOGIC ---
    function loadStateLocalData() {
        google.script.run.withSuccessHandler(drawDOTBudgetChart).getStateDOTBudget();
        google.script.run.withSuccessHandler(drawDOTSpendingChart).getStateDOTSpending();
        google.script.run.withSuccessHandler(drawConstructionActivityChart).getConstructionActivity();
    }

    function setFootnote(id, data) {
        const el = document.getElementById(id);
        if (!el || !data || data.length === 0) return;
        // Search for a row that has Source or Footnote
        const sub = data.find(r => r.Source || r.Footnote || r.Footnotes) || data[0]; 
        let text = "";
        if (sub.Source) text += "<strong>Source:</strong> " + sub.Source;
        const note = sub.Footnote || sub.Footnotes;
        if (note) text += (text ? " | " : "") + "<strong>Note:</strong> " + note;
        el.innerHTML = text;
    }

    function drawDOTBudgetChart(data) {
        if (!data || data.length === 0) return;
        setFootnote('dot_budget_footer', data);
        const header = ['Year', 'Budget Authority', {role:'annotation'}, 'Highway & Bridge Capital', {role:'annotation'}];
        const rows = [header];
        data.filter(r => r.Year && !isNaN(r.Year)).forEach(r => { 
            const b = parseFloat(r['Budget Authority (Billions)']);
            const c = parseFloat(r['Highway & Bridge Capital (Billions)']);
            rows.push([String(r.Year), b, b.toFixed(1), c, c.toFixed(1)]); 
        });
        const options = { chartArea: { width: '85%', height: '70%', bottom: 60 }, legend: { position: 'top' }, colors: ['#002D62', '#C8102E'], vAxis: { title: 'Billion USD' }, annotations: { textStyle: { fontSize: 10, bold: true } } };
        new google.visualization.ColumnChart(document.getElementById('chart_dot_budget')).draw(google.visualization.arrayToDataTable(rows), options);
    }

    function drawDOTSpendingChart(data) {
        if (!data || data.length === 0) return;
        setFootnote('dot_spending_footer', data);
        const chartData = [['Category', 'Percent']];
        data.forEach(r => { if(r.Category && r.Percent) chartData.push([r.Category, parseFloat(r.Percent)]); });
        const options = { chartArea: { width: '90%', height: '80%' }, pieHole: 0.4, colors: ['#002D62', '#C8102E', '#EAAA00', '#007C92', '#53565A', '#E35205', '#24135F'], legend: { position: 'right' }, pieSliceText: 'percentage' };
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
        const options = { chartArea: { width: '85%', height: '70%', bottom: 60 }, legend: { position: 'top' }, colors: ['#002D62', '#C8102E', '#EAAA00'], vAxis: { title: 'Billion USD' }, annotations: { alwaysOutside: false } };
        new google.visualization.ColumnChart(document.getElementById('chart_construction_activity')).draw(google.visualization.arrayToDataTable(rows), options);
    }

    function loadIIJAData() {
        console.log("Loading IIJA Overview...");
        google.script.run.withSuccessHandler(drawIIJAFunding).getIIJAFundingBreakdown();
        google.script.run.withSuccessHandler(drawIIJASurface).getIIJASurfaceBreakdown();
        google.script.run.withSuccessHandler(drawIIJAMechanism).getIIJAHighwayFunding();
        google.script.run.withSuccessHandler(drawIIJAFederalAid).getIIJAFederalAid();
        initIIJAStateMap(); 
    }

    function drawIIJAFunding(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_funding_footer', data);
        data.sort((a,b) => parseFloat(b['Funding (Billions)']) - parseFloat(a['Funding (Billions)']));
        const chartData = [['Category', 'Funding']];
        data.forEach(r => { if(r.Category) chartData.push([r.Category, parseFloat(r['Funding (Billions)'])]); });
        const options = { pieHole: 0.4, chartArea: { width: '90%', height: '80%' }, colors: ['#002D62', '#C8102E', '#EAAA00', '#007C92', '#53565A', '#E35205', '#24135F'], legend: { position: 'right' }, pieSliceText: 'percentage', tooltip: { text: 'value' } };
        const view = google.visualization.arrayToDataTable(chartData);
        var formatter = new google.visualization.NumberFormat({prefix: '$', suffix: 'B', fractionDigits: 0});
        formatter.format(view, 1);
        new google.visualization.PieChart(document.getElementById('chart_iija_funding')).draw(view, options);
    }

    function drawIIJASurface(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_surface_footer', data);
        data.sort((a,b) => parseFloat(b['Funding (Billions)']) - parseFloat(a['Funding (Billions)']));
        const header = ['Program', 'Funding', {role:'annotation'}];
        const rows = [header];
        data.forEach(r => { if(r.Program) { const val = parseFloat(r['Funding (Billions)']); rows.push([r.Program, val, '$'+val.toFixed(0)+'B']); } });
        const options = { chartArea: { width: '70%', height: '70%' }, colors: ['#C8102E'], legend: 'none', hAxis: { title: 'Billion USD' }, annotations: { alwaysOutside: true } };
        new google.visualization.BarChart(document.getElementById('chart_iija_surface')).draw(google.visualization.arrayToDataTable(rows), options);
    }

    function drawIIJAMechanism(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_mechanism_footer', data);
        const chartData = [['Mechanism', 'Funding']];
        data.forEach(r => { if(r['Funding Mechanism']) chartData.push([r['Funding Mechanism'], parseFloat(r['Funding (Billions)'])]); });
        const options = { pieHole: 0.4, chartArea: { width: '90%', height: '80%' }, colors: ['#53565A', '#002D62', '#C8102E'], pieSliceText: 'percentage' };
        const view = google.visualization.arrayToDataTable(chartData);
        var formatter = new google.visualization.NumberFormat({prefix: '$', suffix: 'B', fractionDigits: 0});
        formatter.format(view, 1);
        new google.visualization.PieChart(document.getElementById('chart_iija_mechanism')).draw(view, options);
    }

    function drawIIJAFederalAid(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_fed_footer', data);
        const years = [...new Set(data.map(r => r.Year))].filter(Boolean).sort();
        const progs = [...new Set(data.map(r => r.Programs))].filter(Boolean);
        
        // Grouped (Side-by-Side) Stacks:
        // Column Index: [0:Year, 1:H-Oblig, 2:H-Suppl, 3:H-Annot, 4:T-Oblig, 5:T-Suppl, 6:T-Annot]
        const header = ['Year'];
        progs.forEach(p => { header.push(p + ' (Oblig.)'); header.push(p + ' (Suppl.)'); header.push({role: 'annotation'}); });
        
        const rows = [header];
        years.forEach(y => {
            const h_item = data.find(r => r.Year === y && r.Programs.includes('Highway'));
            const t_item = data.find(r => r.Year === y && r.Programs.includes('Transit'));
            
            const h_o = h_item ? parseFloat(h_item['IIJA Obligation Limit (Billions)']) : 0;
            const h_s = h_item ? parseFloat(h_item['Supplemental Investment']) : 0;
            const t_o = t_item ? parseFloat(t_item['IIJA Obligation Limit (Billions)']) : 0;
            const t_s = t_item ? parseFloat(t_item['Supplemental Investment']) : 0;
            
            rows.push([String(y), h_o, h_s, '$'+(h_o+h_s).toFixed(1)+'B', t_o, t_s, '$'+(t_o+t_s).toFixed(1)+'B']);
        });

        const options = { 
            isStacked: true, 
            chartArea: { width: '80%', height: '70%', bottom: 100 }, 
            colors: ['#002D62', '#4d75a1', '#C8102E', '#d65163'], 
            vAxis: { title: 'Billion USD' },
            legend: { position: 'bottom', textStyle: { fontSize: 11 } },
            annotations: { alwaysOutside: true, textStyle: { fontSize: 10, bold: true } }
        };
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
            const values = data.map(r => parseFloat(r['IIJA Total (FY 2022-2026)'])).filter(v => !isNaN(v));
            const maxVal = Math.max(...values);
            const minVal = Math.min(...values);

            fetch('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json')
                .then(res => res.json())
                .then(geojson => {
                    L.geoJson(geojson, {
                        style: function(feature) {
                            const stateRow = data.find(r => String(r.State).trim() === String(feature.properties.name).trim());
                            const val = stateRow ? parseFloat(stateRow['IIJA Total (FY 2022-2026)']) : 0;
                            return { fillOpacity: 0.9, weight: 1.5, color: '#fff', fillColor: getDeepSpectrumColor(val, minVal, maxVal) };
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

    function getDeepSpectrumColor(val, min, max) {
        const ratio = (val - min) / (max - min);
        // Linear Interpolation: Light Grey/Blue -> Presidential Navy
        if (ratio > 0.9) return '#00142e'; 
        if (ratio > 0.7) return '#002D62'; 
        if (ratio > 0.5) return '#1a4373'; 
        if (ratio > 0.3) return '#335985'; 
        if (ratio > 0.15) return '#6682a6'; 
        if (ratio > 0.05) return '#99acc4';
        return '#d1dae6';
    }

    function updateIIJAStateBar(stateName) {
        document.getElementById('iija_bar_title').innerText = stateName + ': Funding Breakdown';
        const years = ['FY 2026', 'FY 2025', 'FY 2024', 'FY 2023', 'FY 2022', 'FY 2021']; 
        const chartData = [['Year', 'Million USD', {role: 'style'}, {role: 'annotation'}]];
        if (stateName === 'US Total') {
            years.forEach(yr => { 
                const sum = iijaStateData.reduce((acc, row) => acc + (parseFloat(row[yr]) || 0), 0);
                chartData.push([yr, sum, '#002D62', Math.round(sum).toLocaleString()]); 
            });
        } else {
            const row = iijaStateData.find(r => String(r.State).trim() === String(stateName).trim());
            years.forEach(yr => {
                const val = row ? parseFloat(row[yr]) : 0;
                chartData.push([yr, val, '#C8102E', Math.round(val).toLocaleString()]);
            });
        }
        const options = { 
            chartArea: { width: '70%', height: '80%', left: 80, bottom: 65 }, 
            hAxis: { title: 'Million USD', gridlines: { color: '#eee' } }, 
            legend: 'none',
            annotations: { alwaysOutside: true, textStyle: { fontSize: 11, bold: true } }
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
    console.log('Final polish injected.');
}
