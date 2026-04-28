const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Spacing Fix
h = h.replace('margin-top: 25px;', 'margin-top: 45px;');

// 2. Clear out the IIJA Map block
const startMap = h.indexOf('function initIIJAStateMap()');
const endMap = h.indexOf('function updateIIJAStateBar');
if (startMap !== -1 && endMap !== -1) {
    const cleanMap = 'function initIIJAStateMap() {\n        if (iijaMap) return;\n        iijaMap = L.map("iija_state_map").setView([37.8, -96], 4);\n        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(iijaMap);\n        google.script.run.withSuccessHandler(function(data) {\n            iijaStateData = data;\n            fetch("https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json").then(r => r.json()).then(geojson => {\n                iijaGeoLayer = L.geoJson(geojson, {\n                    style: f => {\n                        const row = data.find(r => String(r.State).trim().toLowerCase() === String(f.properties.name).trim().toLowerCase());\n                        const val = row ? parseFloat(row["IIJA Total (FY 2022-2026)"]) : 0;\n                        const max = Math.max(...data.map(r => parseFloat(r["IIJA Total (FY 2022-2026)"]) || 0));\n                        const ratio = val / max;\n                        return { fillOpacity: 0.9, weight: 1, color: "white", fillColor: ratio > 0.8 ? "#001a3d" : ratio > 0.6 ? "#002D62" : ratio > 0.4 ? "#335782" : ratio > 0.2 ? "#6682a3" : "#b2c0d1" };\n                    },\n                    onEachFeature: (f, l) => {\n                        l.on("click", (e) => { updateIIJAStateBar(f.properties.name); L.DomEvent.stopPropagation(e); });\n                    }\n                }).addTo(iijaMap);\n            });\n        }).getIIJAStateFormula();\n    }\n\n    ';
    h = h.substring(0, startMap) + cleanMap + h.substring(endMap);
}

// 3. Clear out the Federal Aid block
const startFed = h.indexOf('function drawIIJAFederalAid');
const endFed = h.indexOf('let iijaMap;');
if (startFed !== -1 && endFed !== -1) {
    const cleanFed = 'function drawIIJAFederalAid(data) {\n        if (!data || data.length === 0) return;\n        setFootnote("iija_fed_footer", data);\n        const years = [...new Set(data.map(r => r.Year))].filter(Boolean).sort();\n        const header = ["Year", "Highway Oblig", "Highway Suppl", {role:"annotation"}, "Transit Oblig", "Transit Suppl", {role:"annotation"}];\n        const rows = [header];\n        years.forEach(y => {\n            const hwy = data.find(r => r.Year === y && String(r.Programs).includes("Highway")) || {};\n            const trn = data.find(r => r.Year === y && String(r.Programs).includes("Transit")) || {};\n            const ho = parseFloat(hwy["IIJA Obligation Limit (Billions)"]) || 0;\n            const hs = parseFloat(hwy["Supplemental Investment"]) || 0;\n            const to = parseFloat(trn["IIJA Obligation Limit (Billions)"]) || 0;\n            const ts = parseFloat(trn["Supplemental Investment"]) || 0;\n            rows.push([String(y), ho, hs, "$"+(ho+hs).toFixed(1)+"B", to, ts, "$"+(to+ts).toFixed(1)+"B"]);\n        });\n        new google.visualization.ColumnChart(document.getElementById("chart_iija_federal_aid")).draw(google.visualization.arrayToDataTable(rows), {\n            isStacked: true, chartArea: { width: "80%", height: "70%", bottom: 100 }, colors: ["#002D62", "#4d75a1", "#C8102E", "#d65163"], vAxis: { title: "Billion USD" }, legend: { position: "bottom" }, annotations: { alwaysOutside: true, textStyle: { fontSize: 10, bold: true } }\n        });\n    }\n\n    ';
    h = h.substring(0, startFed) + cleanFed + h.substring(endFed);
}

fs.writeFileSync('Index_original.html', h);
console.log('Final Polish Applied.');
