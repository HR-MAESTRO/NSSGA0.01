



    if (typeof google === 'undefined' || !google.script || !google.script.run) {
      console.log('[Local Dev] Loading google.script.run polyfill');

      window.google = window.google || {};
      google.script = google.script || {};

      function createRunner(successHandler, failureHandler) {
        return new Proxy({}, {
          get: function (target, prop) {
            if (prop === 'withSuccessHandler') return function (handler) { return createRunner(handler, failureHandler); };
            if (prop === 'withFailureHandler') return function (handler) { return createRunner(successHandler, handler); };

            return function (...args) {
              console.log(`[Local Dev] ${prop}(${JSON.stringify(args).slice(0, 100)}...)`);
              fetch(`/api/${prop}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ args }) })
                .then(res => res.json())
                .then(data => { if (successHandler) successHandler(data); })
                .catch(err => { if (failureHandler) failureHandler(err); });
            };
          }
        });
      }

      google.script.run = createRunner(null, null);
    }
  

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
        // Initial setup for the checkboxes
        setTimeout(() => {
            const cbS = document.getElementById("stateShowGDP");
            if(cbS && sm) cbS.checked = (sm.value === "Total Value");
            const cbN = document.getElementById("natShowGDP");
            if(cbN && nm) cbN.checked = (nm.value === "Total Value");
        }, 100);
    });
  

    function showHub() {
      document.getElementById('hubContainer').style.display = 'flex';
      document.getElementById('appLayout').style.display = 'none';
    }

    function openPillar(pillarId) {
      document.getElementById('hubContainer').style.display = 'none';
      document.getElementById('appLayout').style.display = 'flex';
      
      document.querySelectorAll('.nav-content').forEach(el => {
          el.classList.remove('active');
          el.previousElementSibling.classList.remove('active');
          el.previousElementSibling.querySelector('span').innerText = '+';
      });

      const navContent = document.getElementById('nav-' + pillarId);
      if(navContent) {
          navContent.classList.add('active');
          navContent.previousElementSibling.classList.add('active');
          navContent.previousElementSibling.querySelector('span').innerText = '-';
          
          const firstLink = navContent.querySelector('.nav-link');
          if(firstLink) firstLink.click();
      }
      
      setTimeout(() => { window.dispatchEvent(new Event('resize')); }, 100);
    }

    function toggleNav(headerEl, pillarId) {
        const content = document.getElementById('nav-' + pillarId);
        const isActive = content.classList.contains('active');
        
        document.querySelectorAll('.nav-content').forEach(el => {
            el.classList.remove('active');
            el.previousElementSibling.classList.remove('active');
            el.previousElementSibling.querySelector('span').innerText = '+';
        });

        if(!isActive) {
            content.classList.add('active');
            headerEl.classList.add('active');
            headerEl.querySelector('span').innerText = '-';
            
            const firstLink = content.querySelector('.nav-link');
            if(firstLink) firstLink.click();
        }
    }

    function showView(viewId) {
        document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
        document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));
        
        const targetView = document.getElementById(viewId);
        if(targetView) {
            targetView.classList.add('active');
        }
        
        if (event && event.target && event.target.classList) {
            event.target.classList.add('active');
        }

        // --- Execute specific initialization logic based on view ---
        if (viewId === 'v-supply-nat') {
          if(typeof updateNationalTopChart === 'function') {
            updateNationalTopChart();
            updateOperationSizes();
            drawEcoImpactCharts();
            drawMarketSectorsPie();
            drawDownstreamPie();
            drawDownstreamSection();
            drawIndustryOccupations();
            drawCommodityMap();
            loadRockTypePie();
            if(typeof loadNationalPopulationIfNeeded === 'function') loadNationalPopulationIfNeeded();
            
            if (typeof isFirstNationalVisit === 'function' && isFirstNationalVisit()) {
              drawNationalUnitValueMaps();
              setTimeout(() => { if(typeof drawNationalQuantityMaps === 'function') drawNationalQuantityMaps(); }, 300);
              markNationalVisited();
            } else if (typeof drawNationalQuantityMaps === 'function') {
              drawNationalQuantityMaps();
              setTimeout(() => { if(typeof drawNationalUnitValueMaps === 'function') drawNationalUnitValueMaps(); }, 150);
            }
            if(typeof drawNationalDistanceMaps === 'function') drawNationalDistanceMaps();
          }
        }
        
        if (viewId === 'v-supply-state') {
          const sel = document.getElementById("stateSelect");
          const met = document.getElementById("metricSelect");
          if (sel && sel.value && met && met.value && typeof updateChart === 'function') {
            setTimeout(updateChart, 50);
          }
        }
        
        if (viewId === 'v-supply-prod') {
          if (typeof loadProducers === 'function') loadProducers();
          if (typeof loadAllProducers === 'function') loadAllProducers();
        }

        if (viewId === 'v-bus-imports') {
          if (typeof loadImports === 'function') loadImports();
        }

        if (viewId === 'v-sust-end') {
          setTimeout(() => {
            if (typeof initEndLifeMap === 'function') initEndLifeMap();
            if (typeof endLifeMap !== 'undefined' && endLifeMap.invalidateSize) endLifeMap.invalidateSize();
          }, 300);
        }

        if (viewId === 'v-work-int') {
          setTimeout(() => {
            if (typeof initInternshipsMap === 'function') initInternshipsMap();
            if (window.internshipsMap && window.internshipsMap.invalidateSize) window.internshipsMap.invalidateSize();
          }, 300);
        }

        if (viewId === 'v-work-schools') {
          if (typeof loadMiningSchools === 'function') loadMiningSchools();
        }

        setTimeout(() => {
            window.dispatchEvent(new Event('resize'));
            if(typeof map !== 'undefined' && map.invalidateSize) map.invalidateSize();
            if(typeof producersMapAll !== 'undefined' && producersMapAll.invalidateSize) producersMapAll.invalidateSize();
            if(typeof endLifeMap !== 'undefined' && endLifeMap.invalidateSize) endLifeMap.invalidateSize();
            if(typeof internMap !== 'undefined' && internMap.invalidateSize) internMap.invalidateSize();
            if(typeof usPopMap !== 'undefined' && usPopMap.invalidateSize) usPopMap.invalidateSize();
            if(typeof usChgMap !== 'undefined' && usChgMap.invalidateSize) usChgMap.invalidateSize();
        }, 100);
    }
  




    if (typeof google === 'undefined' || !google.script || !google.script.run) {
      console.log('[Local Dev] Loading google.script.run polyfill');

      window.google = window.google || {};
      google.script = google.script || {};

      function createRunner(successHandler, failureHandler) {
        return new Proxy({}, {
          get: function (target, prop) {
            if (prop === 'withSuccessHandler') return function (handler) { return createRunner(handler, failureHandler); };
            if (prop === 'withFailureHandler') return function (handler) { return createRunner(successHandler, handler); };

            return function (...args) {
              console.log(`[Local Dev] ${prop}(${JSON.stringify(args).slice(0, 100)}...)`);
              fetch(`/api/${prop}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ args }) })
                .then(res => res.json())
                .then(data => { if (successHandler) successHandler(data); })
                .catch(err => { if (failureHandler) failureHandler(err); });
            };
          }
        });
      }

      google.script.run = createRunner(null, null);
    }
  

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
        // Initial setup for the checkboxes
        setTimeout(() => {
            const cbS = document.getElementById("stateShowGDP");
            if(cbS && sm) cbS.checked = (sm.value === "Total Value");
            const cbN = document.getElementById("natShowGDP");
            if(cbN && nm) cbN.checked = (nm.value === "Total Value");
        }, 100);
    });
  

    google.charts.load('current', { packages: ['corechart', 'geochart'] });

    function showNoData(divId, text) {
      const el = document.getElementById(divId);
      if (el) el.innerHTML = `<div class="small-note">${text}</div>`;
    }
  



    // --- Canonical mapping helpers ---
    function canonCommodity(name) {
      const s = String(name || "")
        .toLowerCase()
        .replace(/[,&]/g, "")     // remove commas and ampersands
        .replace(/\s+/g, " ")
        .trim();
      // map synonyms to stable keys
      if (s === "sand and gravel" || s === "sand gravel") return "sand_gravel";
      if (s === "stone crushed" || s === "crushed stone") return "crushed_stone";
      if (s === "rca") return "rca";
      if (s === "rap") return "rap";
      return s;
    }

    const MATERIALS = [
      { key: "sand_gravel", label: "Sand & Gravel" },
      { key: "crushed_stone", label: "Crushed Stone" },
      { key: "rca", label: "RCA" },
      { key: "rap", label: "RAP" }
    ];

    function parseSafeNumber(v) {
      if (v === undefined || v === null) return 0;
      if (typeof v === "number" && isFinite(v)) return v;
      const num = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
      return isNaN(num) ? 0 : num;
    }

    // Set to true only after the foreground version works
    const USE_OVERLAY_TOTAL = false;

    function drawChart(dataArray, metric, gdpMapOrRows) {
      const fgDiv = document.getElementById('chart_fg');
      const bgDiv = document.getElementById('chart_total_bg');

      if (bgDiv) { bgDiv.style.zIndex = 1; bgDiv.style.display = 'none'; bgDiv.innerHTML = ''; }
      if (fgDiv) { fgDiv.style.zIndex = 2; fgDiv.innerHTML = ''; }

      // ---- normalize inputs ----
      const clean = (Array.isArray(dataArray) ? dataArray : [])
        .filter(r => r && r.year != null && r.commodity != null)
        .map(r => ({
          year: Number(String(r.year).replace(/\D/g, '')),
          key: canonCommodity(r.commodity),
          val: parseSafeNumber(r.value)
        }))
        .filter(r => Number.isFinite(r.year) && Number.isFinite(r.val));

      if (!clean.length) { showNoData('chart_fg', 'No valid data found.'); return; }

      // GDP can arrive as a map {year:number -> value} or as array of rows
      const gdpMap = {};
      if (Array.isArray(gdpMapOrRows)) {
        gdpMapOrRows.forEach(r => {
          const y = Number(r.Year ?? r.year);
          const v = Number(r.Billions_USD ?? r.billions_usd ?? r.value);
          if (Number.isFinite(y) && Number.isFinite(v)) gdpMap[y] = v;
        });
      } else if (gdpMapOrRows && typeof gdpMapOrRows === 'object') {
        Object.keys(gdpMapOrRows).forEach(k => {
          const y = Number(k), v = Number(gdpMapOrRows[k]);
          if (Number.isFinite(y) && Number.isFinite(v)) gdpMap[y] = v;
        });
      }

      const years = [...new Set(clean.map(r => r.year))].sort((a, b) => a - b);
      const sum = (y, k) => clean.reduce((s, r) => (r.year === y && r.key === k) ? s + r.val : s, 0);

      const rows = years.map(y => {
        const sand = sum(y, 'sand_gravel');
        const stone = sum(y, 'crushed_stone');
        const total = sand + stone;
        const gdp = gdpMap[y] ?? null; // null keeps gaps for pre-1997
        return [String(y), sand, stone, total, gdp];
      });

      // ---------- BACKGROUND: Total ----------
      const bgTable = new google.visualization.DataTable();
      bgTable.addColumn('string', 'Year');
      bgTable.addColumn('number', 'Total');
      bgTable.addColumn({ type: 'string', role: 'style' });
      bgTable.addRows(rows.map(r => [
        r[0], r[3], 'color: #FFB74D; opacity: 0.38; stroke-width: 0;'
      ]));

      let yLabel = metric;
      if (metric === 'Production') yLabel += ' (Million tons)';
      if (metric === 'Total Value') yLabel += ' (Million $)';
      if (metric === 'Unit Value') yLabel += ' ($/ton)';

      const allVals = [];
      rows.forEach(r => { allVals.push(r[1], r[2]); if (metric !== 'Unit Value') allVals.push(r[3]); });
      const yMax = Math.max(0, ...allVals);
      const viewMax = yMax > 0 ? yMax * 1.10 : 1;

      const showEvery = Math.max(1, Math.ceil(years.length / 12));
      const xTicks = years.filter((_, i) => i % showEvery === 0).map(String);

      const chartArea = { left: 75, top: 20, right: 60, bottom: 60, backgroundColor: 'transparent' }; // extra right for GDP axis
      const MATCHED_GROUP_WIDTH = '78%';

      const bgOptions = {
        legend: 'none',
        bar: { groupWidth: MATCHED_GROUP_WIDTH },
        isStacked: false,
        chartArea,
        backgroundColor: 'transparent',
        hAxis: { textPosition: 'none', baselineColor: 'transparent', gridlines: { color: 'transparent' } },
        vAxis: { title: '', textPosition: 'none', viewWindow: { min: 0, max: viewMax }, baselineColor: 'transparent', gridlines: { color: 'transparent' } },
        enableInteractivity: false
      }
      // ---------- FOREGROUND: S&G + Stone (bars) + GDP (line) ----------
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
      }

      // draw background total (except for Unit Value where total is meaningless)
      if (metric !== 'Unit Value') {
        bgDiv.style.display = 'block';
        try { new google.visualization.ColumnChart(bgDiv).draw(bgTable, bgOptions); }
        catch (e) { console.error('BG draw error:', e); bgDiv.style.display = 'none'; }
      } else {
        bgDiv.style.display = 'none';
      }

      try { new google.visualization.ComboChart(fgDiv).draw(fgTable, fgOptions); }
      catch (e) { console.error('FG draw error:', e); showNoData('chart_fg', 'Unable to draw chart.'); }

      document.getElementById('agg_header').textContent =
        'Production of Sand & Gravel and Crushed Stone (USGS Estimate)';

      // Custom legend: include Total except for Unit Value; always include GDP
      renderAggLegend(metric, { sand: '#6699FF', stone: '#FF6666', total: '#FFB74D', gdp: '#2E7D32' }, /*showGDP=*/true);
    }



    // Unified custom legend
    function renderAggLegend(metric, colors, showGDP) {
      const wrap = document.getElementById('agg_legend');
      if (!wrap) return;

      const chip = (color, label) =>
        `<span style="display:inline-flex;align-items:center;gap:6px;margin-right:14px;">
       <span style="width:18px;height:12px;background:${color};
         display:inline-block;border:1px solid #bbb;"></span>
       <span>${label}</span>
     </span>`;

      wrap.innerHTML =
        chip(colors.sand, 'Sand & Gravel') +
        chip(colors.stone, 'Crushed Stone') +
        (metric === 'Unit Value' ? '' : chip(colors.total, 'Total')) +
        (showGDP ? chip(colors.gdp || '#2E7D32', 'State GDP') : '');
    }



    // --- DRAW RECYCLE CHART (years from recycle rows only, custom colors) ---
    function drawRecycleChart(dataArray, metric) {
      try {
        // keep only RCA/RAP rows
        const recRows = (dataArray || [])
          .filter(r => r && r.year && !isNaN(Number(r.year)))
          .map(r => ({
            year: Number(String(r.year).replace(/\D/g, "")),
            key: canonCommodity(r.commodity),
            value: parseSafeNumber(r.value)
          }))
          .filter(r => r.key === "rca" || r.key === "rap");

        if (!recRows.length) {
          showNoData("recycle_chart_div", "No recycled data for the selected state/metric.");
          return;
        }

        // years only from recycle rows
        const years = [...new Set(recRows.map(r => r.year))].sort((a, b) => a - b);
        const includeTotal = metric === "Production" || metric === "Total Value";

        const header = ["Year", "RCA", "RAP"];
        if (includeTotal) header.push("Total");
        const table = [header];

        const sum = arr => arr.reduce((a, b) => a + (isFinite(b) ? b : 0), 0);

        years.forEach(y => {
          const rcaVal = sum(recRows.filter(r => r.year === y && r.key === "rca").map(r => r.value));
          const rapVal = sum(recRows.filter(r => r.year === y && r.key === "rap").map(r => r.value));
          const row = [String(y), rcaVal, rapVal];
          if (includeTotal) row.push(rcaVal + rapVal);
          table.push(row);
        });

        const data = google.visualization.arrayToDataTable(table);

        let yLabel = metric;
        if (metric === "Production") yLabel += " (Million tons)";
        if (metric === "Total Value") yLabel += " (Million $)";
        if (metric === "Unit Value") yLabel += " ($/ton)";

        // Colors: cement green for RCA, aged asphalt for RAP, neutral gray for Total
        const cementGreen = "#6E8B3D";
        const agedAsphalt = "#4A4A4A";
        const totalGray = "#A3A3A3";
        const colors = includeTotal ? [cementGreen, agedAsphalt, totalGray] : [cementGreen, agedAsphalt];

        const options = {
          legend: { position: "top" },
          bar: { groupWidth: "80%" }, // slightly wider bars
          isStacked: false,
          colors,
          hAxis: {
            title: "Year",
            format: "####",
            textStyle: { fontSize: 11 }
          },
          vAxis: {
            title: yLabel,
            viewWindow: { min: 0 },
            textStyle: { fontSize: 11 }
          },
          // Tighten margins so the chart fills the container
          chartArea: {
            left: 50,
            right: 10,
            top: 25,
            bottom: 50,
            width: "95%",
            height: "85%"
          }
        };

        new google.visualization.ColumnChart(
          document.getElementById("recycle_chart_div")
        ).draw(data, options);

      } catch (err) {
        console.error("drawRecycleChart error:", err);
        showNoData("recycle_chart_div", "Unable to draw recycled chart.");
      }
    }

    function drawNapaRapChart(state) {
      // Ask Apps Script for NAPA rows for this state
      google.script.run.withSuccessHandler(function (rows) {
        try {
          const divId = 'napa_rap_chart';

          if (!Array.isArray(rows) || rows.length === 0) {
            showNoData(divId, `No NAPA RAP data for ${state}.`);
            return;
          }

          // Normalize and keep only 2021..2023 years we care about
          const safeNum = v => {
            if (v === null || v === undefined) return null;
            const s = String(v).trim();
            if (s === '*' || s === '') return null;
            const n = Number(s.replace(/[^0-9.\-]/g, ''));
            return Number.isFinite(n) ? n : null;
          };

          // Collect by year
          const byYear = {};
          rows.forEach(r => {
            const y = Number(r.Year);
            if (![2021, 2022, 2023].includes(y)) return;

            byYear[y] = byYear[y] || {
              year: String(y),
              acc_rep: null,
              acc_est: null,
              used_rep: null,
              used_est: null
            };

            byYear[y].acc_rep = safeNum(r['Reported Tons Accepted (M Tons)']);
            byYear[y].acc_est = safeNum(r['Estimated Tons Accepted (M Tons)']);
            byYear[y].used_rep = safeNum(r['Reported Tons Used in HMA/WMA (M Tons)']);
            byYear[y].used_est = safeNum(r['Estimated Tons Used in HMA/WMA (M Tons)']);
          });

          const years = [2021, 2022, 2023].filter(y => byYear[y]); // only years we have
          if (years.length === 0) {
            showNoData(divId, `No NAPA RAP data for ${state}.`);
            return;
          }

          // Build DataTable: 4 series per year
          const dt = new google.visualization.DataTable();
          dt.addColumn('string', 'Year');
          dt.addColumn('number', 'Accepted (Reported)');
          dt.addColumn('number', 'Accepted (Estimated)');
          dt.addColumn('number', 'Used in HMA/WMA (Reported)');
          dt.addColumn('number', 'Used in HMA/WMA (Estimated)');

          years.forEach(y => {
            const r = byYear[y];
            dt.addRow([
              r.year,
              r.acc_rep,
              r.acc_est,
              r.used_rep,
              r.used_est
            ]);
          });

          // Colors: Accepted = green pair, Used = orange pair
          const colors = ['#6E8B3D', '#A4C06A', '#FF9800', '#FFCC80'];

          const options = {
            title: 'RAP Accepted vs Used (NAPA)',
            legend: { position: 'top' },
            bar: { groupWidth: '70%' },   // matches your other charts
            isStacked: false,
            colors,
            hAxis: { title: 'Year' },
            vAxis: { title: 'Million tons' },
            chartArea: { left: 60, top: 50, right: 20, bottom: 60 }
          };

          const chart = new google.visualization.ColumnChart(document.getElementById(divId));
          chart.draw(dt, options);

        } catch (e) {
          console.error('drawNapaRapChart error:', e);
          showNoData('napa_rap_chart', 'Unable to draw RAP chart.');
        }
      }).getNAPAData(state);
    }


    function updateChart() {
      const state = document.getElementById("stateSelect")?.value;
      const metric = document.getElementById("metricSelect")?.value;
      if (!state || !metric) return;

      google.script.run
        .withSuccessHandler(function (rows) {
          const haveRows = Array.isArray(rows) && rows.length > 0;

          // Always refresh the non-chart sections
          updateCountySection();
          updateRanking();
          updateShippingTable(state);
          updateMine(state);
          updateProducers(state);
          updateASCE(state);

          // If no time-series data, show messages, draw NAPA only, and stop
          if (!haveRows) {
            showNoData('chart_fg', 'No time-series data for this state/metric.');
            showNoData('recycle_chart_div', 'No recycled data for the selected state/metric.');
            try { drawNapaRapChart(state); } catch (e) {
              console.error('drawNapaRapChart failed:', e);
              showNoData('napa_rap_chart', 'Unable to draw RAP chart.');
            }
            return;
          }

          // Fetch GDP and then draw everything
          google.script.run
            .withSuccessHandler(function (gdpRows) {
              // Build { [year:number]: gdp:number } with numeric keys/values
              const gdpMap = {};
              (Array.isArray(gdpRows) ? gdpRows : []).forEach(r => {
                const y = Number(r.Year ?? r.year);
                const v = Number(
                  r.Billions_USD ?? r.billions_usd ?? r.value
                );
                if (Number.isFinite(y) && Number.isFinite(v)) gdpMap[y] = v;
              });
              console.log('GDP years available:', Object.keys(gdpMap));

              const drawAll = () => {
                try { drawChart(rows, metric, gdpMap); }
                catch (e) { console.error('drawChart failed:', e); showNoData('chart_fg', 'Unable to draw chart.'); }

                try { drawRecycleChart(rows, metric); }
                catch (e) { console.error('drawRecycleChart failed:', e); showNoData('recycle_chart_div', 'Unable to draw recycled chart.'); }

                try { drawNapaRapChart(state); }
                catch (e) { console.error('drawNapaRapChart failed:', e); showNoData('napa_rap_chart', 'Unable to draw RAP chart.'); }
              };

              if (!google || !google.visualization || !google.visualization.DataTable) {
                google.charts.setOnLoadCallback(drawAll);
              } else {
                drawAll();
              }
            })
            .withFailureHandler(function (err) {
              console.error('getStateGDP failed:', err);

              // Draw without GDP if GDP fetch fails
              const drawAll = () => {
                try { drawChart(rows, metric, {}); } // pass empty map
                catch (e) { console.error('drawChart failed:', e); showNoData('chart_fg', 'Unable to draw chart.'); }

                try { drawRecycleChart(rows, metric); }
                catch (e) { console.error('drawRecycleChart failed:', e); showNoData('recycle_chart_div', 'Unable to draw recycled chart.'); }

                try { drawNapaRapChart(state); }
                catch (e) { console.error('drawNapaRapChart failed:', e); showNoData('napa_rap_chart', 'Unable to draw RAP chart.'); }
              };

              if (!google || !google.visualization || !google.visualization.DataTable) {
                google.charts.setOnLoadCallback(drawAll);
              } else {
                drawAll();
              }
            })
            .getStateGDP(state);
        })
        .withFailureHandler(function (err) {
          console.error('getDataForStateAndMetric failed:', err);
          showNoData('chart_fg', 'Error loading data.');
          showNoData('recycle_chart_div', 'Error loading data.');
          showNoData('napa_rap_chart', 'Error loading NAPA RAP data.');
          updateCountySection();
          updateRanking();
          updateShippingTable(state);
          updateMine(state);
          updateProducers(state);
          updateASCE(state);
        })
        .getDataForStateAndMetric(state, metric);
    }

    // --- Counties section ---

    // ---------- FIPS for filtering national counties GeoJSON ----------
    const STATE_FIPS = {
      "Alabama": "01", "Alaska": "02", "Arizona": "04", "Arkansas": "05", "California": "06", "Colorado": "08",
      "Connecticut": "09", "Delaware": "10", "Florida": "12", "Georgia": "13", "Hawaii": "15", "Idaho": "16",
      "Illinois": "17", "Indiana": "18", "Iowa": "19", "Kansas": "20", "Kentucky": "21", "Louisiana": "22",
      "Maine": "23", "Maryland": "24", "Massachusetts": "25", "Michigan": "26", "Minnesota": "27", "Mississippi": "28",
      "Missouri": "29", "Montana": "30", "Nebraska": "31", "Nevada": "32", "New Hampshire": "33", "New Jersey": "34",
      "New Mexico": "35", "New York": "36", "North Carolina": "37", "North Dakota": "38", "Ohio": "39", "Oklahoma": "40",
      "Oregon": "41", "Pennsylvania": "42", "Rhode Island": "44", "South Carolina": "45", "South Dakota": "46",
      "Tennessee": "47", "Texas": "48", "Utah": "49", "Vermont": "50", "Virginia": "51", "Washington": "53",
      "West Virginia": "54", "Wisconsin": "55", "Wyoming": "56"
    };

    // ---------- Data aggregation from "County" sheet ----------
    // metricKey: "Production (Total Tons)" | "Permit Acres" | "Number of Permits" | "Employment"
    // also "Population" | "% Population Change"
    function loadCountyAgg(state, metricKey, cb) {
      // Natural-resource metrics from County sheet
      if (
        metricKey === 'Production (Total Tons)' ||
        metricKey === 'Permit Acres' ||
        metricKey === 'Number of Permits' ||
        metricKey === 'Employment'
      ) {
        google.script.run.withSuccessHandler(function (rows) {
          const out = {}; // {year -> { county -> value }}
          (rows || []).forEach(r => {
            const y = Number(r.Year);
            if (!Number.isFinite(y)) return;

            const county = String(r.County || '').trim();
            if (!county) return;

            let val = 0;
            if (metricKey === 'Permit Acres') {
              val = Number(r['Permit Acres'] || r['Permit Acres '] || 0);
            } else if (metricKey === 'Number of Permits') {
              val = 1; // count rows
            } else if (metricKey === 'Employment') {
              const n = Number(String(r['Number of Employees'] || r['Employees'] || r['Employment'] || '').replace(/[^0-9.\-]/g, ''));
              val = Number.isFinite(n) ? n : 0;
            } else {
              val = Number(r['Production (Total Tons)'] || 0);
            }

            out[y] = out[y] || {};
            out[y][county] = (out[y][county] || 0) + val;
          });

          cb(out);
        }).getCountyRows(state);

        return;
      }

      // Population metrics from Pop sheet
      if (metricKey === 'Population' || metricKey === '% Population Change') {
        google.script.run.withSuccessHandler(function (rows) {
          const byYear = {};
          const Y = 2024;

          let statePop = null;
          let stateChgPct = null;

          (rows || []).forEach(r => {
            const countyRaw = String(r.County || '').trim();
            const pop = Number(r.Pop_2024);
            const chgFrac = Number(r.Avg_Ann_Change);          // e.g., 0.03 means 3%
            const chgPct = Number.isFinite(chgFrac) ? chgFrac * 100 : null;

            if (!countyRaw) {
              if (Number.isFinite(pop)) statePop = pop;
              if (Number.isFinite(chgPct)) stateChgPct = chgPct;
              return;
            }

            const county = normCountyLabel(countyRaw, state);
            byYear[Y] = byYear[Y] || {};
            if (metricKey === 'Population' && Number.isFinite(pop)) byYear[Y][county] = pop;
            if (metricKey === '% Population Change' && Number.isFinite(chgPct)) byYear[Y][county] = chgPct;
          });

          byYear[Y] = byYear[Y] || {};
          if (metricKey === 'Population' && Number.isFinite(statePop)) byYear[Y]['__STATE__'] = statePop;
          if (metricKey === '% Population Change' && Number.isFinite(stateChgPct)) byYear[Y]['__STATE__'] = stateChgPct;

          cb(byYear);
        }).getPopulationRows(state);

        return;
      }
    }


    function updateCountySection() {
      // simply hooks the existing counties drawer
      try {
        drawStateCounties();
      } catch (e) {
        console.error('updateCountySection error:', e);
      }
    }

    // ---------- Fetch & filter GeoJSON to the state ----------
    async function fetchStateCountiesGeoJSON(state) {
      const fips = STATE_FIPS[state];
      if (!fips) return null;
      const url = "https://raw.githubusercontent.com/plotly/datasets/master/geojson-counties-fips.json";
      const gj = await fetch(url).then(r => r.json());
      gj.features = gj.features.filter(ft => ft?.properties?.STATE === fips);
      return gj;
    }

    // ---------- Color helpers (same spirit as US map) ----------
    function makeColor(val, min, max) {
      if (!Number.isFinite(val)) return '#f2f2f2';
      const t = (val - min) / (max - min || 1);          // 0..1
      // interpolate from #e6f0ff to #6699ff
      const a = { r: 230, g: 240, b: 255 }, b = { r: 102, g: 153, b: 255 };
      const r = Math.round(a.r + (b.r - a.r) * t);
      const g = Math.round(a.g + (b.g - a.g) * t);
      const bl = Math.round(a.b + (b.b - a.b) * t);
      return `rgb(${r},${g},${bl})`;
    }

    let nationalPopulationRendered = false;

    async function loadNationalPopulationIfNeeded() {
      if (nationalPopulationRendered) return;
      updateNationalPopulationSection();         // calls google.script.run -> draws both maps
      nationalPopulationRendered = true;
    }

    // Green scale for Population
    function makeGreen(val, min, max) {
      if (!Number.isFinite(val)) return '#f2f2f2';
      const t = (val - min) / (max - min || 1);
      const a = { r: 225, g: 245, b: 234 }; // #e1f5ea light
      const b = { r: 46, g: 125, b: 50 }; // #2e7d32 dark green
      const r = Math.round(a.r + (b.r - a.r) * t);
      const g = Math.round(a.g + (b.g - a.g) * t);
      const bl = Math.round(a.b + (b.b - a.b) * t);
      return `rgb(${r},${g},${bl})`;
    }

    // Diverging red→white→green for % change
    function makeDiverging(val, min, max) {
      if (!Number.isFinite(val)) return '#f2f2f2';
      // center at 0
      const span = Math.max(Math.abs(min), Math.abs(max)) || 1;
      const t = Math.max(-1, Math.min(1, val / span)); // -1..+1
      if (t === 0) return '#ffffff';
      if (t < 0) {
        // red side (#d73027 -> #ffffff)
        const k = (t + 1); // 0..1
        const a = { r: 215, g: 48, b: 39 };
        const b = { r: 255, g: 255, b: 255 };
        const r = Math.round(a.r + (b.r - a.r) * k);
        const g = Math.round(a.g + (b.g - a.g) * k);
        const bl = Math.round(a.b + (b.b - a.b) * k);
        return `rgb(${r},${g},${bl})`;
      } else {
        // green side (#ffffff -> #1a9850)
        const k = t; // 0..1
        const a = { r: 255, g: 255, b: 255 };
        const b = { r: 26, g: 152, b: 80 };
        const r = Math.round(a.r + (b.r - a.r) * k);
        const g = Math.round(a.g + (b.g - a.g) * k);
        const bl = Math.round(a.b + (b.b - a.b) * k);
        return `rgb(${r},${g},${bl})`;
      }
    }


    function renderCountyLegend(min, max, unitLabel, palette/* 'diverging' | 'green' | 'blue' */) {
      const el = document.getElementById('countyLegend');
      if (!el) return;

      const fmtPct = (v) => {
        const x = Number(v);
        return (Object.is(x, -0) ? 0 : x).toFixed(2) + '%';
      };

      const isPctPalette = (palette === 'diverging');
      const minTxt = isPctPalette ? fmtPct(min) : Number(min).toLocaleString();
      const maxTxt = isPctPalette ? fmtPct(max) : Number(max).toLocaleString();

      // pick gradient based on palette
      let gradCss;
      if (palette === 'diverging') {
        gradCss = 'linear-gradient(to right, rgb(215,48,39), #ffffff, rgb(26,152,80))';
      } else if (palette === 'blue') {
        // light → deep blue
        gradCss = 'linear-gradient(to right, rgb(240,244,255), rgb(64,104,255))';
      } else {
        // green (Population)
        gradCss = 'linear-gradient(to right, rgb(225,245,234), rgb(46,125,50))';
      }

      el.innerHTML = `
    <div class="county-legend" style="background:#fff;border:1px solid #ccc;border-radius:6px;padding:8px 10px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
      <div style="font-weight:600; margin-bottom:6px;">2024</div>
      <div style="width:220px;height:12px;border-radius:6px;background:${gradCss};margin:4px 0 6px 0;"></div>
      <div style="display:flex; justify-content:space-between; font-size:12px;">
        <span>${minTxt}</span><span>${maxTxt}</span>
      </div>
      <div style="margin-top:4px; color:#555; font-size:12px;">${unitLabel}</div>
    </div>`;
    }




    // ---------- Draw choropleth and bar ----------
    let countyMap, countyLayer;

    function makeBlue(v, min, max) {
      if (v == null || !Number.isFinite(v)) return '#f0f4ff';
      const f = (v - min) / (max - min);
      const c = Math.max(0, Math.min(1, f));
      const blue = Math.floor(255 - c * 150);
      return `rgb(${blue}, ${blue + 40}, 255)`; // light-to-deep blue
    }

    async function drawStateCounties() {
      // 1) read inputs
      const state = document.getElementById('stateSelect')?.value || 'Pennsylvania';
      const metricSel = document.getElementById('countyMetric')?.value || 'Population';

      const unitLabelBase =
        metricSel === 'Population' ? 'People' :
          metricSel === '% Population Change' ? 'Percent' :
            metricSel === 'Permit Acres' ? 'Acres' :
              metricSel === 'Number of Permits' ? 'Permits' :
                metricSel === 'Employment' ? 'Employees' : 'Tons';

      // 2) tooltip styling
      const tip = document.getElementById('countyHover');
      if (tip) {
        tip.style.background = '#fff';
        tip.style.border = '1px solid #999';
        tip.style.boxShadow = '0 2px 6px rgba(0,0,0,0.25)';
        tip.style.fontSize = '12px';
        tip.style.padding = '4px 6px';
        tip.style.zIndex = '10000';
      }

      // 3) load data through unified helper
      loadCountyAgg(state, metricSel, async (agg) => {
        // 1) current year values
        const years = Object.keys(agg).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
        const yearLatest = years.at(-1);
        const byCountyNow = (yearLatest ? agg[yearLatest] : {}) || {};

        // snapshot only for Population / % Change
        const isSnapshotMetric = (metricSel === 'Population' || metricSel === '% Population Change');

        // build the bar-data object depending on metric and selected county
        const buildBarData = (county) => {
          if (isSnapshotMetric) {
            // one-year container so the bar draws a single column (2024)
            return { 2024: { ...byCountyNow, '__STATE__': statewideVal } };
          }
          // for historic metrics return the full year->county map from County sheet
          return agg;
        };

        // 2) normalize % change (fractions -> percent points)
        const isPct = (metricSel === '% Population Change');
        if (isPct) {
          Object.keys(byCountyNow).forEach(k => {
            if (k !== '__STATE__') byCountyNow[k] = toPercentPoints(byCountyNow[k]);
          });
          if ('__STATE__' in byCountyNow) {
            byCountyNow['__STATE__'] = toPercentPoints(byCountyNow['__STATE__']);
          }
        }


        // 3) scale values for legend/color (exclude __STATE__)
        const valsForScale = Object.entries(byCountyNow)
          .filter(([k, v]) => k !== '__STATE__' && Number.isFinite(v))
          .map(([, v]) => v);

        // 4) color function
        const colorFn = isPct ? makeDiverging : (metricSel === 'Population' ? makeGreen : makeColor);

        const palette =
          metricSel === '% Population Change' ? 'diverging' :
            metricSel === 'Population' ? 'green' :
              'blue';

        // 5) statewide value for bar
        let statewideVal;
        if ('__STATE__' in byCountyNow && Number.isFinite(byCountyNow['__STATE__'])) {
          statewideVal = byCountyNow['__STATE__'];
        } else {
          statewideVal = isPct
            ? (valsForScale.length ? valsForScale.reduce((a, b) => a + b, 0) / valsForScale.length : 0)
            : valsForScale.reduce((a, b) => a + b, 0);
        }

        // 6) fetch geojson and init map
        const gj = await fetchStateCountiesGeoJSON(state);
        const mapDiv = document.getElementById('countyMap');
        mapDiv.innerHTML = '';
        if (!gj || !gj.features?.length) {
          mapDiv.innerHTML = '<div style="padding:8px;color:#555;">County map unavailable.</div>';
          return;
        }

        if (typeof countyMap !== 'undefined' && countyMap) {
          countyMap.remove();
          countyMap = null;
        }
        countyMap = L.map('countyMap', {
          attributionControl: false,
          zoomControl: false,
          dragging: false,
          scrollWheelZoom: false,
          doubleClickZoom: false,
          touchZoom: false,
          boxZoom: false,
          keyboard: false
        });

        const tmpLayer = L.geoJSON(gj);
        const bounds = tmpLayer.getBounds();
        const area = (bounds.getNorthEast().lat - bounds.getSouthWest().lat) *
          (bounds.getNorthEast().lng - bounds.getSouthWest().lng);
        const geoPad = area < 1 ? 0.15 : area < 3 ? 0.10 : 0.06;
        countyMap.fitBounds(bounds.pad(geoPad));

        // 7) legend domain
        let min = 0, max = 1;
        if (valsForScale.length) {
          if (isPct) {
            const span = Math.max(...valsForScale.map(v => Math.abs(v)));
            min = -span; max = span;
          } else {
            min = Math.min(...valsForScale);
            max = Math.max(...valsForScale);
            if (min === max) max = min + 1;
          }
        }

        // 8) draw counties
        if (typeof countyLayer !== 'undefined' && countyLayer) countyLayer.remove();
        countyLayer = L.geoJSON(gj, {
          style: (ft) => {
            const name = normCountyLabel(ft.properties?.NAME || '', state);
            const val = byCountyNow[name];
            return {
              color: '#666',
              weight: 0.7,
              fillOpacity: 0.92,
              fillColor: colorFn(val, min, max)
            };
          },
          onEachFeature: (ft, layer) => {
            const countyName = normCountyLabel(ft.properties?.NAME || '', state);
            const vNow = byCountyNow[countyName];

            layer.on('mousemove', (e) => {
              const tip = document.getElementById('countyHover');
              if (!tip) return;
              const rect = countyMap.getContainer().getBoundingClientRect();
              tip.style.left = (e.originalEvent.clientX - rect.left + 12) + 'px';
              tip.style.top = (e.originalEvent.clientY - rect.top + 8) + 'px';
              const txt = isPct ? (Number(vNow ?? 0)).toFixed(2) + '%' : Number(vNow ?? 0).toLocaleString();
              tip.innerHTML = `<b>${countyName} County</b><br>${txt}${isPct ? '' : ' ' + unitLabelBase}`;
              tip.style.display = 'block';
            });
            layer.on('mouseout', () => {
              const tip = document.getElementById('countyHover');
              if (tip) tip.style.display = 'none';
            });
            layer.on('click', () => {
              selectedCounty = countyName;
              updateCountyResetBtn();
              // use the selected county AND the right bar-agg
              const barAgg = buildBarData(countyName);
              drawCountyHistoryBar(
                state,
                countyName,
                barAgg,
                metricSel,
                unitLabelBase,
                isPct);
            });
          }
        }).addTo(countyMap);

        // 9) legend
        renderCountyLegend(min, max, unitLabelBase, palette);

        // 10) bar + reset
        selectedCounty = null;
        ensureCountyResetControl(() => {
          selectedCounty = null;
          updateCountyResetBtn();
          drawCountyHistoryBar(
            state,
            null,
            buildBarData(null),
            metricSel,
            unitLabelBase,
            isPct);
        });
        updateCountyResetBtn();

        drawCountyHistoryBar(state, null, buildBarData(null), metricSel, unitLabelBase, isPct);

        // 11) click outside to reset
        countyMap.on('click', (ev) => {
          if (!ev.originalEvent.target.closest('.leaflet-interactive')) {
            selectedCounty = null;
            updateCountyResetBtn();
            drawCountyHistoryBar(
              state,
              null,
              buildBarData(null),
              metricSel,
              unitLabelBase,
              isPct);
          }
        });
      }); // end loadCountyAgg callback

    }


    function normCountyLabel(s, state) {
      let t = String(s || '').trim();
      // strip common suffixes users may keep in sheets
      t = t.replace(/\s+(County|Parish|Borough|Municipality|City and Borough|City)$/i, '');
      // Saint normalization
      t = t.replace(/^St\.\s/i, 'Saint ');
      // AK sometimes has "Census Area"
      if (state === 'Alaska') t = t.replace(/\s+Census Area$/i, '');
      return t;
    }

    function updateCountyResetBtn() {
      const btn = document.getElementById('countyResetBtn');
      if (!btn) return;
      btn.style.display = 'inline-block'; // always visible
    }

    function ensureCountyResetControl(onReset) {
      const title = document.getElementById('countyBarTitle');
      if (!title) return;

      let btn = document.getElementById('countyResetBtn');
      if (!btn) {
        btn = document.createElement('button');
        btn.id = 'countyResetBtn';
        btn.textContent = 'Statewide';
        btn.style.marginLeft = '8px';
        btn.style.fontSize = '12px';
        btn.style.padding = '2px 6px';
        title.appendChild(btn);
      }
      btn.onclick = onReset;          // refresh handler for current metric
      btn.style.display = 'inline-block';
    }



    // Bar chart per county (1971..present style; we have 2014, 2015, 2024 for now)
    function drawCountyHistoryBar(state, countyName, aggByYear, metricKey, unitLabel, isPct = false, isPop = false) {
      const div = document.getElementById('countyBar');
      const title = document.getElementById('countyBarTitle');

      // Keep a <span> for the heading so the reset button (a sibling) survives
      let heading = title.querySelector('#countyHeading');
      if (!heading) {
        heading = document.createElement('span');
        heading.id = 'countyHeading';
        title.prepend(heading); // ensure it stays before the reset button
      }
      heading.textContent = countyName
        ? `${countyName} County — ${metricKey}`
        : `Statewide — ${metricKey}`;

      const dt = new google.visualization.DataTable();
      dt.addColumn('string', 'Year');
      dt.addColumn('number', unitLabel);

      const years = Object.keys(aggByYear || {}).map(Number).sort((a, b) => a - b);
      const isSnapshot = (metricKey === 'Population' || metricKey === '% Population Change');

      if (isSnapshot) {
        const Y = 2024;
        const rowMap = (aggByYear && aggByYear[Y]) || {};
        const v = countyName ? Number(rowMap[countyName] || 0)
          : Number(rowMap['__STATE__'] || 0);
        dt.addRow([String(Y), v]);
      } else {
        years.forEach(y => {
          const byC = aggByYear[y] || {};
          const v = countyName ? Number(byC[countyName] || 0)
            : Object.values(byC).reduce((s, n) => s + Number(n || 0), 0);
          dt.addRow([String(y), v]);
        });
      }

      const opts = {
        legend: 'none',
        bar: { groupWidth: '70%' },
        colors: ['#6699FF'],
        hAxis: { title: 'Year' },
        vAxis: isPct
          ? {
            title: '%',
            // let it auto-scale; we only set the number format
            format: '#,##0.00'
          }
          : {
            title: unitLabel,
            viewWindow: { min: 0 },
            format: '#,##0'
          },
        chartArea: { left: 90, top: 20, right: 20, bottom: 60, backgroundColor: 'transparent' }
      };

      new google.visualization.ColumnChart(div).draw(dt, opts);
    }


    // ---- Ranking (2023) ----
    function updateRanking() {
      const state = document.getElementById("stateSelect").value;
      const metric = document.getElementById("rankingMetricSelect").value;

      // containers
      const elSand = document.getElementById('ranking_sand_chart');
      const elStone = document.getElementById('ranking_stone_chart');
      const elTotal = document.getElementById('ranking_total_chart');
      if (elSand) elSand.innerHTML = '';
      if (elStone) elStone.innerHTML = '';
      if (elTotal) elTotal.innerHTML = '';

      // helpers
      const rowHeight = 20;
      const chartPadding = 80;
      const hAxisFormat = "#,##0";

      function getValues(r, material) {
        if (metric === "Production") return Number(r[material] || 0);
        if (metric === "Total Value") return Number(r[material + "_value"] || 0);
        if (metric === "Unit Value") return Number(r[material + "_unit"] || 0);
        return 0;
      }
      function getXAxisTitle(m) {
        if (m === "Production") return "Million Tons";
        if (m === "Total Value") return "Million $";
        if (m === "Unit Value") return "$/Ton";
        if (m === "Population (2024)") return "People";
        if (m === "State GDP (2024)") return "Billions USD";
        if (m === "# Operations") return "Sites";
        return m;
      }
      function drawRankingBar(el, title, rows, valueField, unit, color, highlightState) {
        if (!el || !Array.isArray(rows)) return;

        const sorted = rows.slice().sort((a, b) => Number(b[valueField] || 0) - Number(a[valueField] || 0));
        const dt = new google.visualization.DataTable();
        dt.addColumn('string', 'State');
        dt.addColumn('number', unit);
        dt.addColumn({ type: 'string', role: 'style' });
        dt.addColumn({ type: 'string', role: 'annotation' });

        sorted.forEach((r, i) => {
          const isSel = String(r.State || r.state) === highlightState;
          const barColor = isSel ? '#000000' : color;
          const ann = isSel ? `#${i + 1}` : '';
          dt.addRow([String(r.State || r.state), Number(r[valueField] || 0), barColor, ann]);
        });

        const opts = {
          title,
          hAxis: { title: getXAxisTitle(metric), format: hAxisFormat },
          vAxis: { title: 'State', textStyle: { fontSize: 12 } },
          legend: { position: 'none' },
          bars: 'horizontal',
          bar: { groupWidth: '50%' },
          chartArea: { left: 100, top: 50, right: 20, bottom: 80 },
          height: sorted.length * rowHeight + chartPadding
        };
        new google.visualization.BarChart(el).draw(dt, opts);
      }

      // branch for new metrics
      if (metric === "Population (2024)") {
        google.script.run
          .withSuccessHandler(rows => {
            if (!rows || rows.length === 0) {
              showNoData('ranking_total_chart', 'No ranking data available.');
              return;
            }
            // draw single chart in total slot, clear others
            if (elSand) elSand.innerHTML = '';
            if (elStone) elStone.innerHTML = '';
            drawRankingBar(elTotal, 'Population by State - 2024', rows, 'Pop_2024', 'People', '#6699FF', state);
          })
          .withFailureHandler(e => {
            console.error('getStatePops2024 failed:', e);
            showNoData('ranking_total_chart', 'Error drawing Population chart');
          })
          .getStatePops2024();
        return;
      }

      if (metric === "State GDP (2024)") {
        google.script.run
          .withSuccessHandler(rows => {
            if (!rows || rows.length === 0) {
              showNoData('ranking_total_chart', 'No ranking data available.');
              return;
            }
            if (elSand) elSand.innerHTML = '';
            if (elStone) elStone.innerHTML = '';
            drawRankingBar(elTotal, 'State GDP - 2024', rows, 'Billions_USD', '$B', '#9966CC', state);
          })
          .withFailureHandler(e => {
            console.error('getStateGDP2024 failed:', e);
            showNoData('ranking_total_chart', 'Error drawing GDP chart');
          })
          .getStateGDP2024();
        return;
      }

      if (metric === "# Operations") {
        google.script.run
          .withSuccessHandler(rows => {
            if (!rows || rows.length === 0) {
              showNoData('ranking_sand_chart', 'No ranking data available.');
              showNoData('ranking_stone_chart', 'No ranking data available.');
              showNoData('ranking_total_chart', 'No ranking data available.');
              return;
            }
            const cs = rows.filter(r => r.Type === 'Crushed Stone').map(r => ({ State: r.State, Count: r.Count }));
            const sg = rows.filter(r => r.Type === 'Sand and gravel').map(r => ({ State: r.State, Count: r.Count }));
            const tt = rows.filter(r => r.Type === 'Total').map(r => ({ State: r.State, Count: r.Count }));

            drawRankingBar(elStone, 'Number of Operations - Crushed Stone', cs, 'Count', 'Sites', '#FF6666', state);
            drawRankingBar(elSand, 'Number of Operations - Sand & Gravel', sg, 'Count', 'Sites', '#6699FF', state);
            drawRankingBar(elTotal, 'Number of Operations - Total', tt, 'Count', 'Sites', '#9966CC', state);
          })
          .withFailureHandler(e => {
            console.error('getOperationCountsByState failed:', e);
            showNoData('ranking_sand_chart', 'Error drawing operations chart');
            showNoData('ranking_stone_chart', 'Error drawing operations chart');
            showNoData('ranking_total_chart', 'Error drawing operations chart');
          })
          .getOperationCountsByState();
        return;
      }

      // existing behavior for Production, Total Value, Unit Value
      google.script.run.withSuccessHandler(function (rankings) {
        try {
          if (!rankings || rankings.length === 0) {
            showNoData('ranking_sand_chart', 'No ranking data available.');
            showNoData('ranking_stone_chart', 'No ranking data available.');
            showNoData('ranking_total_chart', 'No ranking data available.');
            return;
          }

          const xTitle = getXAxisTitle(metric);

          // sand
          const sandData = new google.visualization.DataTable();
          sandData.addColumn('string', 'State');
          sandData.addColumn('number', metric);
          sandData.addColumn({ type: 'string', role: 'style' });
          sandData.addColumn({ type: 'string', role: 'annotation' });

          const sandSorted = [...rankings].sort((a, b) => getValues(b, "sand") - getValues(a, "sand"));
          sandSorted.forEach((r, i) => {
            const color = (r.state === state) ? '#000000' : '#6699FF';
            const annotation = (r.state === state) ? `#${i + 1}` : '';
            sandData.addRow([r.state, getValues(r, "sand"), color, annotation]);
          });

          const sandOptions = {
            title: `Sand & Gravel (${metric})`,
            hAxis: { title: xTitle, format: hAxisFormat },
            vAxis: { title: 'State', textStyle: { fontSize: 12 } },
            legend: { position: 'none' },
            bars: 'horizontal',
            bar: { groupWidth: '50%' },
            chartArea: { left: 100, top: 50, right: 20, bottom: 80 },
            height: sandSorted.length * rowHeight + chartPadding
          };
          new google.visualization.BarChart(elSand).draw(sandData, sandOptions);

          // stone
          const stoneData = new google.visualization.DataTable();
          stoneData.addColumn('string', 'State');
          stoneData.addColumn('number', metric);
          stoneData.addColumn({ type: 'string', role: 'style' });
          stoneData.addColumn({ type: 'string', role: 'annotation' });

          const stoneSorted = [...rankings].sort((a, b) => getValues(b, "stone") - getValues(a, "stone"));
          stoneSorted.forEach((r, i) => {
            const color = (r.state === state) ? '#000000' : '#FF6666';
            const annotation = (r.state === state) ? `#${i + 1}` : '';
            stoneData.addRow([r.state, getValues(r, "stone"), color, annotation]);
          });

          const stoneOptions = {
            title: `Crushed Stone (${metric})`,
            hAxis: { title: xTitle, format: hAxisFormat },
            vAxis: { title: 'State', textStyle: { fontSize: 12 } },
            legend: { position: 'none' },
            bars: 'horizontal',
            bar: { groupWidth: '50%' },
            chartArea: { left: 100, top: 50, right: 20, bottom: 80 },
            height: stoneSorted.length * rowHeight + chartPadding
          };
          new google.visualization.BarChart(elStone).draw(stoneData, stoneOptions);

          // total
          const totalData = new google.visualization.DataTable();
          totalData.addColumn('string', 'State');
          totalData.addColumn('number', metric);
          totalData.addColumn({ type: 'string', role: 'style' });
          totalData.addColumn({ type: 'string', role: 'annotation' });

          const totalSorted = [...rankings].map(r => ({
            state: r.state,
            total: getValues(r, "sand") + getValues(r, "stone")
          })).sort((a, b) => b.total - a.total);

          totalSorted.forEach((r, i) => {
            const color = (r.state === state) ? '#000000' : '#9966CC';
            const annotation = (r.state === state) ? `#${i + 1}` : '';
            totalData.addRow([r.state, r.total, color, annotation]);
          });

          const totalOptions = {
            title: `Total (${metric})`,
            hAxis: { title: xTitle, format: hAxisFormat },
            vAxis: { title: 'State', textStyle: { fontSize: 12 } },
            legend: { position: 'none' },
            bars: 'horizontal',
            bar: { groupWidth: '50%' },
            chartArea: { left: 100, top: 50, right: 20, bottom: 80 },
            height: totalSorted.length * rowHeight + chartPadding
          };
          new google.visualization.BarChart(elTotal).draw(totalData, totalOptions);

        } catch (e) {
          console.error("ranking handler error", e);
          showNoData('ranking_sand_chart', 'Error drawing Sand chart');
          showNoData('ranking_stone_chart', 'Error drawing Stone chart');
          showNoData('ranking_total_chart', 'Error drawing Total chart');
        }
      }).getRankingAllStates(metric);
    }


    // ---- Shipping Distances (CFS) ----
    function updateShippingTable(state) {
      google.script.run.withSuccessHandler(function (data) {
        try {
          const container = document.getElementById("shipping_table");
          const noDataDiv = document.getElementById("shipping_no_data");
          const commodities = [
            { key: "Natural sands", label: "Natural sands" },
            { key: "Gravel and crushed stone (excludes dolomite and slate)", label: "Gravel and crushed stone*" }
          ];
          const years = ["2017", "2022"];

          const hasData = commodities.some(c =>
            years.some(y => data && data[c.key] && data[c.key][y] && data[c.key][y] !== "NA")
          );

          if (!hasData) {
            container.innerHTML = "";
            noDataDiv.textContent = `No shipping distance data for ${state}.`;
            noDataDiv.style.display = "block";
            return;
          }
          noDataDiv.style.display = "none";

          let html = "<table><thead><tr><th>Commodity</th>";
          years.forEach(y => html += `<th>${y}</th>`);
          html += "</tr></thead><tbody>";

          commodities.forEach(c => {
            html += `<tr><td style="text-align:left;padding-left:8px;">${c.label}</td>`;
            years.forEach(y => {
              const val = (data && data[c.key] && data[c.key][y] !== undefined) ? data[c.key][y] : "NA";
              html += `<td>${val}</td>`;
            });
            html += "</tr>";
          });
          html += "</tbody></table>";
          html += `<div class="footnote">*Excludes dolomite and slate</div>`;
          container.innerHTML = html;
        } catch (e) {
          console.error("updateShippingTable error:", e);
        }
      }).getShippingData(state);
    }

    // ---- Mine & Employment (MSHA) ----
    function updateMine(state) {
      google.script.run.withSuccessHandler(function (result) {
        try {
          const mineDiv = document.getElementById("mine_div");
          let typeList = Object.entries(result.typeCounts || {}).map(([k, v]) => `<li>${k}: ${v}</li>`).join("");
          let opList = Object.entries(result.operationCounts || {}).map(([k, v]) => `<li>${k}: ${v}</li>`).join("");
          const empLine = result.employment ? `<p><strong>Employment:</strong> ${Number(result.employment).toLocaleString()}</p>` : "<p><strong>Employment:</strong> No data</p>";

          mineDiv.innerHTML = `
            <strong>By Mine Type:</strong>
            <ul>${typeList || "<li>No data</li>"}</ul>
            <strong>By Operation Type:</strong>
            <ul>${opList || "<li>No data</li>"}</ul>
            ${empLine}
          `;
        } catch (e) { console.error("mine handler error", e); }
      }).getMineAndEmployment(state);
    }

    // ---- ASCE Report Card ----
    function updateASCE(state) {
      google.script.run.withSuccessHandler(function (data) {
        const container = document.getElementById("asce_table");

        if (!data || data.length === 0) {
          container.innerHTML = `<div class="small-note">No ASCE report card data for ${state}.</div>`;
          return;
        }

        const year = data[0].year || "";
        const overall = data[0].overall || "N/A";
        const nationalOverall = "C";

        let overallBg = "";
        if (overall && overall !== "N/A" && overall !== "I") {
          const diff = compareGrades(overall, nationalOverall);
          if (diff > 0) overallBg = `style="background-color:rgba(0,200,0,${0.2 + diff * 0.1});"`;
          else if (diff < 0) overallBg = `style="background-color:rgba(255,0,0,${0.2 + Math.abs(diff) * 0.1});"`;
        }

        let html = "<table><thead><tr>" +
          "<th>Report Year</th><th>State Overall Score</th><th>Category</th><th>Rating</th><th>National Average</th>" +
          "</tr></thead><tbody>";

        data.forEach((r, i) => {
          const yearCell = (i === 0) ? `<td rowspan="${data.length}">${year}</td>` : "";
          const overallCell = (i === 0) ? `<td rowspan="${data.length}" ${overallBg}>${overall}</td>` : "";

          let catBg = "";
          if (r.score && r.score !== "I (Incomplete)" && r.score !== "N/A" && r.average) {
            const diff = compareGrades(r.score, r.average);
            if (diff > 0) catBg = `style="background-color:rgba(0,200,0,${0.2 + diff * 0.1});"`;
            else if (diff < 0) catBg = `style="background-color:rgba(255,0,0,${0.2 + Math.abs(diff) * 0.1});"`;
          }

          html += `<tr>
            ${yearCell}
            ${overallCell}
            <td ${catBg}>${r.category}</td>
            <td>${r.score}</td>
            <td>${r.average}</td>
          </tr>`;
        });

        html += "</tbody></table>";

        html += `<div class="footnote">
          <b>The 2025 National Overall Score for US Infrastructure is ${nationalOverall}</b><br>
          <span style="display:inline-block;width:16px;height:16px;background:rgba(0,200,0,0.4);margin-right:6px;"></span> Above National Average &nbsp;
          <span style="display:inline-block;width:16px;height:16px;background:rgba(255,0,0,0.4);margin-right:6px;"></span> Below National Average
        </div>`;

        container.innerHTML = html;
      }).getASCEReportCard(state);
    }

    function compareGrades(stateGrade, nationalGrade) {
      const scale = {
        "A+": 13, "A": 12, "A-": 11,
        "B+": 10, "B": 9, "B-": 8,
        "C+": 7, "C": 6, "C-": 5,
        "D+": 4, "D": 3, "D-": 2,
        "F": 1
      };
      const s = scale[stateGrade] || 0;
      const n = scale[nationalGrade] || 0;
      return s - n;
    }
  

    let stateProducersMap = null;
    let stateProducersLayer = null;
    let countiesLayer = null, districtsLayer = null;
    let currentProducers = [];
    let dropdownSelections = {
      business: new Set(),
      product: new Set(),
      county: new Set(),
      district: new Set()
    };

    // -------- ENTRY POINT --------
    function updateProducers(state) {
      google.script.run.withSuccessHandler(function (producers) {
        const title = document.getElementById("producersTitle");
        title.textContent = `Producers in ${state}`;
        const tableDiv = document.getElementById("producersTable");
        const mapDiv = document.getElementById("producersMap");

        if (!producers || producers.length === 0) {
          tableDiv.innerHTML = `<p>No producers found for ${state}.</p>`;
          if (stateProducersMap) { stateProducersMap.remove(); stateProducersMap = null; }
          return;
        }

        currentProducers = producers;

        // Initialize full selections
        dropdownSelections = {
          business: new Set(producers.map(p => p.business || "")),
          product: new Set(producers.map(p => p.product || "")),
          county: new Set(producers.map(p => p.county || "")),
          district: new Set(producers.map(p => p.district || ""))
        };

        renderProducersTableWithDropdowns(producers);
        wireTextFilters();
        drawProducersMapFiltered(producers);
      }).getProducersByState(state);
    }

    // -------- TEXT FILTERS --------
    function wireTextFilters() {
      const ids = ["filterBusiness", "filterCounty", "filterProduct", "filterDistrict"];
      ids.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.oninput = debounce(applyAllFiltersPipeline, 200);
      });
    }
    function debounce(fn, ms) {
      let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms); };
    }

    // -------- MAIN FILTER PIPELINE --------
    function applyAllFiltersPipeline() {
      // Always start from the full dataset
      const base = currentProducers;

      // Step 1. Apply text search
      const b = (document.getElementById("filterBusiness")?.value || "").trim().toLowerCase();
      const c = (document.getElementById("filterCounty")?.value || "").trim().toLowerCase();
      const p = (document.getElementById("filterProduct")?.value || "").trim().toLowerCase();
      const d = (document.getElementById("filterDistrict")?.value || "").trim().toLowerCase();

      const textFiltered = base.filter(r =>
        (!b || (r.business || "").toLowerCase().includes(b)) &&
        (!c || (r.county || "").toLowerCase().includes(c)) &&
        (!p || (r.product || "").toLowerCase().includes(p)) &&
        (!d || String(r.district || "").toLowerCase().includes(d))
      );

      // Step 2. Apply dropdown filters to that subset
      const finalFiltered = textFiltered.filter(p => {
        const biz = p.business || "";
        const prod = p.product || "";
        const county = p.county || "";
        const dist = String(p.district || "");
        return (
          (dropdownSelections.business.size === 0 || dropdownSelections.business.has(biz)) &&
          (dropdownSelections.product.size === 0 || dropdownSelections.product.has(prod)) &&
          (dropdownSelections.county.size === 0 || dropdownSelections.county.has(county)) &&
          (dropdownSelections.district.size === 0 || dropdownSelections.district.has(dist))
        );
      });

      renderTableBody(finalFiltered);
      drawProducersMapFiltered(finalFiltered);
    }

    // -------- TEXT FILTER (helper, not used directly anymore) --------
    function filterByText(rows) {
      const b = document.getElementById("filterBusiness").value.trim().toLowerCase();
      const c = document.getElementById("filterCounty").value.trim().toLowerCase();
      const p = document.getElementById("filterProduct").value.trim().toLowerCase();
      const d = document.getElementById("filterDistrict").value.trim().toLowerCase();
      return rows.filter(r =>
        (!b || (r.business || "").toLowerCase().includes(b)) &&
        (!c || (r.county || "").toLowerCase().includes(c)) &&
        (!p || (r.product || "").toLowerCase().includes(p)) &&
        (!d || String(r.district || "").toLowerCase().includes(d))
      );
    }

    // -------- CLEAR ALL --------
    function clearProducerFilters() {
      ["filterBusiness", "filterCounty", "filterProduct", "filterDistrict"].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = "";
      });
      Object.keys(dropdownSelections).forEach(k => {
        dropdownSelections[k] = new Set(currentProducers.map(p => p[k] || ""));
      });
      document.querySelectorAll(".dropdown input[type=checkbox]").forEach(cb => cb.checked = true);
      renderTableBody(currentProducers);
      drawProducersMapFiltered(currentProducers);
    }

    // -------- TABLE + DROPDOWNS --------
    function renderProducersTableWithDropdowns(rows) {
      const div = document.getElementById("producersTable");
      div.innerHTML = `
  <table id="producerTableElement" border="1" cellspacing="0" cellpadding="5">
  <thead><tr>
    <th>Quarry</th>
    <th>Business <span class="filter-icon" data-col="business">▼</span>
      <div class="dropdown" id="filter-business"></div></th>
    <th>Product <span class="filter-icon" data-col="product">▼</span>
      <div class="dropdown" id="filter-product"></div></th>
    <th>County <span class="filter-icon" data-col="county">▼</span>
      <div class="dropdown" id="filter-county"></div></th>
    <th>District <span class="filter-icon" data-col="district">▼</span>
      <div class="dropdown" id="filter-district"></div></th>
    <th>Address</th>
  </tr></thead><tbody></tbody></table>`;
      rebuildDropdownOptions(rows, true);
      setupDropdownToggles();
      renderTableBody(rows);
    }

    // Build dropdown content
    function rebuildDropdownOptions(rows, forceAll = false) {
      const uniques = {
        business: [...new Set(rows.map(p => p.business || ""))].sort(),
        product: [...new Set(rows.map(p => p.product || ""))].sort(),
        county: [...new Set(rows.map(p => p.county || ""))].sort(),
        district: [...new Set(rows.map(p => p.district || ""))].sort()
      };
      Object.entries(uniques).forEach(([key, values]) => {
        const el = document.getElementById(`filter-${key}`);
        if (!el) return;
        if (forceAll) dropdownSelections[key] = new Set(values);
        el.innerHTML = `
      <div style="text-align:right;margin-bottom:4px;">
        <button type="button" class="small-btn" data-action="all" data-col="${key}">✓ All</button>
        <button type="button" class="small-btn" data-action="none" data-col="${key}">✕ None</button>
      </div>
      ${values.map(v => {
          const checked = dropdownSelections[key].has(v) ? "checked" : "";
          const label = v || "(Blank)";
          return `<label><input type="checkbox" value="${v}" ${checked}> ${label}</label>`;
        }).join("<br>")}
    `;

        el.querySelectorAll(".small-btn").forEach(b => {
          b.onclick = () => {
            const col = b.dataset.col, action = b.dataset.action;
            const boxes = el.querySelectorAll("input[type=checkbox]");
            if (action === "all") { boxes.forEach(x => { x.checked = true; dropdownSelections[col].add(x.value); }); }
            else { boxes.forEach(x => { x.checked = false; dropdownSelections[col].delete(x.value); }); }
            applyAllFiltersPipeline();
          };
        });

        el.querySelectorAll("input[type=checkbox]").forEach(cb => {
          cb.onchange = () => {
            const col = key, val = cb.value;
            if (cb.checked) dropdownSelections[col].add(val); else dropdownSelections[col].delete(val);
            applyAllFiltersPipeline();
          };
        });
      });
      setupDropdownToggles();
    }

    function setupDropdownToggles() {
      document.querySelectorAll(".filter-icon").forEach(icon => {
        icon.onclick = e => {
          e.stopPropagation();
          const col = e.currentTarget.dataset.col;
          const dd = document.getElementById(`filter-${col}`);
          document.querySelectorAll(".dropdown.active").forEach(d => d.classList.remove("active"));
          dd.classList.toggle("active");
        };
      });
      document.addEventListener("click", e => {
        if (!e.target.closest(".dropdown") && !e.target.classList.contains("filter-icon")) {
          document.querySelectorAll(".dropdown.active").forEach(d => d.classList.remove("active"));
        }
      });
    }

    // Render rows
    function renderTableBody(rows) {
      const tb = document.querySelector("#producerTableElement tbody");
      if (!tb) return;
      tb.innerHTML = rows.map(p => `
    <tr>
      <td>${p.quarry}</td>
      <td>${p.business}</td>
      <td>${p.product}</td>
      <td>${p.county || ""}</td>
      <td>${p.district || ""}</td>
      <td>${p.address}</td>
    </tr>`).join("");
    }

    // -------- MAP --------
    function drawProducersMapFiltered(data) {
      const mapDiv = document.getElementById("producersMap");
      if (!stateProducersMap) {
        stateProducersMap = L.map("producersMap").setView([37.8, -96], 5);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
          { maxZoom: 18, attribution: "© OpenStreetMap" }).addTo(stateProducersMap);
        stateProducersLayer = L.layerGroup().addTo(stateProducersMap);
        attachOverlays(stateProducersMap);
      }
      stateProducersLayer.clearLayers();
      const coords = [];
      data.forEach(p => {
        if (p.lat && p.lng) {
          L.marker([p.lat, p.lng])
            .bindPopup(`<strong>${p.quarry}</strong><br>${p.business}<br><em>${p.product}</em><br>${p.address}`)
            .addTo(stateProducersLayer);
          coords.push([p.lat, p.lng]);
        }
      });
      if (coords.length > 1) stateProducersMap.fitBounds(L.latLngBounds(coords), { padding: [20, 20] });
      else if (coords.length === 1) stateProducersMap.setView(coords[0], 10);
      setTimeout(() => stateProducersMap.invalidateSize(), 200);
    }

    // -------- COUNTY / DISTRICT OVERLAYS --------
    function attachOverlays(map) {
      const countiesCb = document.getElementById("toggleCounties");
      const districtsCb = document.getElementById("toggleDistricts");
      if (!countiesCb || !districtsCb) return;

      countiesCb.checked = false;
      districtsCb.checked = false;

      // --- Load overlays asynchronously ---
      Promise.all([
        fetch("https://raw.githubusercontent.com/plotly/datasets/master/geojson-counties-fips.json").then(r => r.json()),
        fetch("https://raw.githubusercontent.com/CivilServiceUSA/us-house/master/us/congressional_districts/118.geojson").then(r => r.json())
      ])

        .then(([countyData, districtData]) => {
          // --- Build layers once ---
          countiesLayer = L.geoJSON(countyData, {
            style: { color: "#0077cc", weight: 0.8, opacity: 0.6, fillOpacity: 0 }
          });
          districtsLayer = L.geoJSON(districtData, {
            style: { color: "#cc0000", weight: 1.0, opacity: 0.5, fillOpacity: 0 }
          });

          // --- Checkbox event bindings ---
          countiesCb.addEventListener("change", () => {
            if (countiesCb.checked) {
              if (!map.hasLayer(countiesLayer)) countiesLayer.addTo(map);
            } else {
              map.removeLayer(countiesLayer);
            }
          });

          districtsCb.addEventListener("change", () => {
            if (districtsCb.checked) {
              if (!map.hasLayer(districtsLayer)) districtsLayer.addTo(map);
            } else {
              map.removeLayer(districtsLayer);
            }
          });
        })
        .catch(err => console.error("Overlay load error:", err));
    }


  

    function isFirstNationalVisit() { return !sessionStorage.getItem('nationalMapsSeen'); }
    function markNationalVisited() { sessionStorage.setItem('nationalMapsSeen', '1'); }

    function drawCommodityMap() {
      google.script.run.withSuccessHandler(function (data) {
        try {
          if (!Array.isArray(data) || data.length === 0) {
            showNoData('nationalDominancyChart', 'No dominance data available.');
            return;
          }
          const dt = new google.visualization.DataTable();
          dt.addColumn('string', 'State');
          dt.addColumn('number', 'Dominance');
          data.forEach(row => dt.addRow([row.state, Number(row.value) || 0]));

          const options = {
            region: "US", resolution: "provinces", displayMode: "regions",
            legend: "none",
            colorAxis: { values: [0, 1], colors: ["#6699FF", "#FF6666"] },
            defaultColor: "#f2f2f2"
          };

          new google.visualization.GeoChart(document.getElementById('nationalDominancyChart')).draw(dt, options);

          const legend = document.getElementById("map_legend");
          legend.innerHTML = `
            <div style="display:flex; gap:16px; align-items:center; flex-wrap:wrap;">
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="display:inline-block;width:18px;height:18px;background:rgba(102,153,255,0.65);border:1px solid #999;"></span>
                <span>Sand &amp; Gravel</span>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="display:inline-block;width:18px;height:18px;background:rgba(255,102,102,0.65);border:1px solid #999;"></span>
                <span>Crushed Stone</span>
              </div>
            </div>`;
        } catch (e) {
          console.error("drawCommodityMap error:", e);
          showNoData('nationalDominancyChart', 'Error drawing dominance map.');
        }
      }).getCommodityDominance("Production");
    }
    function renderNatLegend(metric) {
      const wrap = document.getElementById('nat_legend');
      if (!wrap) return;

      const chip = (color, label) =>
        `<span style="display:inline-flex;align-items:center;gap:6px;">
          <span style="width:18px;height:12px;background:${color};display:inline-block;border:1px solid #bbb;"></span>
          <span>${label}</span>
        </span>`;

      // Bars + faint total + GDP line (right axis)
      wrap.innerHTML =
        chip('#6699FF', 'Sand & Gravel') + ' ' +
        chip('#FF6666', 'Crushed Stone') + ' ' +
        (metric === 'Unit Value' ? '' : chip('#FFB74D', 'Total')) + ' ' +
        chip('#2e7d32', 'US GDP');
    }

    function drawNationalTopChart(natRows, metric, gdpRows) {
      const fgDiv = document.getElementById('nat_fg');
      const bgDiv = document.getElementById('nat_bg');
      if (bgDiv) { bgDiv.style.display = 'none'; bgDiv.innerHTML = ''; }
      if (fgDiv) { fgDiv.innerHTML = ''; }

      // --- normalize rows (same as state draw) ---
      const parseSafeNumber = v => {
        if (v === undefined || v === null) return 0;
        if (typeof v === "number" && isFinite(v)) return v;
        const num = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
        return isNaN(num) ? 0 : num;
      };
      const canonCommodity = s => {
        s = String(s || '').toLowerCase();
        if (s.includes('sand')) return 'sand_gravel';
        if (s.includes('stone')) return 'crushed_stone';
        return s;
      };

      const clean = (Array.isArray(natRows) ? natRows : [])
        .map(r => ({ year: Number(r.year), key: canonCommodity(r.commodity), val: parseSafeNumber(r.value) }))
        .filter(r => Number.isFinite(r.year) && Number.isFinite(r.val));

      if (!clean.length) { fgDiv.innerHTML = '<div class="small-note">No US data.</div>'; return; }

      const years = [...new Set(clean.map(r => r.year))].sort((a, b) => a - b);
      const sum = (y, k) => clean.reduce((s, r) => (r.year === y && r.key === k) ? (s + r.val) : s, 0);

      const rows = years.map(y => {
        const s = sum(y, 'sand_gravel');
        const t = sum(y, 'crushed_stone');
        return [String(y), s, t, s + t];
      });

      // --- US GDP (right axis) ---
      const gdpMap = new Map((gdpRows || []).map(r => [Number(r.year), Number(r.gdp)]));
      const gdpSeries = years.map(y => gdpMap.get(y) ?? null);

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
      }

      new google.visualization.ComboChart(fgDiv).draw(fgTable, fgOptions);

      // custom legend (bars + total + GDP)
      renderNatLegend(metric);
    }

    function updateNationalTopChart() {
      const metric = document.getElementById('natMetric')?.value || 'Production';

      // fetch National series then GDP, then draw
      google.script.run
        .withSuccessHandler(function (natRows) {
          google.script.run
            .withSuccessHandler(function (gdpRows) {
              const draw = () => drawNationalTopChart(natRows || [], metric, gdpRows || []);
              if (!google || !google.visualization || !google.visualization.DataTable) {
                google.charts.setOnLoadCallback(draw);
              } else {
                draw();
              }
            })
            .withFailureHandler(function (err) {
              console.error('getUSGDP failed:', err);
              const draw = () => drawNationalTopChart(natRows || [], metric, []);
              if (!google || !google.visualization || !google.visualization.DataTable) {
                google.charts.setOnLoadCallback(draw);
              } else {
                draw();
              }
            })
            .getUSGDP();
        })
        .withFailureHandler(function (err) {
          console.error('getNationalSeries failed:', err);
          document.getElementById('nat_fg').innerHTML = '<div class="small-note">Error loading US data.</div>';
        })
        .getNationalSeries(metric);
    }

    // Call this from your "National" tab load, or from updateChart() if that runs on page load.
    function updateOperationSizes() {
      google.script.run
        .withSuccessHandler(drawOperationSizeDonuts)
        .withFailureHandler(err => {
          console.error('getOperationSizes failed:', err);
          // optional: show placeholders
          if (document.getElementById('donut_sg')) document.getElementById('donut_sg').innerHTML = '<div style="padding:8px;color:#555;">No data</div>';
          if (document.getElementById('donut_cs')) document.getElementById('donut_cs').innerHTML = '<div style="padding:8px;color:#555;">No data</div>';
        })
        .getOperationSizes();
    }

    function drawOperationSizeDonuts(rows) {
      if (!Array.isArray(rows) || rows.length === 0) return;

      // Split by type
      const sg = rows.filter(r => String(r.Type).toLowerCase() === 'sand & gravel');
      const cs = rows.filter(r => String(r.Type).toLowerCase() === 'crushed stone');

      drawOneDonut('donut_sg', 'Sand & Gravel', sg);
      drawOneDonut('donut_cs', 'Crushed Stone', cs);
    }

    // Builds a DataTable and draws one donut. Values are counts; Google will compute percentages.
    function drawOneDonut(elId, title, rows) {
      const el = document.getElementById(elId);
      if (!el) return;

      // Sort by an intuitive size order if you want consistent slice ordering
      const order = [
        'Less than 25,000',
        '25,000 to 99,999',
        '100,000 to 299,999',
        '300,000 to 699,999',
        '700,000 to 1,499,999',
        'Over 700,000',
        'Over 1,500,000',
        'Less than 300,000',
        '300,000 to 699,999',
      ];
      rows = rows.slice().sort((a, b) => order.indexOf(a.Size) - order.indexOf(b.Size));

      // Sum totals for percent tooltips
      const total = rows.reduce((s, r) => s + Number(r.Count || 0), 0) || 1;

      // DataTable with HTML tooltip
      const dt = new google.visualization.DataTable();
      dt.addColumn('string', 'Size');
      dt.addColumn('number', 'Operations');
      dt.addColumn({ type: 'string', role: 'tooltip', p: { html: true } });

      rows.forEach(r => {
        const size = String(r.Size);
        const n = Number(r.Count || 0);
        const pct = (n / total) * 100;
        const tt = `
          <div style="padding:6px 8px;">
            <div style="font-weight:600;">${size}</div>
            <div>${n.toLocaleString()} operations</div>
            <div>${pct.toFixed(1)}%</div>
          </div>`;
        dt.addRow([size, n, tt]);
      });

      const opts = {
        pieHole: 0.55,
        legend: { position: 'right' },
        tooltip: { isHtml: true },
        chartArea: { left: 10, top: 10, right: 10, bottom: 10, width: '100%', height: '100%' },
        // Do not set colors to keep your global theme, or define a consistent set:
        // colors: ['#DCE6F9','#B7CAF5','#8EAFF0','#6593EA','#447EE6','#2E6FE0','#1E62D8','#1557CB','#0F4BB8']
        sliceVisibilityThreshold: 0 // show all slices
      };

      new google.visualization.PieChart(el).draw(dt, opts);
    }


    function drawEcoImpactCharts() {
      google.script.run.withSuccessHandler(function (rows) {
        try {
          // Expecting rows with category: Jobs | Earnings ($B) | Sales ($B)
          const byCat = {};
          (rows || []).forEach(r => { byCat[r.category] = r; });

          // Small helper to draw a 3-bar mini chart
          function drawMini(divId, title, units, triple) {
            const dt = new google.visualization.DataTable();
            dt.addColumn('string', ''); // dummy category
            dt.addColumn('number', 'Aggregate Industry');
            dt.addColumn('number', 'Impact on Other Industries');
            dt.addColumn('number', 'Total Impact');
            dt.addRow(['', triple.agg, triple.other, triple.total]);

            const options = {
              title: title + (units ? ` (${units})` : ''),
              legend: { position: 'top' },
              bar: { groupWidth: '65%' },
              isStacked: false,
              colors: ['#4e79a7', '#f28e2b', '#59a14f'],
              hAxis: { textPosition: 'none', baselineColor: 'transparent', gridlines: { color: 'transparent' } },
              vAxis: { viewWindow: { min: 0 } },
              chartArea: { left: 60, top: 40, right: 20, bottom: 20 }
            };
            new google.visualization.ColumnChart(document.getElementById(divId)).draw(dt, options);
          }

          // Guard for missing rows
          if (!byCat['Jobs'] && !byCat['Earnings ($B)'] && !byCat['Sales ($B)']) {
            document.getElementById('eco_jobs_chart').innerHTML = '<div class="small-note">No data</div>';
            document.getElementById('eco_earnings_chart').innerHTML = '<div class="small-note">No data</div>';
            document.getElementById('eco_sales_chart').innerHTML = '<div class="small-note">No data</div>';
            return;
          }

          if (byCat['Jobs']) {
            drawMini('eco_jobs_chart', 'Jobs', null, byCat['Jobs']);
          } else {
            document.getElementById('eco_jobs_chart').innerHTML = '<div class="small-note">No data</div>';
          }

          if (byCat['Earnings ($B)']) {
            drawMini('eco_earnings_chart', 'Earnings', '$B', byCat['Earnings ($B)']);
          } else {
            document.getElementById('eco_earnings_chart').innerHTML = '<div class="small-note">No data</div>';
          }

          if (byCat['Sales ($B)']) {
            drawMini('eco_sales_chart', 'Sales', '$B', byCat['Sales ($B)']);
          } else {
            document.getElementById('eco_sales_chart').innerHTML = '<div class="small-note">No data</div>';
          }
        } catch (e) {
          console.error('drawEcoImpactCharts error:', e);
          ['eco_jobs_chart', 'eco_earnings_chart', 'eco_sales_chart'].forEach(id => {
            showNoData(id, 'Error drawing chart.');
          });
        }
      }).getEcoImpact();
    }

    function drawDownstreamPie() {
      google.script.run.withSuccessHandler(function (res) {
        try {
          const concrete = Number(res?.concrete ?? 0);
          const asphalt = Number(res?.asphalt ?? 0);
          const total = (concrete || 0) + (asphalt || 0);
          const other = Math.max(100 - total, 0);

          if (total <= 0 && other <= 0) {
            showNoData('down_pie', 'No downstream share data.');
            const center = document.getElementById('down_pie_center');
            if (center) center.style.display = 'none';
            return;
          }

          const dt = new google.visualization.DataTable();
          dt.addColumn('string', 'Category');
          dt.addColumn('number', 'Share (%)');

          // Keep order stable for legend and color mapping
          if (concrete > 0) dt.addRow(['Concrete', concrete]);
          if (asphalt > 0) dt.addRow(['Asphalt', asphalt]);
          if (other > 0) dt.addRow(['Other Applications', other]);

          // Colors: Concrete cement gray, Asphalt black, Other vivid teal
          const COLORS = ['#9E9E9E', '#000000', '#00A8A8'];

          // Slight offset for “Other” to make it pop, if present
          const slices = {};
          const rowCount = dt.getNumberOfRows();
          for (let i = 0; i < rowCount; i++) {
            const label = dt.getValue(i, 0);
            if (label === 'Other Applications') slices[i] = { offset: 0.03 };
          }

          const options = {
            legend: { position: 'right', textStyle: { fontSize: 12 } },
            chartArea: { left: 10, top: 10, right: 10, bottom: 10, width: '95%', height: '85%' },
            colors: COLORS,
            pieSliceText: 'percentage',
            pieSliceTextStyle: { fontSize: 12 },
            sliceVisibilityThreshold: 0,
            pieHole: 0.52,           // donut
            slices,                  // pop “Other”
            tooltip: { text: 'both', showColorCode: true }
            // If you really want 3D, add: is3D: true  (not recommended)
          };

          const pie = new google.visualization.PieChart(document.getElementById('down_pie'));
          pie.draw(dt, options);

          // Center label stays. If you prefer dynamic text, you can set the biggest share here:
          const center = document.getElementById('down_pie_center');
          if (center) center.style.display = 'grid';

        } catch (e) {
          console.error('drawDownstreamPie error:', e);
          showNoData('down_pie', 'Error drawing downstream pie.');
          const center = document.getElementById('down_pie_center');
          if (center) center.style.display = 'none';
        }
      }).getDSPieData();
    }

    function drawDownstreamSection() {
      google.script.run.withSuccessHandler(function (rows) {
        try {
          const data = Array.isArray(rows) ? rows : [];

          // --- Concrete chart (stacked: Ready Mix + Other Concrete) ---
          const concDT = new google.visualization.DataTable();
          concDT.addColumn('string', 'Year');
          concDT.addColumn('number', 'Ready Mix');
          concDT.addColumn('number', 'Other Concrete');

          const concRows = [];
          data
            .filter(r => Number.isFinite(r.year) && (r.concrete_yd3 != null || r.readymix_yd3 != null))
            .sort((a, b) => a.year - b.year)
            .forEach(r => {
              const rm = Number(r.readymix_yd3 ?? 0);
              const c = Number(r.concrete_yd3 ?? 0);
              const other = Math.max(c - rm, 0);
              // scale to million cubic yards
              concRows.push([String(r.year), rm / 1_000_000, other / 1_000_000]);
            });

          if (concRows.length > 0) {
            concDT.addRows(concRows);

            const concOptions = {
              isStacked: true,
              legend: { position: 'top' },
              bar: { groupWidth: '75%' },
              colors: ['#9E9E9E', '#BDBDBD'], // Ready Mix, Other Concrete
              hAxis: { title: 'Year' },
              vAxis: { title: 'Million Cubic Yards', viewWindow: { min: 0 } },
              chartArea: { left: 70, top: 40, right: 20, bottom: 60 }
            };

            const concChart = new google.visualization.ColumnChart(document.getElementById('down_concrete'));
            google.visualization.events.addListener(concChart, 'ready', function () {
              applyHatchToSeries('down_concrete', 0, '#666'); // hatch series-0 = Ready Mix
            });
            concChart.draw(concDT, concOptions);
          } else {
            showNoData('down_concrete', 'No concrete data.');
          }

          // --- Asphalt chart (black bars, scaled to million tons) ---
          const aspDT = new google.visualization.DataTable();
          aspDT.addColumn('string', 'Year');
          aspDT.addColumn('number', 'Asphalt');

          const aspRows = [];
          data
            .filter(r => Number.isFinite(r.year) && r.asphalt_tons != null)
            .sort((a, b) => a.year - b.year)
            .forEach(r => aspRows.push([String(r.year), Number(r.asphalt_tons) / 1_000_000]));

          if (aspRows.length > 0) {
            aspDT.addRows(aspRows);
            const aspOptions = {
              legend: { position: 'none' },
              bar: { groupWidth: '75%' },
              colors: ['#000000'],
              hAxis: { title: 'Year' },
              vAxis: { title: 'Million Tons', viewWindow: { min: 0 } },
              chartArea: { left: 70, top: 20, right: 20, bottom: 60 }
            };
            new google.visualization.ColumnChart(document.getElementById('down_asphalt')).draw(aspDT, aspOptions);
          } else {
            showNoData('down_asphalt', 'No asphalt data.');
          }

        } catch (e) {
          console.error('drawDownstreamSection error:', e);
          showNoData('down_concrete', 'Error drawing chart.');
          showNoData('down_asphalt', 'Error drawing chart.');
        }
      }).getDownstreamData();
    }


    /* Inject a diagonal hatch pattern into an SVG-rendered Google Chart series */
    function applyHatchToSeries(containerId, seriesIndex, strokeColor) {
      const svg = document.querySelector(`#${containerId} svg`);
      if (!svg) return;

      // Create a defs + pattern once
      let defs = svg.querySelector('defs');
      if (!defs) {
        defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        svg.insertBefore(defs, svg.firstChild);
      }

      let pattern = svg.querySelector('#diagHatchPattern');
      if (!pattern) {
        pattern = document.createElementNS('http://www.w3.org/2000/svg', 'pattern');
        pattern.setAttribute('id', 'diagHatchPattern');
        pattern.setAttribute('patternUnits', 'userSpaceOnUse');
        pattern.setAttribute('width', '6');
        pattern.setAttribute('height', '6');

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M0,6 l6,-6 M-1,1 l2,-2 M5,7 l2,-2');
        path.setAttribute('stroke', strokeColor || '#666');
        path.setAttribute('stroke-width', '1');
        path.setAttribute('fill', 'none');

        pattern.appendChild(path);
        defs.appendChild(pattern);
      }

      // Target the bars of the requested series
      // Google Charts tags bars with classes like "series-0", "series-1"
      const bars = svg.querySelectorAll(`.series-${seriesIndex} rect`);
      bars.forEach(rect => {
        rect.setAttribute('fill', 'url(#diagHatchPattern)');
        // keep a subtle outline
        rect.setAttribute('stroke', '#777');
        rect.setAttribute('stroke-width', '0.5');
      });
    }

    function drawMarketSectorsPie() {
      google.script.run.withSuccessHandler(function (rows) {
        try {
          if (!Array.isArray(rows) || rows.length === 0) {
            showNoData('market_sectors_pie', 'No data');
            return;
          }
          const dt = new google.visualization.DataTable();
          dt.addColumn('string', 'Sector');
          dt.addColumn('number', 'Share');
          rows.forEach(r => {
            if (r && r.sector && Number.isFinite(Number(r.share))) {
              dt.addRow([r.sector, Number(r.share)]);
            }
          });
          const options = {
            legend: { position: 'right' },
            chartArea: { left: 10, top: 10, right: 10, bottom: 10, width: '95%', height: '90%' },
            pieHole: 0, // standard pie; set to 0.45 if you want a donut
            sliceVisibilityThreshold: 0 // show all slices
          };
          new google.visualization.PieChart(document.getElementById('market_sectors_pie')).draw(dt, options);
        } catch (e) {
          console.error('drawMarketSectorsPie error:', e);
          showNoData('market_sectors_pie', 'Error drawing pie.');
        }
      }).getMarketSectors();
    }

    function drawIndustryOccupations() {
      google.script.run.withSuccessHandler(function (rows) {
        if (!rows || rows.length === 0) {
          showNoData('top_occupations_pie', 'No data');
          showNoData('entry_education_pie', 'No data');
          showNoData('median_wage_chart', 'No data');
          return;
        }

        // --- Prepare datasets ---
        const sorted = [...rows].sort((a, b) => b.share - a.share);
        const top10 = sorted.slice(0, 10);

        // Aggregate education levels
        const eduAgg = {};
        rows.forEach(r => {
          if (!r.education) return;
          eduAgg[r.education] = (eduAgg[r.education] || 0) + r.share;
        });
        const eduRows = Object.entries(eduAgg).map(([level, share]) => [level, share]);

        // --- Pie for Top 10 Occupations ---
        const occTable = new google.visualization.DataTable();
        occTable.addColumn('string', 'Occupation');
        occTable.addColumn('number', '% of Jobs');
        top10.forEach(r => occTable.addRow([r.description, r.share]));
        new google.visualization.PieChart(document.getElementById('top_occupations_pie'))
          .draw(occTable, {
            legend: { position: 'right' },
            chartArea: { width: '95%', height: '85%' },
            sliceVisibilityThreshold: 0
          });

        // --- Pie for Entry Education ---
        const eduTable = new google.visualization.DataTable();
        eduTable.addColumn('string', 'Education Level');
        eduTable.addColumn('number', '% of Jobs');
        eduRows.forEach(r => eduTable.addRow(r));
        new google.visualization.PieChart(document.getElementById('entry_education_pie'))
          .draw(eduTable, {
            legend: { position: 'right' },
            chartArea: { width: '95%', height: '85%' },
            sliceVisibilityThreshold: 0
          });

        // --- Step chart for Median Hourly Earnings ---
        const wageData = rows
          .filter(r => r.wage != null)
          .sort((a, b) => a.wage - b.wage);

        const wageTable = new google.visualization.DataTable();
        wageTable.addColumn('string', 'Occupation');
        wageTable.addColumn('number', 'Median Hourly Earnings');
        wageData.forEach(r => wageTable.addRow([r.description, r.wage]));

        const wageOptions = {
          legend: 'none',
          chartArea: { left: 90, top: 20, right: 20, bottom: 80 },
          hAxis: { slantedText: true, slantedTextAngle: 45 },
          vAxis: { title: 'Hourly ($)', viewWindow: { min: 0 } },
          lineWidth: 3,
          pointSize: 5,
          colors: ['#1b9e77']
        };

        new google.visualization.SteppedAreaChart(document.getElementById('median_wage_chart'))
          .draw(wageTable, wageOptions);

      }).getIndustryOccupations();
    }


    function drawNationalMaps(metric, sandDiv, stoneDiv) {
      google.script.run.withSuccessHandler(function (data) {
        try {
          const sandDt = new google.visualization.DataTable();
          sandDt.addColumn('string', 'State'); sandDt.addColumn('number', 'Value');
          const stoneDt = new google.visualization.DataTable();
          stoneDt.addColumn('string', 'State'); stoneDt.addColumn('number', 'Value');

          if (!Array.isArray(data) || data.length === 0) {
            showNoData(sandDiv, 'No data'); showNoData(stoneDiv, 'No data');
            return;
          }

          data.forEach(r => {
            if (/sand/i.test(String(r.commodity || ''))) sandDt.addRow([r.state, Number(r.value || 0)]);
            else if (/stone|crush/i.test(String(r.commodity || ''))) stoneDt.addRow([r.state, Number(r.value || 0)]);
          });

          function getRange(dt) {
            const n = dt.getNumberOfRows();
            if (n === 0) return null;
            const vals = []; for (let i = 0; i < n; i++) vals.push(dt.getValue(i, 1));
            return { min: Math.min(...vals), max: Math.max(...vals) };
          }
          const sandRange = getRange(sandDt);
          const stoneRange = getRange(stoneDt);

          const sandOptions = {
            region: 'US', resolution: 'provinces', displayMode: 'regions', legend: { position: 'right' },
            colorAxis: { colors: ["#e6f0ff", "#6699FF"], minValue: sandRange?.min, maxValue: sandRange?.max },
            defaultColor: '#f2f2f2'
          };
          const stoneOptions = {
            region: 'US', resolution: 'provinces', displayMode: 'regions', legend: { position: 'right' },
            colorAxis: { colors: ["#ffe6e6", "#FF6666"], minValue: stoneRange?.min, maxValue: stoneRange?.max },
            defaultColor: '#f2f2f2'
          };

          new google.visualization.GeoChart(document.getElementById(sandDiv)).draw(sandDt, sandOptions);
          new google.visualization.GeoChart(document.getElementById(stoneDiv)).draw(stoneDt, stoneOptions);
        } catch (e) {
          console.error("drawNationalMaps error:", e);
          showNoData(sandDiv, 'Error'); showNoData(stoneDiv, 'Error');
        }
      }).getCommodityProductionData(metric);
    }
    function drawNationalQuantityMaps() { drawNationalMaps("Production", "map_sand_div", "map_stone_div"); }
    function drawNationalUnitValueMaps() { drawNationalMaps("Unit Value", "map_sand_unit_div", "map_stone_unit_div"); }

    // Tooltip styling init
    function initTip(el) {
      if (!el) return;
      el.style.background = '#fff';
      el.style.border = '1px solid #999';
      el.style.boxShadow = '0 2px 6px rgba(0,0,0,0.25)';
      el.style.fontSize = '12px';
      el.style.padding = '4px 6px';
      el.style.zIndex = '10000';
    }

    function normCountyLabelCountyOnly(s) {
      let t = String(s || '').trim();
      t = t.replace(/\s+(County|Parish|Borough|Municipality|City and Borough|City)$/i, '');
      t = t.replace(/^St\.\s/i, 'Saint ');
      return t.toLowerCase();
    }

    function toPercentPoints(v) {
      if (v == null || v === '') return 0;
      if (typeof v === 'string') {
        const n = Number(v.replace('%', '').trim());
        return Number.isFinite(n) ? n : 0;           // “2.39%” -> 2.39
      }
      return (Math.abs(v) <= 1) ? v * 100 : Number(v) || 0; // 0.0052 -> 0.52
    }

    // Build national dicts keyed as `${STATEFIPS}-${normCounty}`
    function nationalBuildPopDict(rows) {
      const popMap = {};
      const chgMap = {};
      rows.forEach(r => {
        const state = String(r.State || '').trim();
        const county = String(r.County || '').trim();
        if (!state || !county) return;                 // skip statewide rows
        const stfp = STATE_FIPS[state];
        if (!stfp) return;
        const key = `${stfp}-${normCountyLabelCountyOnly(county)}`;
        const pop = Number(r.Pop_2024) || 0;
        const chg = toPercentPoints(r.Avg_Ann_Change);
        if (Number.isFinite(pop)) popMap[key] = pop;
        if (Number.isFinite(chg)) chgMap[key] = chg;
      });
      return { popMap, chgMap };
    }

    // NATIONAL legend (kept separate from State's renderCountyLegend)
    function nationalRenderLegend(elId, min, max, palette /* 'green' | 'diverging' */) {
      const el = document.getElementById(elId);
      if (!el) return;
      const isPct = (palette === 'diverging');
      const minTxt = isPct ? (Object.is(min, -0) ? 0 : min).toFixed(2) + '%' : Number(min).toLocaleString();
      const maxTxt = isPct ? (Object.is(max, -0) ? 0 : max).toFixed(2) + '%' : Number(max).toLocaleString();
      const gradCss = isPct
        ? 'linear-gradient(to right, rgb(215,48,39), #ffffff, rgb(26,152,80))'
        : 'linear-gradient(to right, rgb(225,245,234), rgb(46,125,50))';
      el.innerHTML = `
      <div style="background:#fff;border:1px solid #e5e7eb;border-radius:6px;padding:8px 10px;">
        <div style="font-weight:600; margin-bottom:6px;">2024</div>
        <div style="width:220px;height:12px;border-radius:6px;background:${gradCss};margin:4px 0 6px 0;"></div>
        <div style="display:flex; justify-content:space-between; font-size:12px;">
          <span>${minTxt}</span><span>${maxTxt}</span>
        </div>
        <div style="margin-top:4px; color:#555; font-size:12px;">${isPct ? 'Percent' : 'People'}</div>
      </div>`;
    }

    // One-time fetch cache
    async function nationalFetchUSCountiesGeoJSON() {
      if (window.__usCountiesGeoJSON) return window.__usCountiesGeoJSON;
      const url = 'https://raw.githubusercontent.com/plotly/datasets/master/geojson-counties-fips.json';
      const gj = await fetch(url).then(r => r.json());
      window.__usCountiesGeoJSON = gj;
      return gj;
    }

    // NATIONAL drawer (kept separate from State’s map)
    async function nationalDrawUSCountyMap(targetDivId, legendDivId, tipDivId, valueMap, palette /* 'green' | 'diverging' */) {
      const host = document.getElementById(targetDivId);
      const tip = document.getElementById(tipDivId);
      if (!host) return;

      // reset Leaflet instance bound to this div if any
      if (host._leaflet_id) {
        const fresh = host.cloneNode(false);
        host.parentNode.replaceChild(fresh, host);
      }
      const mapDiv = document.getElementById(targetDivId);

      // compute domain
      const vals = Object.values(valueMap).filter(Number.isFinite);
      let min = 0, max = 1;
      if (vals.length) {
        if (palette === 'diverging') {
          const span = Math.max(...vals.map(v => Math.abs(v))) || 1;
          min = -span; max = span;
        } else {
          min = Math.min(...vals);
          max = Math.max(...vals);
          if (min === max) max = min + 1;
        }
      }

      const colorFn = (v) =>
        (palette === 'diverging') ? makeDiverging(v, min, max) : makeGreen(v, min, max);

      const gj = await nationalFetchUSCountiesGeoJSON();

      const map = L.map(mapDiv, {
        attributionControl: false, zoomControl: false, dragging: false,
        scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false
      });

      const lyr = L.geoJSON(gj, {
        style: (ft) => {
          const stfp = String(ft.properties?.STATE || '');
          const county = normCountyLabelCountyOnly(ft.properties?.NAME || '');
          const key = `${stfp}-${county}`;
          const v = valueMap[key];
          return { color: '#999', weight: 0.4, fillOpacity: 0.92, fillColor: colorFn(v) };
        },
        onEachFeature: (ft, layer) => {
          const stfp = String(ft.properties?.STATE || '');
          const countyName = String(ft.properties?.NAME || '');
          const key = `${stfp}-${normCountyLabelCountyOnly(countyName)}`;
          const v = valueMap[key];
          layer.on('mousemove', (e) => {
            if (!tip) return;
            const rect = map.getContainer().getBoundingClientRect();
            tip.style.left = (e.originalEvent.clientX - rect.left + 12) + 'px';
            tip.style.top = (e.originalEvent.clientY - rect.top + 8) + 'px';
            tip.style.position = 'absolute';
            tip.style.background = '#fff';
            tip.style.border = '1px solid #999';
            tip.style.boxShadow = '0 2px 6px rgba(0,0,0,0.25)';
            tip.style.fontSize = '12px';
            tip.style.padding = '4px 6px';
            tip.style.zIndex = '10000';
            const pretty = (palette === 'diverging') ? (Number(v ?? 0)).toFixed(2) + '%' : Number(v ?? 0).toLocaleString();
            tip.innerHTML = `<b>${countyName}</b><br>${pretty}`;
            tip.style.display = 'block';
          });
          layer.on('mouseout', () => { if (tip) tip.style.display = 'none'; });
        }
      }).addTo(map);

      map.setView([39.5, -98.35], 4); // continental U.S. center and zoom
      setTimeout(() => map.invalidateSize(true), 0);

      nationalRenderLegend(legendDivId, min, max, palette);
    }

    // Controller: fetch Pop sheet rows and render both national maps
    function updateNationalPopulationSection() {
      google.script.run.withSuccessHandler(function (rows) {
        const { popMap, chgMap } = nationalBuildPopDict(rows);
        nationalDrawUSCountyMap('usCountyPopMap', 'usCountyPopLegend', 'usCountyPopTip', popMap, 'green');
        nationalDrawUSCountyMap('usCountyChgMap', 'usCountyChgLegend', 'usCountyChgTip', chgMap, 'diverging');
      }).getPopulationRowsAll();
    }


    function drawNationalDistanceMaps() {
      google.script.run.withSuccessHandler(function (data) {
        try {
          if (!Array.isArray(data) || data.length === 0) {
            showNoData('map_div_distance_sand', 'No distance data');
            showNoData('map_div_distance_stone', 'No distance data');
            return;
          }
          drawDistanceMap2022('map_div_distance_sand', data, 'Sand and Gravel');
          drawDistanceMap2022('map_div_distance_stone', data, 'Crushed Stone');
        } catch (e) {
          console.error("drawNationalDistanceMaps error:", e);
        }
      }).getNationalDistanceData();
    }

    function drawDistanceMap2022(divId, data, commodityFilter) {
      try {
        const dt = new google.visualization.DataTable();
        dt.addColumn('string', 'State');
        dt.addColumn('number', 'Distance');

        const filtered = data.filter(r => Number(r.year) === 2022 && r.commodity === commodityFilter && !isNaN(Number(r.distance)));
        if (filtered.length === 0) {
          showNoData(divId, `No 2022 distance data for ${commodityFilter}.`);
          return;
        }

        const values = [];
        filtered.forEach(r => { dt.addRow([r.state, Number(r.distance)]); values.push(Number(r.distance)); });
        const min = Math.min(...values), max = Math.max(...values);

        const colorRange = commodityFilter === 'Sand and Gravel' ? ["#e0f2ff", "#0077cc"] : ["#ffe0e0", "#cc0000"];
        const options = {
          region: 'US', resolution: 'provinces', displayMode: 'regions', legend: { position: 'right' },
          colorAxis: { colors: colorRange, minValue: min, maxValue: max }, defaultColor: '#f2f2f2'
        };
        new google.visualization.GeoChart(document.getElementById(divId)).draw(dt, options);
      } catch (e) {
        console.error("drawDistanceMap2022 error:", e);
        showNoData(divId, 'Error drawing distance map.');
      }
    }
  

    let allProducers = [];
    let nationalProducersMap = null;
    let producersLayer = null;

    function loadProducers() {
      google.script.run.withSuccessHandler(data => {
        const table = document.getElementById("ProducersTableBody");
        table.innerHTML = "";
        if (!data || data.length === 0) {
          table.innerHTML = `<tr><td colspan="2">No data available</td></tr>`;
          return;
        }
        data.forEach(row => {
          const tr = document.createElement("tr");
          tr.innerHTML = `<td>${row.rank}</td><td>${row.company}</td>`;
          table.appendChild(tr);
        });
      }).getProducersRanking();
    }

    function loadAllProducers() {
      google.script.run.withSuccessHandler(function (data) {
        if (!data || data.length === 0) {
          console.warn("No national producers data.");
          return;
        }
        allProducers = data;
        drawProducersMap();
      }).getAllProducers();
    }

    function drawProducersMap() {
      const mapDiv = document.getElementById("producersMapAll");
      mapDiv.innerHTML = "";

      if (nationalProducersMap) { nationalProducersMap.remove(); nationalProducersMap = null; }
      nationalProducersMap = L.map("producersMapAll").setView([37.8, -96], 4);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18, attribution: "© OpenStreetMap contributors"
      }).addTo(nationalProducersMap);

      producersLayer = L.layerGroup().addTo(nationalProducersMap);
      updateProducersMap(); // initial

      setTimeout(() => nationalProducersMap.invalidateSize(), 300);
    }

    function updateProducersMap() {
      const checked = Array.from(document.querySelectorAll("#productFilters input:checked")).map(cb => cb.value);
      producersLayer.clearLayers();

      allProducers.forEach(p => {
        if (!checked.includes(p.product)) return;
        const marker = L.marker([p.lat, p.lng]).addTo(producersLayer);
        marker.bindPopup(`
          <strong>${p.quarry}</strong><br>
          ${p.business}<br>
          <em>${p.product}</em><br>
          ${p.address}
        `);
      });

      if (producersLayer.getLayers().length > 0) {
        nationalProducersMap.fitBounds(producersLayer.getBounds());
      }
    }

    document.addEventListener("change", function (e) {
      if (e.target.closest("#productFilters")) updateProducersMap();
    });
  

    function loadImports() {
      google.script.run.withSuccessHandler(function (data) {
        if (!data || data.length === 0) return;

        const years = data.map(d => d.Year);
        const quantities = data.map(d => Number(d.Quantity));
        const totalValues = data.map(d => Number(d["Total Value"]));
        const unitValues = data.map(d => Number(d["Unit Value"]));

        function drawColumnChart(containerId, metric, values, label, color) {
          const dt = new google.visualization.DataTable();
          dt.addColumn('string', 'Year');
          dt.addColumn('number', label);
          years.forEach((y, i) => dt.addRow([String(y), values[i]]));

          const options = {
            title: metric,
            hAxis: { title: 'Year' },
            vAxis: { title: label },
            legend: { position: 'top' },
            bar: { groupWidth: '75%' },
            isStacked: false,
            colors: [color]
          };
          new google.visualization.ColumnChart(document.getElementById(containerId)).draw(dt, options);
        }

        drawColumnChart('importsQuantityChart', 'Imports Quantity', quantities, 'Million Tons', '#4e79a7');
        drawColumnChart('importsTotalValueChart', 'Imports Total Value', totalValues, 'Million $', '#e15759');
        drawColumnChart('importsUnitValueChart', 'Imports Unit Value', unitValues, '$/Ton', '#59a14f');
      }).getImportsData();
    }
  

    let rockTypePieChart;
    function loadRockTypePie() {
      google.script.run.withSuccessHandler(function (data) {
        if (!data || data.length === 0) return;

        const labels = data.map(d => d.type);
        const values = data.map(d => d.quarries);
        const total = values.reduce((a, b) => a + b, 0);
        const percentages = values.map(v => ((v / total) * 100).toFixed(1));

        const ctx = document.getElementById("rockTypePieChart").getContext("2d");
        if (rockTypePieChart) rockTypePieChart.destroy();

        rockTypePieChart = new Chart(ctx, {
          type: "pie",
          data: {
            labels: labels.map((l, i) => `${l} (${percentages[i]}%)`),
            datasets: [{ data: values }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: "right", align: "center" },
              tooltip: {
                callbacks: {
                  label: function (context) {
                    const value = context.parsed;
                    const percent = ((value / total) * 100).toFixed(1);
                    return `${context.label}: ${value} (${percent}%)`;
                  }
                }
              }
            }
          }
        });
      }).getRockTypeData();
    }
  

    function openTab(evt, tabName) {
      // 1. Hide all tab content
      const contents = document.getElementsByClassName("tabcontent");
      for (let i = 0; i < contents.length; i++) {
        contents[i].style.display = "none";
      }

      // 2. Remove "active" class from all tab links
      const links = document.getElementsByClassName("tablink");
      for (let i = 0; i < links.length; i++) {
        links[i].className = links[i].className.replace(" active", "");
      }

      // 3. Show current tab and add active class
      document.getElementById(tabName).style.display = "block";
      if (evt && evt.currentTarget) {
        evt.currentTarget.className += " active";
      }

      // 4. Tab-Specific Logic
      if (tabName === "StateTab") {
        const sel = document.getElementById("stateSelect");
        const met = document.getElementById("metricSelect");
        if (sel && sel.value && met && met.value) {
          setTimeout(updateChart, 50);
        }
      }

      if (tabName === "NationalTab") {
        updateNationalTopChart();
        updateOperationSizes();
        drawEcoImpactCharts();
        drawMarketSectorsPie();
        drawDownstreamPie();
        drawDownstreamSection();
        drawIndustryOccupations();
        drawCommodityMap();
        loadRockTypePie();
        loadNationalPopulationIfNeeded();

        if (isFirstNationalVisit()) {
          drawNationalUnitValueMaps();
          setTimeout(() => drawNationalQuantityMaps(), 300);
          markNationalVisited();
        } else {
          drawNationalQuantityMaps();
          setTimeout(() => drawNationalUnitValueMaps(), 150);
        }
        drawNationalDistanceMaps();
      }

      if (tabName === "ProducersTab") {
        loadProducers();
        loadAllProducers();
      }

      if (tabName === "ImportsTab") {
        loadImports();
      }

      // NEW: End of Life Map Logic
      if (tabName === "EndLifeTab") {
        setTimeout(() => {
          initEndLifeMap();
          if (endLifeMap) {
            endLifeMap.invalidateSize();
          }
        }, 300);
      }

      if (tabName === "InternshipsTab") {
        setTimeout(() => {
          if (typeof initInternshipsMap === 'function') initInternshipsMap();
          if (window.internshipsMap) window.internshipsMap.invalidateSize();
        }, 300);
      }
    }

    function loadStates() {
      google.script.run.withSuccessHandler(function (states) {
        try {
          const select = document.getElementById('stateSelect');
          const metricSelect = document.getElementById('metricSelect');
          if (!select || !metricSelect) return;

          select.innerHTML = '';
          if (!Array.isArray(states) || states.length === 0) {
            select.innerHTML = '<option value="">No states</option>';
            return;
          }

          states.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s;
            opt.textContent = s;
            select.appendChild(opt);
          });

          select.selectedIndex = 0;
          metricSelect.selectedIndex = 0;

          setTimeout(() => {
            updateChart();
          }, 400);
        } catch (err) {
          console.error("loadStates error:", err);
        }
      }).getStates();
    }

    google.charts.load('current', { packages: ['corechart', 'geochart'] });

    google.charts.setOnLoadCallback(function () {
      const defaultBtn = document.getElementById("defaultTab");
      if (defaultBtn) defaultBtn.click();
      loadStates();
    });
  

    // Error Reporting
    window.onerror = function (msg, url, line, col, err) {
      const box = document.createElement('div');
      box.style.cssText = "position:fixed;left:10px;bottom:10px;z-index:99999;background:#ffecec;color:#900;border:1px solid #f5aca6;padding:10px;border-radius:6px;max-width:70vw;font:12px/1.4 monospace;";
      box.textContent = "JS error: " + msg + " @ " + (url || "") + ":" + line + ":" + (col || 0);
      document.body.appendChild(box);
    };

    document.addEventListener('DOMContentLoaded', function () {
      const defaultBtn = document.getElementById("defaultTab");
      if (defaultBtn) defaultBtn.click();

      if (typeof google !== "undefined" && google.script && google.script.run) {
        loadStates();
      }
    });
  

    let endLifeMap;
    let endLifeMarkers = [];

    function filterEndLifeMap() {
      const selectedCat = document.getElementById('endLifeMapFilter').value;
      endLifeMarkers.forEach(item => {
        if (selectedCat === "All" || item.category === selectedCat) {
          if (!endLifeMap.hasLayer(item.marker)) {
            item.marker.addTo(endLifeMap);
          }
        } else {
          if (endLifeMap.hasLayer(item.marker)) {
            endLifeMap.removeLayer(item.marker);
          }
        }
      });
    }

    function initEndLifeMap() {
      if (endLifeMap) return;

      // Initialize the map centered on US
      endLifeMap = L.map('end_life_map').setView([39.8283, -98.5795], 4);

      const streets = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(endLifeMap);

      const satellite = L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
        attribution: '© Google'
      });

      const baseMaps = {
        "Street View": streets,
        "Satellite View": satellite
      };
      L.control.layers(baseMaps).addTo(endLifeMap);

      // Fetch data from Google Apps Script backend
      google.script.run.withSuccessHandler(function (data) {
        if (!data) return;
        const groups = {};
        let categoryCounts = {};

        data.forEach(site => {
          const cat = site.category || 'Uncategorized';
          
          if (site.lat && site.lng) {
            let html = '<b>' + site.name + '</b><br>Type: ' + site.description;
            if (site.image_url) {
              html += '<br><img src="' + site.image_url + '" alt="' + site.name + '" style="width:100%; max-width:250px; margin-top:8px; border-radius:4px;">';
            }
            if (site.highlight) {
              html += '<br><div style="font-size:11px; margin-top:6px; color:#444;">' + site.highlight + '</div>';
            }
            if (site.link1 || site.link2) {
              html += '<div style="margin-top:6px;">';
              if (site.link1) html += '<a href="' + site.link1 + '" target="_blank">Source 1</a>';
              if (site.link1 && site.link2) html += ' | ';
              if (site.link2) html += '<a href="' + site.link2 + '" target="_blank">Source 2</a>';
              html += '</div>';
            }
            let marker = L.marker([site.lat, site.lng])
              .bindPopup(html, { maxWidth: 300 })
              .addTo(endLifeMap);
              
            endLifeMarkers.push({ marker: marker, category: cat });
          }

          if (!groups[cat]) groups[cat] = [];
          groups[cat].push(site);
          categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
        });

        let countsArr = Object.keys(categoryCounts).map(k => ({ cat: k, count: categoryCounts[k] }));
        countsArr.sort((a,b) => b.count - a.count);
        const sortedCategories = countsArr.map(x => x.cat);

        const filterSelect = document.getElementById('endLifeMapFilter');
        if (filterSelect) {
          filterSelect.innerHTML = '<option value="All">All Categories</option>';
          sortedCategories.forEach(c => {
            let opt = document.createElement('option');
            opt.value = c;
            opt.text = c;
            filterSelect.add(opt);
          });
        }

        const container = document.getElementById('end_life_categories_container');
        if (container) {
          let accordionHtml = '';
          
          sortedCategories.forEach(cat => {
            let catSitesHtml = groups[cat].map(site => {
              const imgSrc = site.image_url || 'https://via.placeholder.com/250x150?text=No+Photo';
              const stateText = site.state ? `${site.state} | ` : '';
              const formerText = site.former_use ? `From ${site.former_use} to ` : '';
              const endUseText = site.description ? site.description : '';
              const metaText = `${stateText}${formerText}${endUseText}`;

              let linksHtml = '';
              if (site.link1 || site.link2) {
                linksHtml += '<div class="eol-site-sources">';
                if (site.link1) linksHtml += `<a href="${site.link1}" target="_blank">Source 1</a>`;
                if (site.link1 && site.link2) linksHtml += ' | ';
                if (site.link2) linksHtml += `<a href="${site.link2}" target="_blank">Source 2</a>`;
                linksHtml += '</div>';
              }

              let cardHtml = '<div class="eol-site-card">';
              cardHtml += '<div class="eol-site-img-container"><img src="' + imgSrc + '" alt="' + site.name + '"></div>';
              cardHtml += '<div class="eol-site-info">';
              cardHtml += '<div class="eol-site-title">' + site.name + '</div>';
              cardHtml += '<div class="eol-site-meta">' + metaText + '</div>';
              cardHtml += '<div class="eol-site-desc">' + (site.highlight || 'No description available.') + '</div>';
              cardHtml += linksHtml;
              cardHtml += '</div></div>';
              return cardHtml;
            }).join('');

            accordionHtml += '<details class="eol-category-details">';
            accordionHtml += '<summary class="eol-category-summary"><span>' + cat + '</span>';
            accordionHtml += '<span style="margin-left: auto; margin-right: 12px; color:#666; font-size:14px; font-weight:normal;">' + groups[cat].length + ' Places</span></summary>';
            accordionHtml += '<div class="eol-category-content">' + catSitesHtml + '</div>';
            accordionHtml += '</details>';
          });
          container.innerHTML = accordionHtml;
        }

        const chartContainer = document.getElementById('end_life_chart_container');
        if (chartContainer && Object.keys(categoryCounts).length > 0) {
          chartContainer.style.display = 'block';
          const ctx = document.getElementById('endLifeCategoryChart').getContext('2d');
          
          const labels = countsArr.map(x => x.cat);
          const dataVals = countsArr.map(x => x.count);
          const total = dataVals.reduce((a, b) => a + b, 0);

          let endLifeDonutChart = window.endLifeDonutChart;
          if (endLifeDonutChart) endLifeDonutChart.destroy();
          window.endLifeDonutChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
              labels: labels.map((l, i) => l + ' (' + ((dataVals[i]/total)*100).toFixed(1) + '%)'),
              datasets: [{
                data: dataVals,
                backgroundColor: [
                  '#4e79a7', '#f28e2c', '#e15759', '#76b7b2', '#59a14f', '#edc949', '#af7aa1', '#ff9da7', '#9c755f', '#bab0ab'
                ]
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { position: 'right' }
              }
            }
          });
        }
      }).getEndLifeData();
    }

    // ============================================
    // NEW: Internships Map Logic
    // ============================================
    let internshipsDataCache = [];
    let internshipMarkers = [];
    let userZipMarker = null;

    function renderInternshipsAccordionList(groups) {
      const listContainer = document.getElementById('internships_list_container');
      if (!listContainer) return;
      let listHtml = '';
      const sortedCategories = Object.keys(groups).sort();
      
      sortedCategories.forEach(cat => {
        listHtml += '<h3 style="margin-top: 32px; margin-bottom: 16px; color: #2c3e50; border-bottom: 2px solid #ddd; padding-bottom: 8px;">' + cat + '</h3>';
        
        groups[cat].forEach(job => {
          let distText = job.distance ? '<span style="float: right; color: #e67e22; font-size: 14px;">' + Math.round(job.distance) + ' miles</span>' : '';
          let metaText = job.city && job.state ? job.city + ', ' + job.state : 'Remote / Unknown';
          
          listHtml += '<details class="eol-category-details">';
          listHtml += '<summary class="eol-category-summary" style="font-weight: 600; font-size: 15px;">';
          listHtml += '<div style="flex: 1;">' + job.title + ' <span style="font-weight: normal; color: #666;"> - ' + job.company + '</span></div>';
          listHtml += distText;
          listHtml += '</summary>';
          listHtml += '<div class="eol-category-content" style="padding: 16px 20px;">';
          
          let metaGrid = '<div style="display: flex; gap: 24px; margin-bottom: 12px; font-size: 14px;">';
          metaGrid += '<div><span style="font-weight: bold; color: #555;">Location:</span> ' + metaText + '</div>';
          if (job.period) {
            metaGrid += '<div><span style="font-weight: bold; color: #555;">Period:</span> ' + job.period + '</div>';
          }
          metaGrid += '</div>';
          listHtml += metaGrid;

          listHtml += '<p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.5; color: #333;">' + job.description + '</p>';
          
          if (job.about_company) {
            listHtml += '<div style="margin: 0 0 16px 0; font-size: 13px; line-height: 1.5; color: #777; background: #f9f9f9; padding: 12px; border-radius: 6px;"><b>About ' + job.company + ':</b><br>' + job.about_company + '</div>';
          }

          if (job.link) {
            listHtml += '<a href="' + job.link + '" target="_blank" style="display: inline-block; background: #3498db; color: #fff; padding: 8px 16px; text-decoration: none; border-radius: 4px; font-weight: bold;">Apply Here</a>';
          }
          listHtml += '</div></details>';
        });
      });
      listContainer.innerHTML = listHtml;
    }

    function initInternshipsMap() {
      if (window.internshipsMap) return;

      // Initialize map centered on US
      window.internshipsMap = L.map('internships_map').setView([39.8283, -98.5795], 4);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(window.internshipsMap);

      // Add a dedicated feature group for internship markers and zip code
      window.internshipsLayerGroup = L.featureGroup().addTo(window.internshipsMap);

      // Fetch data from backend
      google.script.run.withSuccessHandler(function (data) {
        if (!data) return;
        internshipsDataCache = data;
        renderInternshipMarkers(data);
      }).getInternshipsData();
    }

    function renderInternshipMarkers(dataList) {
      // Clear existing markers
      if (window.internshipsLayerGroup) {
        window.internshipsLayerGroup.clearLayers();
      }
      internshipMarkers = [];

      let locGroups = {};
      let listGroups = {};

      dataList.forEach(job => {
        if (!job.lat || !job.lng) return;

        // --- GROUPING FOR LIST ---
        const cat = job.category || 'General';
        if (!listGroups[cat]) listGroups[cat] = [];
        listGroups[cat].push(job);

        // --- GROUPING FOR MARKERS ---
        const coordKey = job.lat + ',' + job.lng;
        if (!locGroups[coordKey]) locGroups[coordKey] = [];
        locGroups[coordKey].push(job);
      });

      // --- GENERATE LIST OVERVIEW ---
      // Draw the default full list originally
      renderInternshipsAccordionList(listGroups);

      // --- GENERATE MARKERS ---
      Object.keys(locGroups).forEach(coordKey => {
         const jobsAtLoc = locGroups[coordKey];
         const firstJob = jobsAtLoc[0];

         let html = '<div style="font-family: Arial, sans-serif; min-width: 220px; max-height: 250px; overflow-y: auto; padding-right: 8px;">';
         
         if (jobsAtLoc.length > 1) {
            html += '<div style="margin: 0 0 12px 0; font-size: 13px; font-weight: bold; background: #e8f4f8; padding: 6px; text-align: center; border-radius: 4px; color: #2980b9;">' + jobsAtLoc.length + ' Opportunities at this Location</div>';
         }

         jobsAtLoc.forEach((job, index) => {
            let btmBorder = (index === jobsAtLoc.length - 1) ? 'none' : '1px solid #eee';
            html += '<div style="margin-bottom: 12px; border-bottom: ' + btmBorder + '; padding-bottom: 8px;">';
            html += '<h3 style="margin: 0 0 4px 0; font-size: 15px; color: #2c3e50;">' + job.title + '</h3>';
            let companyText = job.period ? job.company + ' (' + job.period + ')' : job.company;
            html += '<h4 style="margin: 0 0 8px 0; font-size: 13px; color: #555;">' + companyText + '</h4>';
            html += '<p style="margin: 0; font-size: 12px; color: #666;"><b>Location:</b> ' + job.city + ', ' + job.state + '</p>';
            if (job.distance) {
               html += '<div style="color: #e67e22; font-weight: bold; font-size: 12px; margin-top: 4px;">Distance: ' + Math.round(job.distance) + ' miles</div>';
            }
            html += '</div>';
         });
         html += '</div>';

         let marker = L.marker([firstJob.lat, firstJob.lng]).bindPopup(html);
         
         marker.on('click', function() {
            let filteredGroups = {};
            jobsAtLoc.forEach(job => {
              const c = job.category || 'General';
              if (!filteredGroups[c]) filteredGroups[c] = [];
              filteredGroups[c].push(job);
            });
            renderInternshipsAccordionList(filteredGroups);
         });

         marker.addTo(window.internshipsLayerGroup);
         internshipMarkers.push(marker);
      });

      if (!window.internshipsMap._hasPopupCloseEvent) {
         window.internshipsMap.on('popupclose', function() {
            renderInternshipsAccordionList(listGroups);
         });
         window.internshipsMap._hasPopupCloseEvent = true;
      }

      // Fit bounds if we have markers
      if (internshipMarkers.length > 0) {
        window.internshipsMap.fitBounds(window.internshipsLayerGroup.getBounds(), { padding: [50, 50] });
      } else {
        // Fallback to national zoom if no markers match
        window.internshipsMap.setView([39.8283, -98.5795], 4);
      }
    }

    function filterInternshipsByZip() {
      const zipCodeStr = document.getElementById('internZipCode').value.trim();
      const distanceLimit = document.getElementById('internDistance').value;
      const errorDiv = document.getElementById('internships_map_error');
      errorDiv.style.display = 'none';

      if (distanceLimit === 'all' || zipCodeStr === '') {
        // Render all without distance sorting
        renderInternshipMarkers(internshipsDataCache);
        if (userZipMarker) {
          window.internshipsLayerGroup.removeLayer(userZipMarker);
          userZipMarker = null;
        }
        return;
      }

      // Convert zipcode to strict format (first 5)
      const zipCode = zipCodeStr.substring(0, 5);
      
      if (!/^\d{5}$/.test(zipCode)) {
        errorDiv.textContent = 'Please enter a valid 5-digit US ZIP code.';
        errorDiv.style.display = 'block';
        return;
      }

      // Fetch lat/lng from open source API
      fetch('https://api.zippopotam.us/us/' + zipCode)
        .then(response => {
          if (!response.ok) throw new Error('ZIP code not found.');
          return response.json();
        })
        .then(data => {
          if (!data || !data.places || data.places.length === 0) {
            throw new Error('ZIP code locations are empty.');
          }

          const place = data.places[0];
          const originLat = parseFloat(place.latitude);
          const originLng = parseFloat(place.longitude);
          const originLatLng = L.latLng(originLat, originLng);
          
          const maxDistanceMiles = parseFloat(distanceLimit);
          const METERS_PER_MILE = 1609.34;
          
          let filteredJobs = [];

          internshipsDataCache.forEach(job => {
            if (!job.lat || !job.lng) return;
            const jobLatLng = L.latLng(job.lat, job.lng);
            const distanceMeters = originLatLng.distanceTo(jobLatLng);
            const distanceMiles = distanceMeters / METERS_PER_MILE;

            if (distanceMiles <= maxDistanceMiles) {
              // Clone the job object to attach distance without modifying the cache
              let jobWithDist = Object.assign({}, job);
              jobWithDist.distance = distanceMiles;
              filteredJobs.push(jobWithDist);
            }
          });

          // Sort by closest
          filteredJobs.sort((a, b) => a.distance - b.distance);

          // Render the mapped jobs
          renderInternshipMarkers(filteredJobs);

          // Add a distinctive marker for the user's zip code
          const originIcon = L.divIcon({
            html: '<div style="background-color: #e74c3c; width: 14px; height: 14px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 0 5px rgba(0,0,0,0.5);"></div>',
            className: 'origin-marker-icon',
            iconSize: [20, 20],
            iconAnchor: [10, 10]
          });
          
          userZipMarker = L.marker([originLat, originLng], { icon: originIcon })
            .bindPopup("<b>Your Location (ZIP: " + zipCode + ")</b><br>" + place["place name"] + ", " + place["state abbreviation"])
            .addTo(window.internshipsLayerGroup);

          // Re-evaluate bounds to include origin
          window.internshipsMap.fitBounds(window.internshipsLayerGroup.getBounds(), { padding: [50, 50], maxZoom: 12 });

          if (filteredJobs.length === 0) {
            errorDiv.textContent = 'No local opportunities found within ' + distanceLimit + ' miles of ' + zipCode + '.';
            errorDiv.style.display = 'block';
          }

        })
        .catch(err => {
          errorDiv.textContent = 'Error finding coordinates for that ZIP Code.';
          errorDiv.style.display = 'block';
          console.error('Geocoding error:', err);
        });
    }

    function resetInternshipsFilter() {
      document.getElementById('internZipCode').value = '';
      document.getElementById('internDistance').value = 'all';
      document.getElementById('internships_map_error').style.display = 'none';
      if (userZipMarker) {
        window.internshipsLayerGroup.removeLayer(userZipMarker);
        userZipMarker = null;
      }
      renderInternshipMarkers(internshipsDataCache);
    }

    // NEW: Mining Schools Logic
    function loadMiningSchools() {
      google.script.run
        .withSuccessHandler(function(data) {
          if (!data || data.length === 0) return;
          renderMiningSchoolsList(data);
          initMiningSchoolsMap(data);
        })
        .withFailureHandler(function(err) {
           console.error("Mining Schools load error:", err);
        })
        .getMiningSchoolsData();
    }

    function renderMiningSchoolsList(data) {
      const existingContainer = document.getElementById('mining_schools_existing_list');
      const emergingContainer = document.getElementById('mining_schools_emerging_list');
      
      existingContainer.innerHTML = '';
      emergingContainer.innerHTML = '';

      data.forEach(school => {
         // Create the item block
         const div = document.createElement('div');
         div.style.padding = "10px 14px";
         div.style.background = "#fff";
         div.style.border = "1px solid #e0e0e0";
         div.style.borderRadius = "6px";
         div.style.boxShadow = "0 1px 3px rgba(0,0,0,0.02)";
         div.style.display = "flex";
         div.style.alignItems = "center";
         div.style.justifyContent = "space-between";
         div.style.gap = "8px";

         // Left context: Name + Note
         const leftWrap = document.createElement('div');
         leftWrap.style.display = "flex";
         leftWrap.style.flexDirection = "column";

         const titleRow = document.createElement('div');
         const nameSpan = document.createElement('span');
         nameSpan.style.fontWeight = "600";
         nameSpan.style.color = "#333";
         nameSpan.textContent = school.school_name;
         titleRow.appendChild(nameSpan);

         if (school.note) {
             const noteSpan = document.createElement('span');
             noteSpan.style.color = "#666";
             noteSpan.style.fontSize = "13px";
             noteSpan.style.fontStyle = "italic";
             noteSpan.style.marginLeft = "6px";
             noteSpan.textContent = `(${school.note})`;
             titleRow.appendChild(noteSpan);
         }
         leftWrap.appendChild(titleRow);
         div.appendChild(leftWrap);

         // Right context: NSSGA Badge
         if (school.nssga_chapter && school.nssga_chapter.toUpperCase() === 'Y') {
            const badge = document.createElement('span');
            badge.style.background = "linear-gradient(135deg, #002D62, #0e4f74)";
            badge.style.color = "#fff";
            badge.style.padding = "4px 8px";
            badge.style.borderRadius = "12px";
            badge.style.fontSize = "11px";
            badge.style.fontWeight = "bold";
            badge.style.letterSpacing = "0.5px";
            badge.style.whiteSpace = "nowrap";
            badge.style.boxShadow = "0 2px 4px rgba(0,45,98,0.2)";
            badge.innerHTML = "★ NSSGA Chapter";
            div.appendChild(badge);
         }

         // Place into corresponding column
         if (school.program && school.program.toLowerCase().includes('emerging')) {
             emergingContainer.appendChild(div);
         } else {
             existingContainer.appendChild(div);
         }
      });
    }

    let miningSchoolsMap = null;
    function initMiningSchoolsMap(data) {
       if (miningSchoolsMap) {
          miningSchoolsMap.remove();
       }
       
       miningSchoolsMap = L.map('mining_schools_map_container', {
          zoomControl: false,
          dragging: false,
          scrollWheelZoom: false,
          doubleClickZoom: false,
          boxZoom: false,
          keyboard: false
       });

       L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
          attribution: '&copy; <a href="https://carto.com/attributions">CARTO</a>'
       }).addTo(miningSchoolsMap);

       const schoolCoords = {
          "Colorado School of Mines": [39.751, -105.222],
          "Michigan Tech": [47.118, -88.546],
          "Missouri S&T": [37.955, -91.773],
          "Montana Tech": [46.012, -112.557],
          "New Mexico Tech": [34.066, -106.905],
          "Penn State": [40.798, -77.859],
          "South Dakota School of Mines and Technology": [44.074, -103.205],
          "University of Arizona": [32.231, -110.950],
          "University of Alaska Fairbanks": [64.856, -147.826],
          "University of Kentucky": [38.030, -84.503],
          "University of Nevada, Reno": [39.544, -119.816],
          "University of Utah": [40.764, -111.842],
          "Virginia Tech": [37.228, -80.422],
          "West Virginia University": [39.635, -79.955],
          "Tennessee State": [36.166, -86.828],
          "Bluefield State": [37.266, -81.240],
          "University of Idaho": [46.726, -117.012],
          "University of Texas at El Paso": [31.770, -106.505],
          "Columbia University": [40.807, -73.962]
       };

       const markers = [];

       data.forEach(school => {
          const latlng = schoolCoords[school.school_name];
          if (!latlng) return;

          const isEmerging = school.program && school.program.toLowerCase().includes('emerging');
          const hasNssga = school.nssga_chapter && school.nssga_chapter.toUpperCase() === 'Y';
          
          const bgColor = isEmerging ? '#8A2C14' : '#002D62';
          const innerHtml = hasNssga ? '<div style="color:white; font-size:10px; line-height:18px; text-align:center;">★</div>' : '';

          const customIcon = L.divIcon({
              className: 'custom-school-marker',
              html: `<div style="background-color: ${bgColor}; width: 18px; height: 18px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.4);">${innerHtml}</div>`,
              iconSize: [22, 22],
              iconAnchor: [11, 11]
          });

          const marker = L.marker(latlng, { icon: customIcon }).addTo(miningSchoolsMap);
          marker.bindTooltip(`<b>${school.school_name}</b><br>${school.program}`, { direction: 'top', offset: [0, -10] });
          markers.push(marker);
       });

       if (markers.length > 0) {
          const group = new L.featureGroup(markers);
          miningSchoolsMap.fitBounds(group.getBounds(), { padding: [30, 30] });
       }
    }
  