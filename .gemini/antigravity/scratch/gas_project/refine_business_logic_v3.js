const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Spacing fix in CSS
h = h.replace('.dash-card {', '.dash-card { margin-top: 25px; ');

const jsLogic = `
    // --- REFINED DASHBOARD LOGIC ---
    function loadStateLocalData() {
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
        const header = ['Year', 'Budget Authority', {role:'annotation'}, 'Highway & Bridge Capital', {role:'annotation'}];
        const rows = [header];
        data.forEach(r => { 
            if(r.Year) {
                const b = parseFloat(r['Budget Authority (Billions)']);
                const c = parseFloat(r['Highway & Bridge Capital (Billions)']);
                rows.push([String(r.Year), b, b.toFixed(1), c, c.toFixed(1)]); 
            }
        });
        const options = { 
            chartArea: { width: '85%', height: '70%', bottom: 60 }, 
            legend: { position: 'top' }, 
            colors: ['#002D62', '#C8102E'], 
            vAxis: { title: 'Billion USD' },
            annotations: { textStyle: { fontSize: 10, bold: true } }
        };
        new google.visualization.ColumnChart(document.getElementById('chart_dot_budget')).draw(google.visualization.arrayToDataTable(rows), options);
    }

    function drawDOTSpendingChart(data) {
        if (!data || data.length === 0) return;
        setFootnote('dot_spending_footer', data);
        const chartData = [['Category', 'Percent']];
        data.forEach(r => { if(r.Category) chartData.push([r.Category, parseFloat(r.Percent)]); });
        const options = { 
            chartArea: { width: '90%', height: '80%' }, 
            pieHole: 0.4, 
            colors: ['#002D62', '#C8102E', '#EAAA00', '#007C92', '#53565A', '#E35205', '#24135F'], 
            legend: { position: 'right' },
            pieSliceText: 'percentage'
        };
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
        const options = { 
            pieHole: 0.4, 
            chartArea: { width: '90%', height: '80%' }, 
            colors: ['#002D62', '#C8102E', '#EAAA00', '#007C92', '#53565A', '#E35205', '#24135F'],
            legend: { position: 'right' },
            pieSliceText: 'percentage',
            tooltip: { text: 'value' }
        };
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
        data.forEach(r => { 
            if(r.Program) {
                const val = parseFloat(r['Funding (Billions)']);
                rows.push([r.Program, val, '$'+val.toFixed(0)+'B']);
            }
        });
        const options = { chartArea: { width: '70%', height: '70%' }, colors: ['#C8102E'], legend: 'none', hAxis: { title: 'Billion USD' }, annotations: { alwaysOutside: true } };
        new google.visualization.BarChart(document.getElementById('chart_iija_surface')).draw(google.visualization.arrayToDataTable(rows), options);
    }

    function drawIIJAMechanism(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_mechanism_footer', data);
        const chartData = [['Mechanism', 'Funding']];
        data.forEach(r => { if(r['Funding Mechanism']) chartData.push([r['Funding Mechanism'], parseFloat(r['Funding (Billions)'])]); });
        const options = { 
            pieHole: 0.4, 
            chartArea: { width: '90%', height: '80%' }, 
            colors: ['#53565A', '#002D62', '#C8102E'],
            pieSliceText: 'percentage'
        };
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
        
        // Grouped (side-by-side) Stacked Chart Hack
        const header = ['Year'];
        progs.forEach(p => { 
            header.push(p + ' (Oblig.)'); 
            header.push(p + ' (Suppl.)'); 
            header.push({role: 'annotation'}); // To show total per stacked bar
        });

        const rows = [header];
        years.forEach(y => {
            const row = [String(y)];
            progs.forEach(p => {
                const item = data.find(r => r.Year === y && r.Programs === p);
                const oblig = item ? parseFloat(item['IIJA Obligation Limit (Billions)']) : 0;
                const suppl = item ? parseFloat(item['Supplemental Investment']) : 0;
                row.push(oblig);
                row.push(suppl);
                const total = oblig + suppl;
                row.push(total > 0 ? '$'+total.toFixed(1)+'B' : '');
            });
            rows.push(row);
        });

        const options = { 
            isStacked: true, 
            chartArea: { width: '80%', height: '70%', bottom: 100 }, 
            legend: { position: 'bottom' }, 
            colors: ['#002D62', '#335782', '#C8102E', '#d64d60'], // Highway Group (Dark/Light Blue), Transit Group (Dark/Light Red)
            vAxis: { title: 'Billion USD' },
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
            
            // Calculate relative spectrum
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
                            return { fillOpacity: 0.85, weight: 1.5, color: '#fff', fillColor: getRelativeIIJAColor(val, minVal, maxVal) };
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

    function getRelativeIIJAColor(val, min, max) {
        const ratio = (val - min) / (max - min);
        // Dark Blue Spectrum
        return ratio > 0.8 ? '#001a3d' :
               ratio > 0.6 ? '#002D62' :
               ratio > 0.4 ? '#335782' :
               ratio > 0.2 ? '#6682a3' :
                             '#b2c0d1';
    }

    function updateIIJAStateBar(stateName) {
        document.getElementById('iija_bar_title').innerText = stateName + ': Funding (FY 21 - FY 26)';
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
            chartArea: { width: '70%', height: '80%', left: 80, bottom: 60 }, 
            hAxis: { title: 'Million USD', gridlines: { color: '#eee' } }, 
            legend: 'none',
            annotations: { alwaysOutside: true, textStyle: { fontSize: 10 } }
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
