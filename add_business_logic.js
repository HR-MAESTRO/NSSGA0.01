const fs = require('fs');
let content = fs.readFileSync('Index_original.html', 'utf8');

const jsLogic = `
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
        console.log("Loading State & Local data...");
        google.script.run.withSuccessHandler(function(data) {
            drawDOTBudgetChart(data);
        }).getStateDOTBudget();

        google.script.run.withSuccessHandler(function(data) {
            drawDOTSpendingChart(data);
        }).getStateDOTSpending();

        google.script.run.withSuccessHandler(function(data) {
            drawConstructionActivityChart(data);
        }).getConstructionActivity();
    }

    function drawDOTBudgetChart(data) {
        if (!data || data.length === 0) return;
        const chartData = [['Year', 'Budget Authority', 'Highway & Bridge Capital']];
        data.forEach(r => chartData.push([String(r.Year), parseFloat(r['Budget Authority (Billions)']), parseFloat(r['Highway & Bridge Capital (Billions)'])]));
        
        const footer = document.getElementById('dot_budget_footer');
        if (data[0].Source) footer.innerHTML = 'Source: ' + data[0].Source + (data[0].Footnote ? '<br>' + data[0].Footnote : '');

        const options = {
            chartArea: { width: '85%', height: '70%' },
            legend: { position: 'top' },
            colors: ['#002D62', '#8A2C14'],
            vAxis: { title: 'Billion USD', gridlines: { color: '#f3f3f3' } },
            hAxis: { slantedText: true }
        };
        const chart = new google.visualization.ColumnChart(document.getElementById('chart_dot_budget'));
        chart.draw(google.visualization.arrayToDataTable(chartData), options);
    }

    function drawDOTSpendingChart(data) {
        if (!data || data.length === 0) return;
        const chartData = [['Category', 'Percent']];
        data.forEach(r => chartData.push([r.Category, parseFloat(r.Percent)]));

        const footer = document.getElementById('dot_spending_footer');
        if (data[0].Source) footer.innerHTML = 'Source: ' + data[0].Source;

        const options = {
            chartArea: { width: '90%', height: '80%' },
            pieHole: 0.4,
            colors: ['#002D62', '#1a3a5f', '#33527b', '#4d6a97', '#6682b3', '#809acf'],
            legend: { position: 'right', textStyle: { fontSize: 11 } }
        };
        const chart = new google.visualization.PieChart(document.getElementById('chart_dot_spending'));
        chart.draw(google.visualization.arrayToDataTable(chartData), options);
    }

    function drawConstructionActivityChart(data) {
        if (!data || data.length === 0) return;
        // Group by year
        const years = [...new Set(data.map(r => r.Year))].sort();
        const cats = [...new Set(data.map(r => r.Category))];
        const rows = [['Year', ...cats]];
        
        years.forEach(y => {
            const row = [String(y)];
            cats.forEach(c => {
                const item = data.find(r => r.Year === y && r.Category === c);
                row.push(item ? parseFloat(item['Amount (Billions)']) : 0);
            });
            rows.push(row);
        });

        const footer = document.getElementById('construction_footer');
        if (data[0].Source) footer.innerHTML = 'Source: ' + data[0].Source;

        const options = {
            isStacked: true,
            chartArea: { width: '85%', height: '70%' },
            legend: { position: 'top', textStyle: { fontSize: 10 } },
            vAxis: { title: 'Billion USD' },
            colors: ['#002D62', '#8A2C14', '#555']
        };
        const chart = new google.visualization.AreaChart(document.getElementById('chart_construction_activity'));
        chart.draw(google.visualization.arrayToDataTable(rows), options);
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
        const options = { pieHole: 0.4, chartArea: { width: '90%', height: '80%' }, legend: { position: 'right' }, colors: ['#002D62','#0d3a71','#1a4780','#26558f','#33629e','#4070ad'] };
        new google.visualization.PieChart(document.getElementById('chart_iija_funding')).draw(google.visualization.arrayToDataTable(chartData), options);
    }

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

    function drawIIJAFederalAid(data) {
        if (!data || data.length === 0) return;
        const years = [...new Set(data.map(r => r.Year))].sort();
        const progs = [...new Set(data.map(r => r.Programs))];
        const chartData = [['Year']];
        
        // We want: [Year, Prog1 Obligation, Prog1 Supplemental, Prog2 Obligation, Prog2 Supplemental...]
        // But the user asked for "bars for each program next to each other and obligation/supplemental stacked"
        // Google Charts doesn't easily do "grouped AND stacked" in one. 
        // We'll do a Grouped Column Chart where each program has two bars: Obligation and Supplemental.
        
        const finalData = [['Category']];
        data.forEach(r => {
            const label = r.Year + ' ' + r.Programs;
            finalData.push([label, parseFloat(r['IIJA Obligation Limit (Billions)']), parseFloat(r['Supplemental Investment'])]);
        });
        
        const options = {
            isStacked: true,
            chartArea: { width: '85%', height: '70%' },
            legend: { position: 'top' },
            colors: ['#002D62', '#5fb2d9'],
            vAxis: { title: 'Billion USD' }
        };
        new google.visualization.ColumnChart(document.getElementById('chart_iija_federal_aid')).draw(google.visualization.arrayToDataTable([['Label', 'Obligation', 'Supplemental'], ...finalData.slice(1)]), options);
    }

    let iijaMap;
    let iijaStateData;
    function initIIJAStateMap() {
        if (iijaMap) return; 
        console.log("Initializing IIJA State Map");
        iijaMap = L.map('iija_state_map').setView([37.8, -96], 4);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(iijaMap);

        google.script.run.withSuccessHandler(function(data) {
            iijaStateData = data;
            fetch('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json')
                .then(res => res.json())
                .then(geojson => {
                    L.geoJson(geojson, {
                        style: function(feature) {
                            const stateName = feature.properties.name;
                            const stateRow = data.find(r => r.State === stateName);
                            const val = stateRow ? parseFloat(stateRow['IIJA Total (FY 2022-2026)']) : 0;
                            return {
                                fillOpacity: 0.7,
                                weight: 1,
                                opacity: 1,
                                color: 'white',
                                fillColor: getIIJAColor(val)
                            };
                        },
                        onEachFeature: function(feature, layer) {
                            layer.on({
                                click: (e) => {
                                    const stateName = feature.properties.name;
                                    updateIIJAStateBar(stateName);
                                    L.DomEvent.stopPropagation(e);
                                }
                            });
                        }
                    }).addTo(iijaMap);
                    
                    iijaMap.on('click', () => updateIIJAStateBar('US Total'));
                    updateIIJAStateBar('US Total');
                });
        }).getIIJAStateFormula();
    }

    function getIIJAColor(d) {
        return d > 15000 ? '#002D62' :
               d > 10000 ? '#0d3a71' :
               d > 5000  ? '#1a4780' :
               d > 2000  ? '#33629e' :
                           '#8db3e2';
    }

    function updateIIJAStateBar(stateName) {
        document.getElementById('iija_bar_title').innerText = stateName + ': Funding (FY 21 - FY 26)';
        const years = ['FY 2021', 'FY 2022', 'FY 2023', 'FY 2024', 'FY 2025', 'FY 2026'];
        const chartData = [['Year', 'Millions USD']];
        
        if (stateName === 'US Total') {
            years.forEach(yr => {
                const sum = iijaStateData.reduce((acc, row) => acc + (parseFloat(row[yr]) || 0), 0);
                chartData.push([yr, sum]);
            });
        } else {
            const row = iijaStateData.find(r => r.State === stateName);
            years.forEach(yr => chartData.push([yr, row ? parseFloat(row[yr]) : 0]));
        }

        const options = {
            chartArea: { width: '80%', height: '80%' },
            hAxis: { title: 'Millions USD' },
            colors: ['#002D62'],
            legend: 'none'
        };
        new google.visualization.BarChart(document.getElementById('chart_iija_state_bar')).draw(google.visualization.arrayToDataTable(chartData), options);
    }
`;

// Append inside the script block or just before the end
const endMarker = '  </script>';
const lastIdx = content.lastIndexOf(endMarker);
if (lastIdx !== -1) {
    content = content.substring(0, lastIdx) + jsLogic + '\n' + content.substring(lastIdx);
    fs.writeFileSync('Index_original.html', content);
    console.log('JS Logic appended successfully.');
}
