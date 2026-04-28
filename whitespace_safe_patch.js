const fs = require('fs');

let html = fs.readFileSync('Index_original.html', 'utf8');

// 1. Fix the Checkbox HTML to be unchecked by default (except we'll drive it via JS)
html = html.replace('<input type="checkbox" id="stateShowGDP" checked onchange="updateChart()">', '<input type="checkbox" id="stateShowGDP" onchange="updateChart()">');
html = html.replace('<input type="checkbox" id="natShowGDP" checked onchange="updateNationalTopChart()">', '<input type="checkbox" id="natShowGDP" onchange="updateNationalTopChart()">');

// 2. Add an event listener in the file to handle changing the metric dropdowns
// We'll append it before the `</head>` or inside a script tag
if (!html.includes('id="gdpToggleLogic"')) {
    html = html.replace('</head>', `
  <script id="gdpToggleLogic">
    document.addEventListener("DOMContentLoaded", function() {
        const sm = document.getElementById("metricSelect");
        if(sm) sm.addEventListener("change", (e) => {
             const cb = document.getElementById("stateShowGDP");
             if(cb) cb.checked = (e.target.value === "Total Value");
        });
        const nm = document.getElementById("natMetric");
        if(nm) nm.addEventListener("change", (e) => {
             const cb = document.getElementById("natShowGDP");
             if(cb) cb.checked = (e.target.value === "Total Value");
        });
        // Initial set if elements exist
        const cbS = document.getElementById("stateShowGDP");
        if(cbS && sm) cbS.checked = (sm.value === "Total Value");
        const cbN = document.getElementById("natShowGDP");
        if(cbN && nm) cbN.checked = (nm.value === "Total Value");
    });
  </script>
</head>`);
}

// 3. State Chart Fix
const stateChunkTarget = `// ---------- FOREGROUND: S&G + Stone (bars) + GDP (line) ----------
      const fgOptions = {
        legend: 'none', // custom legend below
        seriesType: 'bars',
        series: {
          0: { type: 'bars', targetAxisIndex: 0, color: '#6699FF' }, // S&G
          1: { type: 'bars', targetAxisIndex: 0, color: '#FF6666' }, // Stone
          2: { type: 'line', targetAxisIndex: 1, lineWidth: 2, pointSize: 3, color: '#2E7D32' } // GDP
        },
        vAxes: {
          0: { title: yLabel, viewWindow: { min: 0, max: viewMax } },     // left axis (bars)
          1: {
            title: 'State GDP (Billions $)',
            viewWindow: { min: 0 },
            gridlines: { color: 'transparent' },                    // hide GDP gridlines
            minorGridlines: { color: 'transparent' },
            baselineColor: 'transparent',
            textStyle: { color: '#2E7D32' }
          }
        },
        bar: { groupWidth: MATCHED_GROUP_WIDTH },
        chartArea,
        backgroundColor: 'transparent',
        hAxis: { title: 'Year', ticks: xTicks, slantedText: false, maxAlternation: 1, showTextEvery: showEvery }
      };`;

const stateChunkRep = `// ---------- FOREGROUND: S&G + Stone (bars) + GDP (line) ----------
      const showGDP = document.getElementById('stateShowGDP') ? document.getElementById('stateShowGDP').checked : false;
      const fgTable = new google.visualization.DataTable();
      fgTable.addColumn('string', 'Year');          // 0
      fgTable.addColumn('number', 'Sand & Gravel'); // 1
      fgTable.addColumn('number', 'Crushed Stone'); // 2
      if (showGDP) {
          fgTable.addColumn('number', 'State GDP'); // 3 (line, right axis)
          rows.forEach(r => fgTable.addRow([r[0], r[1], r[2], r[4]]));
      } else {
          rows.forEach(r => fgTable.addRow([r[0], r[1], r[2]]));
      }

      const fgOptions = {
        legend: 'none', // custom legend below
        seriesType: 'bars',
        series: {
          0: { type: 'bars', targetAxisIndex: 0, color: '#6699FF' }, // S&G
          1: { type: 'bars', targetAxisIndex: 0, color: '#FF6666' } // Stone
        },
        vAxes: {
          0: { title: yLabel, viewWindow: { min: 0, max: viewMax } }     // left axis (bars)
        },
        bar: { groupWidth: MATCHED_GROUP_WIDTH },
        chartArea,
        backgroundColor: 'transparent',
        hAxis: { title: 'Year', ticks: xTicks, slantedText: false, maxAlternation: 1, showTextEvery: showEvery }
      };
      if (showGDP) {
          fgOptions.series[2] = { type: 'line', targetAxisIndex: 1, lineWidth: 2, pointSize: 3, color: '#2E7D32' };
          fgOptions.vAxes[1] = {
            title: 'State GDP (Billions $)',
            viewWindow: { min: 0 },
            gridlines: { color: 'transparent' },                    // hide GDP gridlines
            minorGridlines: { color: 'transparent' },
            baselineColor: 'transparent',
            textStyle: { color: '#2E7D32' }
          };
      }`;

if (html.includes(stateChunkTarget)) {
    html = html.replace(stateChunkTarget, stateChunkRep);
} else {
    // maybe \r instead of \r\n, regex normaliser
    console.error("State target not found!");
}

// 4. National Chart Fix
const natChunkTarget = `// FG (Combo) includes bars + line
      const fgTable = new google.visualization.DataTable();
      fgTable.addColumn('string', 'Year');
      fgTable.addColumn('number', 'Sand & Gravel');
      fgTable.addColumn('number', 'Crushed Stone');
      fgTable.addColumn('number', 'US GDP'); // right axis line
      rows.forEach((r, idx) => fgTable.addRow([r[0], r[1], r[2], gdpSeries[idx]]));

      // Background total (faint)
      const bgTable = new google.visualization.DataTable();
      bgTable.addColumn('string', 'Year');
      bgTable.addColumn('number', 'Total');
      bgTable.addColumn({ type: 'string', role: 'style' });
      bgTable.addRows(rows.map(r => [
        String(r[0]), r[3], 'color: #FFB74D; opacity: 0.38; stroke-width: 0;'
      ]));

      // Y max
      const allVals = [];
      rows.forEach(r => { allVals.push(r[1], r[2]); if (metric !== 'Unit Value') allVals.push(r[3]); });
      const yMax = Math.max(0, ...allVals);
      const viewMax = yMax > 0 ? yMax * 1.10 : 1;

      const showEvery = Math.max(1, Math.ceil(years.length / 12));
      const xTicks = years.map(String).filter((_, i) => i % showEvery === 0);

      const chartArea = { left: 75, top: 20, right: 60, bottom: 60, backgroundColor: 'transparent' };

      const bgOptions = {
        legend: 'none',
        bar: { groupWidth: '78%' },
        isStacked: false,
        chartArea, backgroundColor: 'transparent',
        hAxis: { textPosition: 'none', baselineColor: 'transparent', gridlines: { color: 'transparent' } },
        vAxis: { title: '', textPosition: 'none', viewWindow: { min: 0, max: viewMax }, baselineColor: 'transparent', gridlines: { color: 'transparent' } },
        enableInteractivity: false
      };

      const fgOptions = {
        legend: 'none',
        chartArea, backgroundColor: 'transparent',
        hAxis: { title: 'Year', ticks: xTicks, slantedText: false, maxAlternation: 1, showTextEvery: showEvery },
        vAxes: {
          0: { title: yLabel, viewWindow: { min: 0, max: viewMax } },
          1: { title: 'US GDP (Billions $)', gridlines: { color: 'transparent' }, minorGridlines: { color: 'transparent' } }
        },
        series: {
          0: { type: 'bars', targetAxisIndex: 0, color: '#6699FF', visibleInLegend: true },
          1: { type: 'bars', targetAxisIndex: 0, color: '#FF6666', visibleInLegend: true },
          2: { type: 'line', targetAxisIndex: 1, color: '#2e7d32', lineWidth: 2, pointSize: 3, visibleInLegend: true }
        },
        bar: { groupWidth: '78%' }
      };`;

// We use regex to be flexible with \r\n vs \n
const esc = (str) => str.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&').replace(/\\s+/g, '\\\\s+');

const stateRegex = new RegExp(esc(stateChunkTarget), "g");
const natRegex = new RegExp(esc(natChunkTarget), "g");

if (stateRegex.test(html)) {
    html = html.replace(stateRegex, stateChunkRep);
    console.log("State patched!");
}

const natChunkRep = `// FG (Combo) includes bars + line
      const showGDP = document.getElementById('natShowGDP') ? document.getElementById('natShowGDP').checked : false;
      const fgTable = new google.visualization.DataTable();
      fgTable.addColumn('string', 'Year');
      fgTable.addColumn('number', 'Sand & Gravel');
      fgTable.addColumn('number', 'Crushed Stone');
      if (showGDP) {
          fgTable.addColumn('number', 'US GDP'); // right axis line
          rows.forEach((r, idx) => fgTable.addRow([r[0], r[1], r[2], gdpSeries[idx]]));
      } else {
          rows.forEach((r, idx) => fgTable.addRow([r[0], r[1], r[2]]));
      }

      // Background total (faint)
      const bgTable = new google.visualization.DataTable();
      bgTable.addColumn('string', 'Year');
      bgTable.addColumn('number', 'Total');
      bgTable.addColumn({ type: 'string', role: 'style' });
      bgTable.addRows(rows.map(r => [
        String(r[0]), r[3], 'color: #FFB74D; opacity: 0.38; stroke-width: 0;'
      ]));

      // Y max
      const allVals = [];
      rows.forEach(r => { allVals.push(r[1], r[2]); if (metric !== 'Unit Value') allVals.push(r[3]); });
      const yMax = Math.max(0, ...allVals);
      const viewMax = yMax > 0 ? yMax * 1.10 : 1;

      const showEvery = Math.max(1, Math.ceil(years.length / 12));
      const xTicks = years.map(String).filter((_, i) => i % showEvery === 0);

      const chartArea = { left: 75, top: 20, right: 60, bottom: 60, backgroundColor: 'transparent' };

      const bgOptions = {
        legend: 'none',
        bar: { groupWidth: '78%' },
        isStacked: false,
        chartArea, backgroundColor: 'transparent',
        hAxis: { textPosition: 'none', baselineColor: 'transparent', gridlines: { color: 'transparent' } },
        vAxis: { title: '', textPosition: 'none', viewWindow: { min: 0, max: viewMax }, baselineColor: 'transparent', gridlines: { color: 'transparent' } },
        enableInteractivity: false
      };

      const fgOptions = {
        legend: 'none',
        chartArea, backgroundColor: 'transparent',
        hAxis: { title: 'Year', ticks: xTicks, slantedText: false, maxAlternation: 1, showTextEvery: showEvery },
        vAxes: {
          0: { title: yLabel, viewWindow: { min: 0, max: viewMax } }
        },
        series: {
          0: { type: 'bars', targetAxisIndex: 0, color: '#6699FF', visibleInLegend: true },
          1: { type: 'bars', targetAxisIndex: 0, color: '#FF6666', visibleInLegend: true }
        },
        bar: { groupWidth: '78%' }
      };
      if (showGDP) {
          fgOptions.vAxes[1] = { title: 'US GDP (Billions $)', gridlines: { color: 'transparent' }, minorGridlines: { color: 'transparent' } };
          fgOptions.series[2] = { type: 'line', targetAxisIndex: 1, color: '#2e7d32', lineWidth: 2, pointSize: 3, visibleInLegend: true };
      }`;

if (natRegex.test(html)) {
    html = html.replace(natRegex, natChunkRep);
    console.log("National patched!");
} else {
    console.log("Nat not found");
}

fs.writeFileSync('Index_original.html', html, 'utf8');

