const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Remove the "leaked" text that appeared as plain text on the page
// Specifically look for the stray logic that escaped the script tags
h = h.replace(/const val = row \? \(parseFloat\(row\["IIJA Total"\]\) \|\| 0\) : 0;[\s\S]*?, 1000\);/g, '');

// 2. Define the new robust parsing logic
const robustMapLogic = `
    function initIIJAStateMap() {
        if (iijaMap) return; 
        iijaMap = L.map('iija_state_map').setView([37.8, -96], 4);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(iijaMap);

        google.script.run.withSuccessHandler(function(data) {
            iijaStateData = data;
            setFootnote('iija_state_bar_footer', data);
            
            // SANITIZATION: Remove $, commas, and whitespace before parsing
            function cleanVal(v) {
                if (!v) return 0;
                if (typeof v === 'number') return v;
                return parseFloat(String(v).replace(/[$,\\s]/g, '')) || 0;
            }

            const values = data.map(r => cleanVal(r['IIJA Total'])).filter(v => v > 0);
            const maxVal = values.length > 0 ? Math.max(...values) : 1000000;
            const minVal = values.length > 0 ? Math.min(...values) : 0;
            
            console.log("IIJA Heatmap Range (Cleaned):", minVal, "to", maxVal);

            fetch('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json')
                .then(res => res.json())
                .then(geojson => {
                    iijaGeoLayer = L.geoJson(geojson, {
                        style: function(feature) {
                            const stateName = String(feature.properties.name).trim();
                            const stateRow = data.find(r => String(r.State).trim().toLowerCase() === stateName.toLowerCase());
                            const val = stateRow ? cleanVal(stateRow['IIJA Total']) : 0;
                            
                            // Calculate color based on relative depth
                            const ratio = maxVal > minVal ? (val - minVal) / (maxVal - minVal) : 0;
                            return { 
                                fillOpacity: 0.9, weight: 1.5, color: '#fff', 
                                fillColor: getDeepSpectrumColorFromRatio(ratio) 
                            };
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

    function getDeepSpectrumColorFromRatio(ratio) {
        if (ratio <= 0) return '#eee';
        // Precise 6-stop spectrum for maximum depth
        return ratio > 0.9 ? '#001a3d' : 
               ratio > 0.7 ? '#002D62' : 
               ratio > 0.5 ? '#1a4780' : 
               ratio > 0.3 ? '#33629e' : 
               ratio > 0.1 ? '#668fc2' : 
                             '#a1bcde';
    }
`;

// 3. Inject the clean logic
const startIdx = h.indexOf('function initIIJAStateMap()');
const endIdx = h.indexOf('function updateIIJAStateBar');

if (startIdx !== -1 && endIdx !== -1) {
    h = h.substring(0, startIdx) + robustMapLogic + '\n    ' + h.substring(endIdx);
    fs.writeFileSync('Index_original.html', h);
    console.log('Final Currency-Aware Map Fix Applied.');
}
`;

fs.writeFileSync('fix_currency_map.js', robustMapLogic_Script);

function robustMapLogic_Script() {}
