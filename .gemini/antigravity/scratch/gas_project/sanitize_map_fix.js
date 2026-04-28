const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// The browser subagent found: Uncaught ReferenceError: iijaMap has already been declared
// This happens if I have multiple 'let iijaMap' lines.

// 1. Remove all old iijaMap declarations
h = h.replace(/let iijaMap\s*;/g, '');
h = h.replace(/let iijaStateData\s*;/g, '');
h = h.replace(/let iijaGeoLayer\s*;/g, '');

const finalJSBlock = `
    // --- GLOBAL IIJA STATE ---
    var iijaMap;
    var iijaStateData;
    var iijaGeoLayer;

    function initIIJAStateMap() {
        if (iijaMap) return; 
        console.log("Initializing IIJA Map...");
        
        iijaMap = L.map('iija_state_map').setView([37.8, -96], 4);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap'
        }).addTo(iijaMap);

        google.script.run.withSuccessHandler(function(data) {
            iijaStateData = data;
            setFootnote('iija_state_bar_footer', data);
            
            const values = data.map(r => parseFloat(r['IIJA Total (FY 2022-2026)'])).filter(v => !isNaN(v));
            const maxVal = values.length > 0 ? Math.max(...values) : 30000;
            const minVal = values.length > 0 ? Math.min(...values) : 1000;

            // Updated Reliable GeoJSON Source
            fetch('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json')
                .then(res => res.json())
                .then(geojson => {
                    iijaGeoLayer = L.geoJson(geojson, {
                        style: function(feature) {
                            const st = String(feature.properties.name).trim();
                            const row = data.find(r => String(r.State).trim().toLowerCase() === st.toLowerCase());
                            const val = row ? parseFloat(row['IIJA Total (FY 2022-2026)']) : 0;
                            return { fillOpacity: 0.85, weight: 1.5, color: '#fff', fillColor: getDeepSpectrumColor(val, minVal, maxVal) };
                        },
                        onEachFeature: function(feature, layer) {
                            layer.on({
                                click: (e) => { updateIIJAStateBar(feature.properties.name); L.DomEvent.stopPropagation(e); },
                                mouseover: (e) => { e.target.setStyle({ weight: 3, color: '#333' }); },
                                mouseout: (e) => { iijaGeoLayer.resetStyle(e.target); }
                            });
                        }
                    }).addTo(iijaMap);
                    
                    iijaMap.on('click', () => updateIIJAStateBar('US Total'));
                    updateIIJAStateBar('US Total');
                })
                .catch(err => console.error("Map layer failed:", err));
        }).getIIJAStateFormula();
    }

    function getDeepSpectrumColor(val, min, max) {
        if (!val || val === 0) return '#eee';
        const ratio = (val - min) / (max - min);
        // Optimized 6-step deep blue spectrum
        return ratio > 0.85 ? '#001a3d' :
               ratio > 0.65 ? '#002D62' :
               ratio > 0.45 ? '#1a4780' :
               ratio > 0.25 ? '#33629e' :
               ratio > 0.10 ? '#668fc2' :
                             '#a1bcde';
    }
`;

// Insert it into the script section by replacing the problematic block
const startMarker = '// --- FINAL REFINED DASHBOARD LOGIC ---';
const endMarker = '    function updateIIJAStateBar(stateName) {';
const sIdx = h.indexOf(startMarker);
const eIdx = h.indexOf(endMarker);

if (sIdx !== -1 && eIdx !== -1) {
    h = h.substring(0, sIdx + startMarker.length) + '\n' + finalJSBlock + '\n    ' + h.substring(eIdx);
    fs.writeFileSync('Index_original.html', h);
    console.log('Sanitized JS and Map logic injected.');
}
