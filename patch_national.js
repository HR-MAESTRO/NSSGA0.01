const fs = require('fs');

let html = fs.readFileSync('Index_original.html', 'utf8');

const natLogicTarget = `
      // FG (Combo) includes bars + line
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
      rows.forEach(r => bgTable.addRow([r[0], r[3], 'color:#FFB74D;opacity:0.35;stroke-width:0;']));

      let yLabel = metric;
      if (metric === 'Production') yLabel += ' (Million tons)';
      if (metric === 'Total Value') yLabel += ' (Million $)';
      if (metric === 'Unit Value') yLabel += ' ($/ton)';

      const allVals = [];
      rows.forEach(r => { allVals.push(r[1], r[2]); if (metric !== 'Unit Value') allVals.push(r[3]); });
      const yMax = Math.max(0, ...allVals);
      const viewMax = yMax > 0 ? yMax * 1.10 : 1;

      // ticks density
      const showEvery = Math.max(1, Math.ceil(years.length / 12));
      const xTicks = years.filter((_, i) => i % showEvery === 0).map(String);

      // give extra space for both y-axes
      const chartArea = (window.innerWidth < 800)
        ? { left: 65, top: 20, right: 80, bottom: 60, backgroundColor: 'transparent' }
        : { left: 80, top: 20, right: 95, bottom: 60, backgroundColor: 'transparent' };

      // draw background total (only for Production/Total Value)
      if (metric !== 'Unit Value') {
        const bgOptions = {
          legend: 'none',
          bar: { groupWidth: '78%' },
          chartArea, backgroundColor: 'transparent',
          hAxis: { textPosition: 'none', baselineColor: 'transparent', gridlines: { color: 'transparent' } },
          vAxis: { title: '', textPosition: 'none', viewWindow: { min: 0, max: viewMax }, baselineColor: 'transparent', gridlines: { color: 'transparent' } },
          enableInteractivity: false
        };
        bgDiv.style.display = 'block';
        new google.visualization.ColumnChart(bgDiv).draw(bgTable, bgOptions);
      }

      // foreground combo (bars + GDP line with right axis, GDP gridlines hidden)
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

const natLogicRep = `
      // FG (Combo) includes bars + line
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
      rows.forEach(r => bgTable.addRow([r[0], r[3], 'color:#FFB74D;opacity:0.35;stroke-width:0;']));

      let yLabel = metric;
      if (metric === 'Production') yLabel += ' (Million tons)';
      if (metric === 'Total Value') yLabel += ' (Million $)';
      if (metric === 'Unit Value') yLabel += ' ($/ton)';

      const allVals = [];
      rows.forEach(r => { allVals.push(r[1], r[2]); if (metric !== 'Unit Value') allVals.push(r[3]); });
      const yMax = Math.max(0, ...allVals);
      const viewMax = yMax > 0 ? yMax * 1.10 : 1;

      // ticks density
      const showEvery = Math.max(1, Math.ceil(years.length / 12));
      const xTicks = years.filter((_, i) => i % showEvery === 0).map(String);

      // give extra space for both y-axes
      const chartArea = (window.innerWidth < 800)
        ? { left: 65, top: 20, right: 80, bottom: 60, backgroundColor: 'transparent' }
        : { left: 80, top: 20, right: 95, bottom: 60, backgroundColor: 'transparent' };

      // draw background total (only for Production/Total Value)
      if (metric !== 'Unit Value') {
        const bgOptions = {
          legend: 'none',
          bar: { groupWidth: '78%' },
          chartArea, backgroundColor: 'transparent',
          hAxis: { textPosition: 'none', baselineColor: 'transparent', gridlines: { color: 'transparent' } },
          vAxis: { title: '', textPosition: 'none', viewWindow: { min: 0, max: viewMax }, baselineColor: 'transparent', gridlines: { color: 'transparent' } },
          enableInteractivity: false
        };
        bgDiv.style.display = 'block';
        new google.visualization.ColumnChart(bgDiv).draw(bgTable, bgOptions);
      }

      // foreground combo (bars + GDP line with right axis, GDP gridlines hidden)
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

const natTargetOriginalText = natLogicTarget.replace(/\\r\\n|\\n|\\r/g, '\\n');
let replacedHtml = html.replace(natTargetOriginalText, natLogicRep);

// Handle CRLF if needed
if (html === replacedHtml) {
    replacedHtml = html.replace(natLogicTarget.replace(/\\r\\n|\\n|\\r/g, '\\r\\n'), natLogicRep);
}

html = replacedHtml;

const natLegendTarget = `        // Bars + faint total + GDP line (right axis)
        wrap.innerHTML =
          chip('#6699FF', 'Sand & Gravel') + ' ' +
          chip('#FF6666', 'Crushed Stone') + ' ' +
          (metric === 'Unit Value' ? '' : chip('#FFB74D', 'Total')) + ' ' +
          chip('#2e7d32', 'US GDP');`;

const natLegendRep = `        // Bars + faint total + conditionally GDP line
        const showGDP = document.getElementById('natShowGDP') ? document.getElementById('natShowGDP').checked : false;
        wrap.innerHTML =
          chip('#6699FF', 'Sand & Gravel') + ' ' +
          chip('#FF6666', 'Crushed Stone') + ' ' +
          (metric === 'Unit Value' ? '' : chip('#FFB74D', 'Total')) + 
          (showGDP ? ' ' + chip('#2e7d32', 'US GDP') : '');`;

let replacedLegend = html.replace(natLegendTarget.replace(/\\r\\n|\\n|\\r/g, '\\n'), natLegendRep);
if(html === replacedLegend) {
    replacedLegend = html.replace(natLegendTarget.replace(/\\r\\n|\\n|\\r/g, '\\r\\n'), natLegendRep);
}
html = replacedLegend;

fs.writeFileSync('Index_original.html', html, 'utf8');
console.log('National patch completely written.');
