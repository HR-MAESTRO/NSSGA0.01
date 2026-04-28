const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

const updatedJS = `
    let iijaMap;
    let iijaStateData;
    let iijaGeoLayer;

    function initIIJAStateMap() {
        if (iijaMap) return; 
        console.log("Initializing IIJA State Heatmap...");
        
        // Focus on USA
        iijaMap = L.map('iija_state_map').setView([37.8, -96], 4);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors'
        }).addTo(iijaMap);

        google.script.run.withSuccessHandler(function(data) {
            iijaStateData = data;
            setFootnote('iija_state_bar_footer', data);
            
            const values = data.map(r => parseFloat(r['IIJA Total (FY 2022-2026)'])).filter(v => !isNaN(v));
            const maxVal = values.length > 0 ? Math.max(...values) : 30000;
            const minVal = values.length > 0 ? Math.min(...values) : 1000;

            console.log("IIJA Data Range:", minVal, "to", maxVal);

            // Use a highly reliable GeoJSON source
            fetch('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json')
                .then(response => {
                    if (!response.ok) throw new Error('Network response was not ok');
                    return response.json();
                })
                .then(geojson => {
                    iijaGeoLayer = L.geoJson(geojson, {
                        style: function(feature) {
                            const stateName = String(feature.properties.name).trim();
                            const stateRow = data.find(r => String(r.State).trim().toLowerCase() === stateName.toLowerCase());
                            const val = stateRow ? parseFloat(stateRow['IIJA Total (FY 2022-2026)']) : 0;
                            return { 
                                fillOpacity: 0.85, 
                                weight: 1, 
                                color: 'white', 
                                fillColor: getDeepSpectrumColor(val, minVal, maxVal) 
                            };
                        },
                        onEachFeature: function(feature, layer) {
                            layer.on({
                                click: (e) => {
                                    updateIIJAStateBar(feature.properties.name);
                                    L.DomEvent.stopPropagation(e);
                                },
                                mouseover: (e) => {
                                    e.target.setStyle({ weight: 3, color: '#666', fillOpacity: 1 });
                                },
                                mouseout: (e) => {
                                    iijaGeoLayer.resetStyle(e.target);
                                }
                            });
                        }
                    }).addTo(iijaMap);

                    iijaMap.on('click', () => updateIIJAStateBar('US Total'));
                    updateIIJAStateBar('US Total');
                    console.log("IIJA Map Rendered Successfully");
                })
                .catch(err => {
                    console.error("Map Load Error:", err);
                    document.getElementById('iija_state_map').innerHTML = '<div style="padding:40px;color:#8A2C14;text-align:center;">Failed to load map boundaries. Please check your internet connection or GitHub access.</div>';
                });
        }).getIIJAStateFormula();
    }

    function getDeepSpectrumColor(val, min, max) {
        if (val === 0) return '#eee';
        const ratio = (val - min) / (max - min);
        // Linear Color Ramp: Light Sky Blue -> Deep Midnight Blue
        return ratio > 0.9 ? '#001a3d' :
               ratio > 0.7 ? '#002D62' :
               ratio > 0.5 ? '#1a4780' :
               ratio > 0.3 ? '#33629e' :
               ratio > 0.1 ? '#668fc2' :
               ratio > 0.05 ? '#a1bcde' :
                             '#e1e9f2';
    }
`;

// Replace the initIIJAStateMap and getDeepSpectrumColor functions
const startMarker = 'function initIIJAStateMap() {';
const endMarker = 'function updateIIJAStateBar(stateName) {';
const sIdx = h.indexOf(startMarker);
const eIdx = h.indexOf(endMarker);

if (sIdx !== -1 && eIdx !== -1) {
    h = h.substring(0, sIdx) + updatedJS + '\n    ' + h.substring(eIdx);
    fs.writeFileSync('Index_original.html', h);
    console.log('JS Map logic fixed.');
}
