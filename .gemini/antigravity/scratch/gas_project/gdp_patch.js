const fs = require('fs');
let html = fs.readFileSync('Index_original.html', 'utf8');

// 1. National HTML Checkbox
html = html.replace(
  /<select id="natMetric" onchange="updateNationalTopChart\(\)">([\s\S]*?)<\/select>/,
  '<select id="natMetric" onchange="updateNationalTopChart()">$1</select>\n' +
  '          <label style="margin-left:16px; font-size:14px; cursor:pointer;">\n' +
  '            <input type="checkbox" id="natShowGDP" checked onchange="updateNationalTopChart()"> Show GDP\n' +
  '          </label>'
);

// 2. State HTML Checkbox
html = html.replace(
  /<select id="metricSelect" onchange="updateChart\(\)">([\s\S]*?)<\/select>/,
  '<select id="metricSelect" onchange="updateChart()">$1</select>\n' +
  '        <label style="margin-left:16px; font-size:14px; cursor:pointer;">\n' +
  '          <input type="checkbox" id="stateShowGDP" checked onchange="updateChart()"> Show GDP\n' +
  '        </label>'
);

// 3. National drawNationalTopChart Data
html = html.replace(
  /const fgTable = new google\.visualization\.DataTable\(\);\s*fgTable\.addColumn\('string', 'Year'\);\s*fgTable\.addColumn\('number', 'Sand & Gravel'\);\s*fgTable\.addColumn\('number', 'Crushed Stone'\);\s*fgTable\.addColumn\('number', 'US GDP'\); \/\/ right axis line\s*rows\.forEach\(\(r, idx\) => fgTable\.addRow\(\[r\[0\], r\[1\], r\[2\], gdpSeries\[idx\]\]\)\);/m,
  "const showGDP = document.getElementById('natShowGDP') ? document.getElementById('natShowGDP').checked : true;\n" +
  "        const fgTable = new google.visualization.DataTable();\n" +
  "        fgTable.addColumn('string', 'Year');\n" +
  "        fgTable.addColumn('number', 'Sand & Gravel');\n" +
  "        fgTable.addColumn('number', 'Crushed Stone');\n" +
  "        if (showGDP) {\n" +
  "            fgTable.addColumn('number', 'US GDP'); // right axis line\n" +
  "            rows.forEach((r, idx) => fgTable.addRow([r[0], r[1], r[2], gdpSeries[idx]]));\n" +
  "        } else {\n" +
  "            rows.forEach((r, idx) => fgTable.addRow([r[0], r[1], r[2]]));\n" +
  "        }"
);

// 4. National drawNationalTopChart Options
html = html.replace(
  /const fgOptions = {[\s\S]*?vAxes: {[\s\S]*?},[\s\S]*?series: {[\s\S]*?2: { type: 'line', targetAxisIndex: 1, color: '#2e7d32', lineWidth: 2, pointSize: 3, visibleInLegend: true }[\s\S]*?},[\s\S]*?bar: { groupWidth: '78%' }\s*};/m,
  "const fgOptions = {\n" +
  "          legend: 'none',\n" +
  "          chartArea, backgroundColor: 'transparent',\n" +
  "          hAxis: { title: 'Year', ticks: xTicks, slantedText: false, maxAlternation: 1, showTextEvery: showEvery },\n" +
  "          vAxes: {\n" +
  "            0: { title: yLabel, viewWindow: { min: 0, max: viewMax } }\n" +
  "          },\n" +
  "          series: {\n" +
  "            0: { type: 'bars', targetAxisIndex: 0, color: '#6699FF', visibleInLegend: true },\n" +
  "            1: { type: 'bars', targetAxisIndex: 0, color: '#FF6666', visibleInLegend: true }\n" +
  "          },\n" +
  "          bar: { groupWidth: '78%' }\n" +
  "        };\n" +
  "        if (showGDP) {\n" +
  "            fgOptions.vAxes[1] = { title: 'US GDP (Billions $)', gridlines: { color: 'transparent' }, minorGridlines: { color: 'transparent' } };\n" +
  "            fgOptions.series[2] = { type: 'line', targetAxisIndex: 1, color: '#2e7d32', lineWidth: 2, pointSize: 3, visibleInLegend: true };\n" +
  "        }"
);

// 5. National Legend
html = html.replace(
  /\(metric === 'Unit Value' \? '' : chip\('#FFB74D', 'Total'\)\) \+ ' ' \+\s*chip\('#2e7d32', 'US GDP'\);/m,
  "(metric === 'Unit Value' ? '' : chip('#FFB74D', 'Total')) + \n" +
  "          (document.getElementById('natShowGDP') && !document.getElementById('natShowGDP').checked ? '' : ' ' + chip('#2e7d32', 'US GDP'));"
);

// 6. State drawChart Data
html = html.replace(
  /const fgTable = new google\.visualization\.DataTable\(\);\s*fgTable\.addColumn\('string', 'Year'\);\s*\/\/ 0\s*fgTable\.addColumn\('number', 'Sand & Gravel'\); \/\/ 1\s*fgTable\.addColumn\('number', 'Crushed Stone'\); \/\/ 2\s*fgTable\.addColumn\('number', 'State GDP'\);     \/\/ 3 \(line, right axis\)\s*rows\.forEach\(r => fgTable\.addRow\(\[r\[0\], r\[1\], r\[2\], r\[4\]\]\)\);/m,
  "const showGDP = document.getElementById('stateShowGDP') ? document.getElementById('stateShowGDP').checked : true;\n" +
  "        const fgTable = new google.visualization.DataTable();\n" +
  "        fgTable.addColumn('string', 'Year');          // 0\n" +
  "        fgTable.addColumn('number', 'Sand & Gravel'); // 1\n" +
  "        fgTable.addColumn('number', 'Crushed Stone'); // 2\n" +
  "        if (showGDP) {\n" +
  "            fgTable.addColumn('number', 'State GDP'); // 3 (line, right axis)\n" +
  "            rows.forEach(r => fgTable.addRow([r[0], r[1], r[2], r[4]]));\n" +
  "        } else {\n" +
  "            rows.forEach(r => fgTable.addRow([r[0], r[1], r[2]]));\n" +
  "        }"
);

// 7. State drawChart Options
html = html.replace(
  /const fgOptions = {[\s\S]*?seriesType: 'bars',[\s\S]*?series: {[\s\S]*?0: { type: 'bars'[\s\S]*?1: { type: 'bars'[\s\S]*?2: { type: 'line', targetAxisIndex: 1, lineWidth: 2, pointSize: 3, color: '#2E7D32' } \/\/ GDP[\s\S]*?},[\s\S]*?vAxes: {[\s\S]*?0: {[\s\S]*?1: {[\s\S]*?title: 'State GDP \(Billions \$\)'[\s\S]*?}[\s\S]*?},[\s\S]*?bar: {[\s\S]*?chartArea,[\s\S]*?backgroundColor: 'transparent',[\s\S]*?hAxis: {[\s\S]*?};/m,
  "const fgOptions = {\n" +
  "          legend: 'none', // custom legend below\n" +
  "          seriesType: 'bars',\n" +
  "          series: {\n" +
  "            0: { type: 'bars', targetAxisIndex: 0, color: '#6699FF' }, // S&G\n" +
  "            1: { type: 'bars', targetAxisIndex: 0, color: '#FF6666' } // Stone\n" +
  "          },\n" +
  "          vAxes: {\n" +
  "            0: { title: yLabel, viewWindow: { min: 0, max: viewMax } }     // left axis (bars)\n" +
  "          },\n" +
  "          bar: { groupWidth: MATCHED_GROUP_WIDTH },\n" +
  "          chartArea,\n" +
  "          backgroundColor: 'transparent',\n" +
  "          hAxis: { title: 'Year', ticks: xTicks, slantedText: false, maxAlternation: 1, showTextEvery: showEvery }\n" +
  "        };\n" +
  "        if (showGDP) {\n" +
  "            fgOptions.series[2] = { type: 'line', targetAxisIndex: 1, lineWidth: 2, pointSize: 3, color: '#2E7D32' };\n" +
  "            fgOptions.vAxes[1] = {\n" +
  "              title: 'State GDP (Billions $)',\n" +
  "              viewWindow: { min: 0 },\n" +
  "              gridlines: { color: 'transparent' },                    // hide GDP gridlines\n" +
  "              minorGridlines: { color: 'transparent' },\n" +
  "              baselineColor: 'transparent',\n" +
  "              textStyle: { color: '#2E7D32' }\n" +
  "            };\n" +
  "        }"
);

// 8. State Legend
html = html.replace(
  /chip\('#2E7D32', 'State GDP'\);/m,
  "(document.getElementById('stateShowGDP') && !document.getElementById('stateShowGDP').checked ? '' : chip('#2E7D32', 'State GDP'));"
);

fs.writeFileSync('Index_original.html', html, 'utf8');
console.log('Successfully patched Index_original.html for GDP toggle!');
