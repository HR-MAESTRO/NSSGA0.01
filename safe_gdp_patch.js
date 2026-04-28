const fs = require('fs');

let html = fs.readFileSync('Index_original.html', 'utf8');

// The HTML checkboxes are already modified! Let's check:
if (!html.includes('id="stateShowGDP"')) {
  console.log("Adding State HTML Checkbox...");
  const search1 = '<select id="metricSelect" onchange="updateChart()">\r\n          <option value="Production">Production</option>\r\n          <option value="Total Value">Total Value</option>\r\n          <option value="Unit Value">Unit Value</option>\r\n        </select>';
  const rep1 = '<select id="metricSelect" onchange="updateChart()">\r\n          <option value="Production">Production</option>\r\n          <option value="Total Value">Total Value</option>\r\n          <option value="Unit Value">Unit Value</option>\r\n        </select>\n        <label style="margin-left:16px; font-size:14px; cursor:pointer;"><input type="checkbox" id="stateShowGDP" checked onchange="updateChart()"> Show GDP</label>';
  html = html.replace(search1, rep1);
}

if (!html.includes('id="natShowGDP"')) {
  console.log("Adding Nat HTML Checkbox...");
  const search2 = '<select id="natMetric" onchange="updateNationalTopChart()">\r\n            <option value="Production">Production</option>\r\n            <option value="Total Value">Total Value</option>\r\n            <option value="Unit Value">Unit Value</option>\r\n          </select>';
  const rep2 = '<select id="natMetric" onchange="updateNationalTopChart()">\r\n            <option value="Production">Production</option>\r\n            <option value="Total Value">Total Value</option>\r\n            <option value="Unit Value">Unit Value</option>\r\n          </select>\n          <label style="margin-left:16px; font-size:14px; cursor:pointer;"><input type="checkbox" id="natShowGDP" checked onchange="updateNationalTopChart()"> Show GDP</label>';
  html = html.replace(search2, rep2);
}

console.log("Patching State Chart JS...");
const stateDataTarget = "const fgTable = new google.visualization.DataTable();\r\n        fgTable.addColumn('string', 'Year');          // 0\r\n        fgTable.addColumn('number', 'Sand & Gravel'); // 1\r\n        fgTable.addColumn('number', 'Crushed Stone'); // 2\r\n        fgTable.addColumn('number', 'State GDP');     // 3 (line, right axis)\r\n        rows.forEach(r => fgTable.addRow([r[0], r[1], r[2], r[4]]));";
if (html.includes(stateDataTarget)) {
  const stateDataRep = `const showGDP = document.getElementById('stateShowGDP') ? document.getElementById('stateShowGDP').checked : true;
        const fgTable = new google.visualization.DataTable();
        fgTable.addColumn('string', 'Year');          // 0
        fgTable.addColumn('number', 'Sand & Gravel'); // 1
        fgTable.addColumn('number', 'Crushed Stone'); // 2
        if (showGDP) {
            fgTable.addColumn('number', 'State GDP'); // 3 (line, right axis)
            rows.forEach(r => fgTable.addRow([r[0], r[1], r[2], r[4]]));
        } else {
            rows.forEach(r => fgTable.addRow([r[0], r[1], r[2]]));
        }`;
  html = html.replace(stateDataTarget, stateDataRep);
}

const stateOptionsTarget = "const fgOptions = {\n          legend: 'none', // custom legend below\n          seriesType: 'bars',\n          series: {\n            0: { type: 'bars', targetAxisIndex: 0, color: '#6699FF' }, // S&G\n            1: { type: 'bars', targetAxisIndex: 0, color: '#FF6666' }, // Stone\n            2: { type: 'line', targetAxisIndex: 1, lineWidth: 2, pointSize: 3, color: '#2E7D32' } // GDP\n          },\n          vAxes: {\n            0: { title: yLabel, viewWindow: { min: 0, max: viewMax } },     // left axis (bars)\n            1: {\n              title: 'State GDP (Billions $)',\n              viewWindow: { min: 0 },\n              gridlines: { color: 'transparent' },                    // hide GDP gridlines\n              minorGridlines: { color: 'transparent' },\n              baselineColor: 'transparent',\n              textStyle: { color: '#2E7D32' }\n            }\n          },\n          bar: { groupWidth: MATCHED_GROUP_WIDTH },\n          chartArea,\n          backgroundColor: 'transparent',\n          hAxis: { title: 'Year', ticks: xTicks, slantedText: false, maxAlternation: 1, showTextEvery: showEvery }\n        };";
if (html.includes(stateOptionsTarget)) {
  const stateOptionsRep = `const fgOptions = {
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
  html = html.replace(stateOptionsTarget, stateOptionsRep);
}

const stateLegendTarget = "chip('#2E7D32', 'State GDP');";
if(html.includes(stateLegendTarget) && html.indexOf(stateLegendTarget) > html.indexOf("new google.visualization.ComboChart")) {
  // Replace the first occurrence of state legend after chart init
  let before = html.substring(0, html.indexOf("new google.visualization.ComboChart"));
  let after = html.substring(html.indexOf("new google.visualization.ComboChart"));
  after = after.replace(stateLegendTarget, "(document.getElementById('stateShowGDP') && !document.getElementById('stateShowGDP').checked ? '' : chip('#2E7D32', 'State GDP'));");
  html = before + after;
}

console.log("Patching Nat Chart JS...");
const natDataTarget = "const fgTable = new google.visualization.DataTable();\r\n        fgTable.addColumn('string', 'Year');\r\n        fgTable.addColumn('number', 'Sand & Gravel');\r\n        fgTable.addColumn('number', 'Crushed Stone');\r\n        fgTable.addColumn('number', 'US GDP'); // right axis line\r\n        rows.forEach((r, idx) => fgTable.addRow([r[0], r[1], r[2], gdpSeries[idx]]));";
if (html.includes(natDataTarget)) {
  const natDataRep = `const showGDP = document.getElementById('natShowGDP') ? document.getElementById('natShowGDP').checked : true;
        const fgTable = new google.visualization.DataTable();
        fgTable.addColumn('string', 'Year');
        fgTable.addColumn('number', 'Sand & Gravel');
        fgTable.addColumn('number', 'Crushed Stone');
        if (showGDP) {
            fgTable.addColumn('number', 'US GDP'); // right axis line
            rows.forEach((r, idx) => fgTable.addRow([r[0], r[1], r[2], gdpSeries[idx]]));
        } else {
            rows.forEach((r, idx) => fgTable.addRow([r[0], r[1], r[2]]));
        }`;
  html = html.replace(natDataTarget, natDataRep);
}

const natOptionsTarget = "const fgOptions = {\n          legend: 'none',\n          chartArea, backgroundColor: 'transparent',\n          hAxis: { title: 'Year', ticks: xTicks, slantedText: false, maxAlternation: 1, showTextEvery: showEvery },\n          vAxes: {\n            0: { title: yLabel, viewWindow: { min: 0, max: viewMax } },\n            1: { title: 'US GDP (Billions $)', gridlines: { color: 'transparent' }, minorGridlines: { color: 'transparent' } }\n          },\n          series: {\n            0: { type: 'bars', targetAxisIndex: 0, color: '#6699FF', visibleInLegend: true },\n            1: { type: 'bars', targetAxisIndex: 0, color: '#FF6666', visibleInLegend: true },\n            2: { type: 'line', targetAxisIndex: 1, color: '#2e7d32', lineWidth: 2, pointSize: 3, visibleInLegend: true }\n          },\n          bar: { groupWidth: '78%' }\n        };";
if (html.includes(natOptionsTarget)) {
  const natOptionsRep = `const fgOptions = {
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
  html = html.replace(natOptionsTarget, natOptionsRep);
}

const natLegendTarget = "(metric === 'Unit Value' ? '' : chip('#FFB74D', 'Total')) + ' ' +\n          chip('#2e7d32', 'US GDP');";
if(html.includes(natLegendTarget)) {
  html = html.replace(natLegendTarget, "(metric === 'Unit Value' ? '' : chip('#FFB74D', 'Total')) + \n          (document.getElementById('natShowGDP') && !document.getElementById('natShowGDP').checked ? '' : ' ' + chip('#2e7d32', 'US GDP'));");
}

fs.writeFileSync('Index_original.html', html, 'utf8');
console.log('Safe patching complete! Checked all targets.');
