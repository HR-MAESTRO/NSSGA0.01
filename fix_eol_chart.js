const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Fix the HTML container
const htmlTarget = `<div style="position: relative; height: 350px; width: 100%;">
        <canvas id="endLifeCategoryChart"></canvas>
      </div>`;
const htmlReplacement = `<div id="end_life_chart_area" style="height: 350px; width: 100%;"></div>`;

// We'll use a more flexible regex for the HTML part to avoid the whitespace trap
h = h.replace(/<div style="position: relative; height: 350px; width: 100%;">\s*<canvas id="endLifeCategoryChart"><\/canvas>\s*<\/div>/g, htmlReplacement);

// 2. Fix the Chart.js to Google Charts logic
const jsStart = "const ctx = document.getElementById('endLifeCategoryChart').getContext('2d');";
const jsEnd = "});\\s*}\\s*}\\s*}\\s*}\\s*}\\);\\s*}"; // This is tricky

// Let's replace the whole block based on the if(chartContainer) anchor
const oldJsBlockStart = h.indexOf("const chartContainer = document.getElementById('end_life_chart_container');");
const oldJsBlockEnd = h.indexOf("}).getEndLifeData();");

if (oldJsBlockStart !== -1 && oldJsBlockEnd !== -1) {
    const newJsBlock = `const chartContainer = document.getElementById('end_life_chart_container');
        if (chartContainer && Object.keys(categoryCounts).length > 0) {
          chartContainer.style.display = 'block';
          
          const dt = new google.visualization.DataTable();
          dt.addColumn('string', 'Category');
          dt.addColumn('number', 'Count');
          countsArr.forEach(x => dt.addRow([x.cat, x.count]));

          const options = {
            pieHole: 0.4,
            chartArea: { width: '90%', height: '80%' },
            legend: { position: 'right', alignment: 'center' },
            colors: ['#4e79a7', '#f28e2c', '#e15759', '#76b7b2', '#59a14f', '#edc949', '#af7aa1', '#ff9da7', '#9c755f', '#bab0ab']
          };

          const chart = new google.visualization.PieChart(document.getElementById('end_life_chart_area'));
          chart.draw(dt, options);
        }
      `;
    h = h.substring(0, oldJsBlockStart) + newJsBlock + h.substring(oldJsBlockEnd);
    fs.writeFileSync('Index_original.html', h);
    console.log('End of Life chart and container updated.');
} else {
    console.error('Could not find JS block start or end.');
}
