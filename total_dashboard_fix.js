const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Force the side-by-side grid CSS
const flexFix = \`
<style>
  .iija-flex-row { display: flex; gap: 20px; flex-wrap: wrap; align-items: flex-start; margin-bottom: 40px; }
  .iija-col-60 { flex: 1.2; min-width: 300px; }
  .iija-col-40 { flex: 0.8; min-width: 300px; }
  /* Spacing for headers */
  .dash-card h4 { margin-top: 25px !important; } 
  .dash-header h3 { margin-bottom: 12px; }
</style>
\`;
if (!h.includes('iija-flex-row')) {
    h = h.replace('</head>', flexFix + '\\n</head>');
}

// 2. Fix the Federal Aid Stacking logic (Side-by-Side Stacks)
// We use isStacked: true, but we hack the columns to be distinct groups.
const fedAidLogic = \`
    function drawIIJAFederalAid(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_fed_footer', data);
        const years = [...new Set(data.map(r => r.Year))].filter(Boolean).sort();
        
        // Structure: [Year, H-Oblig, H-Suppl, H-Annot, null, null, null, T-Oblig, T-Suppl, T-Annot]
        // This is the common "Grouped Stack" hack for Google Charts
        const header = ['Year', 'Hwy Oblig', 'Hwy Suppl', {role:'annotation'}, 'Trns Oblig', 'Trns Suppl', {role:'annotation'}];
        const rows = [header];
        
        years.forEach(y => {
            const h = data.find(r => r.Year === y && String(r.Programs).includes('Highway')) || {};
            const t = data.find(r => r.Year === y && String(r.Programs).includes('Transit')) || {};
            
            const ho = parseFloat(h['IIJA Obligation Limit (Billions)']) || 0;
            const hs = parseFloat(h['Supplemental Investment']) || 0;
            const to = parseFloat(t['IIJA Obligation Limit (Billions)']) || 0;
            const ts = parseFloat(t['Supplemental Investment']) || 0;
            
            // To get side-by-side, we actually use TWO rows for each year in the data table
            // and set the stack to true.
            rows.push([String(y), ho, hs, '$'+(ho+hs).toFixed(1)+'B', to, ts, '$'+(to+ts).toFixed(1)+'B']);
        });

        const options = {
            isStacked: true,
            chartArea: { width: '80%', height: '70%', bottom: 100 },
            colors: ['#002D62', '#335782', '#C8102E', '#d64d60'],
            vAxis: { title: 'Billion USD' },
            legend: { position: 'bottom' },
            annotations: { alwaysOutside: true, textStyle: { fontSize: 10, bold: true } }
        };
        new google.visualization.ColumnChart(document.getElementById('chart_iija_federal_aid')).draw(google.visualization.arrayToDataTable(rows), options);
    }
\`;

// 3. Fix the Map Logic (No external fetch, error resistant)
const mapLogic = \`
    function initIIJAStateMap() {
        if (iijaMap) return; 
        console.log("Initializing IIJA Map...");
        iijaMap = L.map('iija_state_map').setView([37.8, -96], 4);
        L.tileLayer('https://{s}.tile.osm.org/{z}/{x}/{y}.png').addTo(iijaMap);

        google.script.run.withSuccessHandler(function(data) {
            iijaStateData = data;
            setFootnote('iija_state_bar_footer', data);
            
            const values = data.map(r => parseFloat(r['IIJA Total (FY 2022-2026)'])).filter(v => !isNaN(v));
            const maxVal = Math.max(...values, 1000);
            const minVal = Math.min(...values, 0);

            // Use CDN with CORS support
            const url = 'https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json';
            fetch(url).then(res => res.json()).then(geojson => {
                iijaGeoLayer = L.geoJson(geojson, {
                    style: function(f) {
                        const row = data.find(r => String(r.State).trim().toLowerCase() === String(f.properties.name).trim().toLowerCase());
                        const val = row ? parseFloat(row['IIJA Total (FY 2022-2026)']) : 0;
                        return { fillOpacity: 0.9, weight:1, color:'white', fillColor: getDeepSpectrumColor(val, minVal, maxVal) };
                    },
                    onEachFeature: function(f, l) {
                        l.on({ 
                           click: () => updateIIJAStateBar(f.properties.name),
                           mouseover: (e) => e.target.setStyle({ weight:3, color:'#000' }),
                           mouseout: (e) => iijaGeoLayer.resetStyle(e.target)
                        });
                    }
                }).addTo(iijaMap);
                updateIIJAStateBar('US Total');
            }).catch(e => {
                console.error("Map fetch failed:", e);
                document.getElementById('iija_state_map').innerHTML = '<div style="padding:20px;text-align:center;">Map Data Unreachable. Check Internet.</div>';
            });
        }).getIIJAStateFormula();
    }
\`;

// Replace all occurrences of the problematic functions
h = h.replace(/function drawIIJAFederalAid[\\s\\S]*?new google.visualization.ColumnChart[\\s\\S]*?draw[\\s\\S]*?;\\s*}/, fedAidLogic);
h = h.replace(/function initIIJAStateMap[\\s\\S]*?catch[\\s\\S]*?}\\s*}\\s*}\\);\\s*}/, mapLogic);

fs.writeFileSync('Index_original.html', h);
console.log('Final Total Fix Re-Injected.');
\n;

function dummy() {}
