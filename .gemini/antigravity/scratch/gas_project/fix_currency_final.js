const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Clean the body of any leaked plain text logic from previous failed attempts
h = h.replace(/const val = row \? \(parseFloat\(row\["IIJA Total"\]\) \|\| 0\) : 0;[\s\S]*?, 1000\);/g, '');

// 2. Define the sanitized logic
const cleanLogic = `function initIIJAStateMap() {
        if (iijaMap) return; 
        iijaMap = L.map('iija_state_map').setView([37.8, -96], 4);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(iijaMap);

        google.script.run.withSuccessHandler(function(data) {
            iijaStateData = data;
            setFootnote('iija_state_bar_footer', data);
            
            function cleanVal(v) {
                if (!v) return 0;
                if (typeof v === 'number') return v;
                // Remove $, commas, and whitespace
                return parseFloat(String(v).replace(/[$,\\s]/g, '')) || 0;
            }

            const values = data.map(r => cleanVal(r['IIJA Total'])).filter(v => v > 0);
            const maxVal = values.length > 0 ? Math.max(...values) : 1000000;
            const minVal = values.length > 0 ? Math.min(...values) : 0;
            
            fetch('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json')
                .then(res => res.json())
                .then(geojson => {
                    iijaGeoLayer = L.geoJson(geojson, {
                        style: function(f) {
                            const row = data.find(r => String(r.State).trim().toLowerCase() === String(f.properties.name).trim().toLowerCase());
                            const val = row ? cleanVal(row['IIJA Total']) : 0;
                            const ratio = maxVal > minVal ? (val - minVal) / (maxVal - minVal) : 0;
                            return { 
                                fillOpacity: 0.9, weight: 1.5, color: '#fff', 
                                fillColor: (ratio <= 0) ? '#eee' : (ratio > 0.85 ? '#001a3d' : ratio > 0.65 ? '#002D62' : ratio > 0.45 ? '#1a4780' : ratio > 0.25 ? '#33629e' : ratio > 0.1 ? '#668fc2' : '#a1bcde')
                            };
                        },
                        onEachFeature: function(f, l) {
                            l.on({ click: (e) => { updateIIJAStateBar(f.properties.name); L.DomEvent.stopPropagation(e); } });
                        }
                    }).addTo(iijaMap);
                    updateIIJAStateBar('US Total');
                });
        }).getIIJAStateFormula();
    }`;

// 3. Find and replace the function
const funcStart = h.indexOf('function initIIJAStateMap()');
const funcEnd = h.indexOf('function updateIIJAStateBar');

if (funcStart !== -1 && funcEnd !== -1) {
    h = h.substring(0, funcStart) + cleanLogic + '\n\n    ' + h.substring(funcEnd);
    fs.writeFileSync('Index_original.html', h);
    console.log('Currency parsing fix applied.');
}
`;

fs.writeFileSync('fix_currency_final.js', CodeContent); // This is wrong, I need to write the string
