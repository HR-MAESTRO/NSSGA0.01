<script type="text/javascript" src="https://www.gstatic.com/charts/loader.js"></script>
<script src="https://unpkg.com/leaflet/dist/leaflet.js"></script>
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<script src="https://cdn.jsdelivr.net/npm/chartjs-plugin-datalabels@2.2.0"></script>
<script>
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
  </script>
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
        // Initial setup for the checkboxes
        setTimeout(() => {
            const cbS = document.getElementById("stateShowGDP");
            if(cbS && sm) cbS.checked = (sm.value === "Total Value");
            const cbN = document.getElementById("natShowGDP");
            if(cbN && nm) cbN.checked = (nm.value === "Total Value");
        }, 100);
    });
  </script>
<script>
    var safetyMSHALoaded = false;

    function loadMSHAFatalitiesData() {
        if (safetyMSHALoaded) return;
        safetyMSHALoaded = true;
        
        const callGAS = (fn) => new Promise((res, rej) => google.script.run.withSuccessHandler(res).withFailureHandler(rej)[fn]());
        
        Promise.all([
          callGAS('getSafetyAllFatalities'),
          callGAS('getSafety10YRFatalities')
        ]).then(results => {
          renderMSHAFatalities(results[0], results[1]);
        }).catch(err => {
          console.error("Error loading MSHA data:", err);
          safetyMSHALoaded = false;
        });
    }

    var travelData = [];
    var staffPhotos = {};
    var travelMap = null;
    var travelMarkers = [];
    var stateLayer = null;
    var travelLoaded = false;

    function loadNSSGATravelData() {
        if (travelLoaded) return;
        travelLoaded = true;
        
        const callGAS = (fn) => new Promise((res, rej) => google.script.run.withSuccessHandler(res).withFailureHandler(rej)[fn]());
        
        Promise.all([
            callGAS('getGARAShadowTravel'),
            callGAS('getGARAShadowPhotos')
        ]).then(results => {
            travelData = results[0];
            staffPhotos = results[1];
            initTravelTab();
        }).catch(err => {
            console.error("Error loading travel data:", err);
            travelLoaded = false;
        });
    }

    function initTravelTab() {
        // Initialize Map
        if (!travelMap) {
            travelMap = L.map('travel_map').setView([37.8, -96], 4);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; OpenStreetMap contributors'
            }).addTo(travelMap);
            
            // Load States GeoJSON (reuse if possible, or fetch)
            fetch('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json')
                .then(res => res.json())
                .then(geojson => {
                    stateLayer = L.geoJson(geojson, {
                        style: { color: '#002D62', weight: 1, fillOpacity: 0.05 },
                        onEachFeature: (feature, layer) => {
                            layer.on('click', () => {
                                showStateTrips(feature.properties.name);
                            });
                            layer.on('mouseover', () => { layer.setStyle({ fillOpacity: 0.15 }); });
                            layer.on('mouseout', () => { layer.setStyle({ fillOpacity: 0.05 }); });
                        }
                    }).addTo(travelMap);
                });
        }

        // Fill Staff Select
        const staffNames = [...new Set(travelData.map(r => r.Staff))].sort();
        const select = document.getElementById('travel_staff_select');
        select.innerHTML = '<option value="All">All Staff</option>' + staffNames.map(s => `<option value="${s}">${s}</option>`).join('');

        // Set default dates (Current Year)
        const currentYear = new Date().getFullYear();
        document.getElementById('travel_from_date').value = `${currentYear}-01-01`;
        document.getElementById('travel_to_date').value = `${currentYear}-12-31`;

        filterTravelData();
    }

    const cityCoords = {
        "Macon, GA": [32.8407, -83.6324],
        "Washington, DC": [38.9072, -77.0369],
        "Alexandria, VA": [38.8048, -77.0469],
        "Arlington, VA": [38.8783, -77.0687],
        "Richmond, VA": [37.5407, -77.4360],
        "Atlanta, GA": [33.7490, -84.3880],
        "Nashville, TN": [36.1627, -86.7816],
        "Austin, TX": [30.2672, -97.7431],
        "Houston, TX": [29.7604, -95.3698],
        "Dallas, TX": [32.7767, -96.7970],
        "Chicago, IL": [41.8781, -87.6298],
        "Indianapolis, IN": [39.7684, -86.1581],
        "Columbus, OH": [39.9612, -82.9988],
        "Sacramento, CA": [38.5816, -121.4944],
        "Phoenix, AZ": [33.4484, -112.0740],
        "Denver, CO": [39.7392, -104.9903],
        "Tallahassee, FL": [30.4383, -84.2807],
        "Orlando, FL": [28.5383, -81.3792],
        "Miami, FL": [25.7617, -80.1918],
        "Las Vegas, NV": [36.1699, -115.1398],
        "Salt Lake City, UT": [40.7608, -111.8910],
        "Seattle, WA": [47.6062, -122.3321],
        "Portland, OR": [45.5152, -122.6784],
        "Boston, MA": [42.3601, -71.0589],
        "Philadelphia, PA": [39.9526, -75.1652],
        "Charlotte, NC": [35.2271, -80.8431],
        "Raleigh, NC": [35.7796, -78.6382],
        "Charleston, SC": [32.7765, -79.9311],
        "Columbia, SC": [34.0007, -81.0348],
        "Little Rock, AR": [34.7465, -92.2896],
        "Montgomery, AL": [32.3668, -86.3000],
        "Jackson, MS": [32.2988, -90.1848],
        "Baton Rouge, LA": [30.4515, -91.1871],
        "New Orleans, LA": [29.9511, -90.0715],
        "Oklahoma City, OK": [35.4676, -97.5164],
        "Topeka, KS": [39.0473, -95.6752],
        "Lincoln, NE": [40.8136, -96.7026],
        "Des Moines, IA": [41.5868, -93.6250],
        "Jefferson City, MO": [38.5767, -92.1735],
        "Madison, WI": [43.0731, -89.4012],
        "St. Paul, MN": [44.9537, -93.0900],
        "Lansing, MI": [42.7325, -84.5555],
        "Albany, NY": [42.6526, -73.7562],
        "Harrisburg, PA": [40.2732, -76.8867],
        "Trenton, NJ": [40.2206, -74.7597],
        "Hartford, CT": [41.7658, -72.6734],
        "Providence, RI": [41.8240, -71.4128],
        "Concord, NH": [43.2081, -71.5375],
        "Montpelier, VT": [44.2601, -72.5754],
        "Augusta, ME": [44.3106, -69.7795],
        "Frankfort, KY": [38.1973, -84.8733],
        "Charleston, WV": [38.3498, -81.6326],
        "Annapolis, MD": [38.9784, -76.4922],
        "Dover, DE": [39.1582, -75.5244]
    };

    const stateCenters = {
        "AL": [32.806671, -86.791130], "AK": [61.370716, -152.404419], "AZ": [33.729759, -111.431221], "AR": [34.969704, -92.373123],
        "CA": [36.116203, -119.681564], "CO": [39.059811, -105.311104], "CT": [41.597782, -72.755371], "DE": [39.318523, -75.507141],
        "FL": [27.766279, -81.686783], "GA": [33.040619, -83.643074], "HI": [21.094318, -157.498337], "ID": [44.240459, -114.478828],
        "IL": [40.349457, -88.986137], "IN": [39.849426, -86.258278], "IA": [42.011539, -93.210526], "KS": [38.526600, -96.726486],
        "KY": [37.668140, -84.670067], "LA": [31.169546, -91.867805], "ME": [44.693947, -69.381927], "MD": [39.063946, -76.802101],
        "MA": [42.230171, -71.530106], "MI": [43.326618, -84.536095], "MN": [45.694454, -93.900192], "MS": [32.741646, -89.678696],
        "MO": [38.456085, -92.288368], "MT": [46.921925, -110.454353], "NE": [41.125370, -98.268082], "NV": [38.313515, -117.055374],
        "NH": [43.452492, -71.563896], "NJ": [40.298904, -74.521011], "NM": [34.840515, -106.248482], "NY": [42.165726, -74.948051],
        "NC": [35.630066, -79.806419], "ND": [47.528912, -99.784012], "OH": [40.388783, -82.764915], "OK": [35.565342, -96.928917],
        "OR": [44.572021, -122.070938], "PA": [40.590752, -77.209755], "RI": [41.680893, -71.511780], "SC": [33.856892, -80.945007],
        "SD": [44.299782, -99.438828], "TN": [35.747845, -86.692345], "TX": [31.054487, -97.563461], "UT": [40.150032, -111.862434],
        "VT": [44.045876, -72.710686], "VA": [37.769337, -78.169968], "WA": [47.400902, -121.490494], "WV": [38.491226, -80.954453],
        "WI": [44.268543, -89.616508], "WY": [42.755966, -107.302490], "DC": [38.9072, -77.0369]
    };

    function geocodeTravel(location) {
        if (cityCoords[location]) return cityCoords[location];
        const parts = location.split(',').map(s => s.trim());
        if (parts.length > 1) {
            const state = parts[parts.length - 1].toUpperCase();
            if (stateCenters[state]) {
                // Add tiny jitter to avoid overlapping markers
                return [stateCenters[state][0] + (Math.random() - 0.5) * 0.5, stateCenters[state][1] + (Math.random() - 0.5) * 0.5];
            }
        }
        return null;
    }

    function excelToJSDate(serial) {
        if (!serial || isNaN(serial)) return null;
        return new Date(Math.round((serial - 25569) * 86400 * 1000));
    }

    function formatDateSafely(serial) {
        const d = excelToJSDate(serial);
        return d ? d.toLocaleDateString() : 'N/A';
    }

    function filterTravelData() {
        const staff = document.getElementById('travel_staff_select').value;
        const from = new Date(document.getElementById('travel_from_date').value);
        const to = new Date(document.getElementById('travel_to_date').value);
        
        const filtered = travelData.filter(r => {
            const d = excelToJSDate(r.From);
            if (!d) return false;
            if (staff !== 'All' && r.Staff !== staff) return false;
            if (d < from || d > to) return false;
            return true;
        });

        renderTravelMarkers(filtered);
        updateTravelStats(filtered);
    }

    function resetTravelFilters() {
        const currentYear = new Date().getFullYear();
        document.getElementById('travel_staff_select').value = 'All';
        document.getElementById('travel_from_date').value = `${currentYear}-01-01`;
        document.getElementById('travel_to_date').value = `${currentYear}-12-31`;
        filterTravelData();
    }

    function renderTravelMarkers(data) {
        travelMarkers.forEach(m => travelMap.removeLayer(m));
        travelMarkers = [];

        const now = new Date();
        data.forEach(r => {
            const coords = geocodeTravel(r.Location);
            if (!coords) return;

            const isUpcoming = excelToJSDate(r.From) > now;
            const photoUrl = staffPhotos[r.Staff] || 'https://www.nssga.org/sites/default/files/styles/medium/public/default_images/default-avatar.png';
            
            const icon = L.divIcon({
                className: 'custom-staff-marker',
                html: `
                    <div class="staff-marker-icon">
                        <img src="${photoUrl}" class="staff-marker-img ${isUpcoming ? 'trip-upcoming' : 'trip-past'}">
                        <div class="staff-marker-dot ${isUpcoming ? 'dot-upcoming' : 'dot-past'}"></div>
                    </div>
                `,
                iconSize: [40, 40],
                iconAnchor: [20, 40]
            });

            const marker = L.marker(coords, { icon: icon }).addTo(travelMap);
            marker.on('click', () => showTripDetail(r));
            travelMarkers.push(marker);
        });

        if (travelMarkers.length > 0) {
            const group = new L.featureGroup(travelMarkers);
            travelMap.fitBounds(group.getBounds().pad(0.1));
        }
    }

    function showTripDetail(trip) {
        const panel = document.getElementById('travel_side_panel');
        const photoUrl = staffPhotos[trip.Staff] || 'https://www.nssga.org/sites/default/files/styles/medium/public/default_images/default-avatar.png';
        const fromDate = formatDateSafely(trip.From);
        const toDate = formatDateSafely(trip.To);
        const tripDate = excelToJSDate(trip.From);
        const isUpcoming = tripDate && tripDate > new Date();

        panel.innerHTML = `
            <div class="trip-detail-card">
                <div class="trip-detail-staff">
                    <img src="${photoUrl}" class="trip-detail-photo">
                    <div>
                        <div class="trip-detail-name">${trip.Staff}</div>
                        <div class="trip-detail-date">${fromDate} - ${toDate}</div>
                    </div>
                </div>
                <div class="trip-detail-event">${trip.Event}</div>
                <div style="font-size:12px; color:#64748b; margin-bottom:8px;">📍 ${trip.Location}</div>
                <div class="trip-detail-desc">${trip['Public Notes'] || 'No additional details provided.'}</div>
                <div class="trip-detail-tag ${isUpcoming ? 'dot-upcoming' : 'dot-past'}" style="color:#fff; padding:4px 10px;">
                    ${isUpcoming ? 'Upcoming' : 'Completed'}
                </div>
                ${trip['Agenda link'] ? `<div style="margin-top:12px;"><a href="${trip['Agenda link']}" target="_blank" style="color:#002D62; font-weight:700; font-size:13px; text-decoration:none;">📄 View Agenda</a></div>` : ''}
            </div>
        `;
    }

    function showStateTrips(stateName) {
        // Find state abbreviation from name if possible
        const stateMap = {
            "Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR", "California": "CA", "Colorado": "CO", "Connecticut": "CT", "Delaware": "DE", "Florida": "FL", "Georgia": "GA", "Hawaii": "HI", "Idaho": "ID", "Illinois": "IL", "Indiana": "IN", "Iowa": "IA", "Kansas": "KS", "Kentucky": "KY", "Louisiana": "LA", "Maine": "ME", "Maryland": "MD", "Massachusetts": "MA", "Michigan": "MI", "Minnesota": "MN", "Mississippi": "MS", "Missouri": "MO", "Montana": "MT", "Nebraska": "NE", "Nevada": "NV", "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH", "Oklahoma": "OK", "Oregon": "OR", "Pennsylvania": "PA", "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD", "Tennessee": "TN", "Texas": "TX", "Utah": "UT", "Vermont": "VT", "Virginia": "VA", "Washington": "WA", "West Virginia": "WV", "Wisconsin": "WI", "Wyoming": "WY"
        };
        const abbr = stateMap[stateName];
        if (!abbr) return;

        const trips = travelData.filter(r => r.Location.includes(abbr) || r.Location.includes(stateName));
        const panel = document.getElementById('travel_side_panel');
        
        if (trips.length === 0) {
            panel.innerHTML = `<div style="text-align:center; color:#94a3b8; margin:auto;">No trips found for ${stateName}.</div>`;
            return;
        }

        let html = `<h4 style="margin-bottom:16px; border-bottom:2px solid #002D62; padding-bottom:8px;">Trips in ${stateName}</h4>`;
        trips.forEach(trip => {
            const photoUrl = staffPhotos[trip.Staff] || 'https://www.nssga.org/sites/default/files/styles/medium/public/default_images/default-avatar.png';
            const fromDate = formatDateSafely(trip.From);
            html += `
                <div class="trip-detail-card" style="cursor:pointer;" onclick="showTripDetail(${JSON.stringify(trip).replace(/"/g, '&quot;')})">
                    <div style="display:flex; justify-content:space-between; align-items:start;">
                        <div style="font-weight:700; color:#002D62;">${trip.Event}</div>
                        <img src="${photoUrl}" style="width:24px; height:24px; border-radius:50%;">
                    </div>
                    <div style="font-size:11px; color:#64748b;">${fromDate} · ${trip.Staff}</div>
                </div>
            `;
        });
        panel.innerHTML = html;
    }

    function updateTravelStats(data) {
        const currentYear = new Date().getFullYear();
        const thisYearData = data.filter(r => {
            const d = excelToJSDate(r.From);
            return d && d.getFullYear() === currentYear;
        });
        
        const total = thisYearData.length;
        // Logic for "booked": assume if there is a 'From' date and it's present, it's considered for stats
        // but user specifically asked for "trips booked", maybe there's a status? 
        // I'll check if 'Activity' contains 'Booked' or similar, or just use all as a baseline.
        // Actually, looking at the spreadsheet, there isn't a explicit "Booked" column, but maybe they mean all rows?
        // Wait, "Participation in a Panel, Committee meetings, Regulatory meetings..."
        
        const catCounts = {
            "Talks/Presentations": 0,
            "Conferences": 0,
            "Panels": 0,
            "Committee": 0,
            "Regulatory": 0
        };

        thisYearData.forEach(r => {
            const act = String(r.Activity || "").toLowerCase();
            if (act.includes('talk') || act.includes('presentation')) catCounts["Talks/Presentations"]++;
            if (act.includes('conference')) catCounts["Conferences"]++;
            if (act.includes('panel')) catCounts["Panels"]++;
            if (act.includes('committee')) catCounts["Committee"]++;
            if (act.includes('regulatory')) catCounts["Regulatory"]++;
        });

        const statsContainer = document.getElementById('travel_stats_container');
        statsContainer.innerHTML = `
            <div class="travel-stat-card"><div class="travel-stat-value">${total}</div><div class="travel-stat-label">Total Trips (${currentYear})</div></div>
            <div class="travel-stat-card"><div class="travel-stat-value">${catCounts["Talks/Presentations"]}</div><div class="travel-stat-label">Presentations/Talks</div></div>
            <div class="travel-stat-card"><div class="travel-stat-value">${catCounts["Conferences"]}</div><div class="travel-stat-label">Scientific Conferences</div></div>
            <div class="travel-stat-card"><div class="travel-stat-value">${catCounts["Panels"]}</div><div class="travel-stat-label">Panel Participation</div></div>
            <div class="travel-stat-card"><div class="travel-stat-value">${catCounts["Committee"]}</div><div class="travel-stat-label">Committee Meetings</div></div>
            <div class="travel-stat-card"><div class="travel-stat-value">${catCounts["Regulatory"]}</div><div class="travel-stat-label">Regulatory Meetings</div></div>
        `;
    }

    function loadMSHAFatalitiesData() {
        if (safetyMSHALoaded) return;
        safetyMSHALoaded = true;
        
        const callGAS = (fn) => new Promise((res, rej) => google.script.run.withSuccessHandler(res).withFailureHandler(rej)[fn]());
        
        Promise.all([
          callGAS('getSafetyAllFatalities'),
          callGAS('getSafety10YRFatalities')
        ]).then(results => {
          renderMSHAFatalities(results[0], results[1]);
        }).catch(err => {
          console.error("Error loading MSHA data:", err);
          safetyMSHALoaded = false;
        });
    }

    function renderMSHAFatalities(allData, tenData) {
        if (!allData || !allData.length) return;

        // Register the plugin globally for these charts
        Chart.register(ChartDataLabels);

        // 1. Trend Line
        new Chart(document.getElementById('msha_trend_canvas').getContext('2d'), {
            type: 'line',
            data: {
                labels: allData.map(r => r.Year),
                datasets: [{
                    label: 'Fatalities',
                    data: allData.map(r => r.Fatalities),
                    borderColor: '#002D62',
                    backgroundColor: 'rgba(0, 45, 98, 0.1)',
                    fill: true, tension: 0.4, borderWeight: 3
                }]
            },
            options: { 
                responsive: true, 
                maintainAspectRatio: false, 
                plugins: { legend: { display: false }, datalabels: { display: false } } 
            }
        });

        // 2. 10-Year Ops & Causes
        if (!tenData || tenData.length < 2) return;
        const causes = tenData.slice(1);
        
        const totalFac = causes.reduce((s, r) => s + (Number(r.Sum) || 0), 0);
        const totalSurf = causes.reduce((s, r) => s + (Number(r.Sum_1) || 0), 0);
        const totalUG = causes.reduce((s, r) => s + (Number(r.Sum_2) || 0), 0);

        const commonPieOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: { boxWidth: 12, padding: 10, font: { size: 10, family: 'Inter' } }
                },
                datalabels: { display: false }
            }
        };

        const totalOps = totalFac + totalSurf + totalUG;
        const opsLabels = ['Facility', 'Surface', 'Underground'].map((l, i) => {
            const val = [totalFac, totalSurf, totalUG][i];
            const pct = totalOps > 0 ? (val * 100 / totalOps).toFixed(1) : 0;
            return `${l} (${pct}%)`;
        });

        new Chart(document.getElementById('msha_ops_canvas').getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: opsLabels,
                datasets: [{ 
                    data: [totalFac, totalSurf, totalUG],
                    backgroundColor: ['#002D62', '#8A2C14', '#4e79a7']
                }]
            },
            options: { ...commonPieOptions, cutout: '60%' }
        });

        const causeColors = [ '#002D62', '#8A2C14', '#4e79a7', '#59a14f', '#e15759', '#f28e2c', '#76b7b2', '#af7aa1', '#ff9da7', '#9c755f' ];

        const renderPie = (id, mapper) => {
            const sorted = [...causes].sort((a,b) => mapper(b) - mapper(a)).filter(r => mapper(r) > 0);
            const top = sorted.slice(0, 7);
            const otherSum = sorted.slice(7).reduce((s, r) => s + mapper(r), 0);
            const rawLabels = top.map(r => r.Cause);
            const data = top.map(r => mapper(r));
            if (otherSum > 0) { rawLabels.push('Others'); data.push(otherSum); }

            const total = data.reduce((a, b) => a + b, 0);
            const labels = rawLabels.map((l, i) => {
                const pct = total > 0 ? (data[i] * 100 / total).toFixed(1) : 0;
                return `${l} (${pct}%)`;
            });

            new Chart(document.getElementById(id).getContext('2d'), {
                type: 'pie',
                data: { labels, datasets: [{ data, backgroundColor: causeColors }] },
                options: commonPieOptions
            });
        };

        renderPie('msha_causes_all_canvas', r => (Number(r.Sum)||0) + (Number(r.Sum_1)||0) + (Number(r.Sum_2)||0));
        renderPie('msha_causes_fac_canvas', r => Number(r.Sum)||0);
        renderPie('msha_causes_surf_canvas', r => Number(r.Sum_1)||0);
        renderPie('msha_causes_ug_canvas', r => Number(r.Sum_2)||0);
    }
  </script>
<script>
    var garaCongressLoaded = false;
    function loadGARACongressData() {
      if (garaCongressLoaded) return;
      garaCongressLoaded = true;
      google.script.run.withSuccessHandler(renderGARACongressData).getGARAKeyCommittees();
    }
    function toggleGaraCard(id) { document.getElementById(id).classList.toggle('open'); }
    function renderGARACongressData(data) {
      if (!data || !data.length) return;
      var container = document.getElementById('gara_congress_content');
      var chambers = {};
      data.forEach(function(r) { var ch = r.Chamber || 'Other'; if (!chambers[ch]) chambers[ch] = []; chambers[ch].push(r); });
      var chamberIcons = { 'House': '🏠', 'Senate': '🏛️' };
      var html = '';
      Object.keys(chambers).forEach(function(chamber) {
        html += '<div class="gara-chamber-label"><span style="font-size:20px;">' + (chamberIcons[chamber] || '') + '</span>' + chamber + '</div>';
        chambers[chamber].forEach(function(comm, ci) {
          var cardId = 'gara-comm-' + chamber.replace(/\s/g,'') + '-' + ci;
          html += '<div class="gara-committee-card" id="' + cardId + '">';
          html += '<div class="gara-committee-header" onclick="toggleGaraCard(\'' + cardId + '\')">';
          html += '<span class="gara-committee-name">' + (comm['Key Committees'] || '') + '</span>';
          html += '<span class="gara-chevron">▼</span></div>';
          html += '<div class="gara-committee-body">';
          html += '<div class="gara-leaders-row">';
          if (comm.Chair) {
            html += '<div class="gara-leader-card"><img class="gara-leader-photo" src="' + (comm['Cahir Photo Url'] || '') + '" onerror="this.style.display=\'none\'" alt="" /><div><div class="gara-leader-role chair">Chair</div><div class="gara-leader-name">' + comm.Chair + '</div></div></div>';
          }
          if (comm['Ranking Member']) {
            html += '<div class="gara-leader-card"><img class="gara-leader-photo" src="' + (comm['Ranking Member Photo Url'] || '') + '" onerror="this.style.display=\'none\'" alt="" /><div><div class="gara-leader-role ranking">Ranking Member</div><div class="gara-leader-name">' + comm['Ranking Member'] + '</div></div></div>';
          }
          html += '</div>';
          if (comm.Jurisdiction) {
            html += '<div class="gara-sub-section-title">Jurisdiction</div>';
            html += '<div class="gara-jurisdiction">' + String(comm.Jurisdiction).replace(/\r?\n/g, '<br>') + '</div>';
          }
          for (var i = 1; i <= 2; i++) {
            var subName = comm['Key Subcommittee ' + i];
            if (!subName) continue;
            html += '<div class="gara-sub-section-title">Subcommittee: ' + subName + '</div>';
            html += '<div class="gara-subcommittee-card"><div class="sub-name">' + subName + '</div>';
            html += '<div class="gara-leaders-row">';
            if (comm['Key Subcommittee ' + i + ' Cahir']) {
              html += '<div class="gara-leader-card"><img class="gara-leader-photo" src="' + (comm['Key Subcommittee ' + i + ' Cahir Photo'] || '') + '" onerror="this.style.display=\'none\'" alt="" /><div><div class="gara-leader-role chair">Chair</div><div class="gara-leader-name">' + comm['Key Subcommittee ' + i + ' Cahir'] + '</div></div></div>';
            }
            if (comm['Key Subcommittee ' + i + ' Ranking Member']) {
              html += '<div class="gara-leader-card"><img class="gara-leader-photo" src="' + (comm['Key Subcommittee ' + i + ' Ranking Member Photo'] || '') + '" onerror="this.style.display=\'none\'" alt="" /><div><div class="gara-leader-role ranking">Ranking Member</div><div class="gara-leader-name">' + comm['Key Subcommittee ' + i + ' Ranking Member'] + '</div></div></div>';
            }
            html += '</div>';
            if (comm['Key Subcommittee ' + i + ' Jurisdiction']) {
              html += '<div class="gara-jurisdiction" style="margin-top:12px;">' + String(comm['Key Subcommittee ' + i + ' Jurisdiction']).replace(/\r?\n/g, '<br>') + '</div>';
            }
            html += '</div>';
          }
          html += '</div></div>';
        });
      });
      container.innerHTML = html;
    }

    var garaAppr101Loaded = false;
    function loadGARAAppr101Data() {
      if (garaAppr101Loaded) return;
      garaAppr101Loaded = true;
      function callGAS(funcName) {
        return new Promise(function(resolve, reject) {
          google.script.run.withSuccessHandler(resolve).withFailureHandler(reject)[funcName]();
        });
      }
      Promise.all([
        callGAS('getGARAApprProcess'), callGAS('getGARAApprTypes'), callGAS('getGARAApprMandatory'),
        callGAS('getGARAApprSubcommittees'), callGAS('getGARAAuthVsAppr'), callGAS('getGARAApprTerminology'),
        callGAS('getGARAApprTimeline'), callGAS('getGARAApprFiscal'), callGAS('getGARAApprLinks')
      ]).then(function(results) {
        renderAppr101({ process: results[0], types: results[1], mandatory: results[2], subcommittees: results[3], authVsAppr: results[4], terminology: results[5], timeline: results[6], fiscal: results[7], links: results[8] });
      }).catch(function(err) { console.error('Appr101 load error:', err); });
    }

    function renderAppr101(d) {
      if (!d) return;
      var c = document.getElementById('appr101_content');
      var html = '';
      
      // Setup a rough matcher to grab dates from timeline (if present) for the process steps
      var timeMap = {};
      if (d.timeline) {
        var monthNames = {'01':'Jan','02':'Feb','03':'Mar','04':'Apr','05':'May','06':'Jun','07':'Jul','08':'Aug','09':'Sep','10':'Oct','11':'Nov','12':'Dec'};
        d.timeline.forEach(function(t) {
          if (t.Status === 'Annual Recurring') {
            var m = String(t['Date (YYYY-MM-DD)'] || '').replace('YYYY-','').substring(0,2);
            var mo = monthNames[m] || '';
            if (mo && t.Event) timeMap[t.Event.toLowerCase().split(' ')[0]] = mo; // rough keyword mapping
          }
        });
      }
      // Hardcoded elegant mapping since event names differ slightly
      var processTiming = {
        "President's Budget Request": "February",
        "Budget & Oversight Hearings": "February - May",
        "Member Funding Requests": "March",
        "Budget Resolution & 302(a) Allocation": "April",
        "302(b) Subcommittee Allocations": "May",
        "Subcommittee Bill Drafting": "May - June",
        "Subcommittee & Full Committee Markups": "June",
        "Floor Debate & Vote": "July",
        "Conference / Reconciliation": "September",
        "Final Vote & Presidential Signature": "Before Oct 1"
      };

      if (d.process && d.process.length) {
        html += '<div class="appr-section"><div class="appr-section-title"><span style="font-size:22px;">⚙️</span> The Appropriations Process & Calendar</div><div style="background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:28px;"><div class="appr-process-track">';
        d.process.forEach(function(s) { 
          var dateBadge = processTiming[s.Step_Name] || '';
          html += '<div class="appr-step"><div class="appr-step-dot">' + (s.Step_Number || '') + '</div>';
          html += '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">';
          html += '<div class="appr-step-name">' + (s.Step_Name || '') + '</div>';
          if (dateBadge) html += '<div style="background:#eff6ff; color:#1d4ed8; font-size:15px; font-weight:800; padding:6px 14px; border-radius:12px; border:1px solid #bfdbfe; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">📅 ' + dateBadge + '</div>';
          html += '</div>';
          html += '<div class="appr-step-desc">' + (s.Description || '') + '</div>';
          html += '<div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:8px;">';
          if (s.Key_Actor) html += '<div class="appr-step-actor" style="margin:0;">👤 ' + s.Key_Actor + '</div>';
          if (s.Key_Concept) html += '<span class="appr-step-concept" style="margin:0;">' + s.Key_Concept + '</span>';
          html += '</div></div>'; 
        });
        html += '</div></div></div>';
      }
      if (d.types && d.types.length) {
        var typeColors = { 'Regular': '#002D62', 'CR': '#e65100', 'Supplemental': '#2e7d32' };
        html += '<div class="appr-section"><div class="appr-section-title"><span style="font-size:22px;">📑</span> Types of Appropriations</div><div class="appr-types-grid">';
        d.types.forEach(function(t) { html += '<div class="appr-type-card" style="border-top-color:' + (typeColors[t.Type] || '#002D62') + '"><h4>' + (t.Full_Name || t.Type || '') + '</h4><p>' + (t.Description || '') + '</p>' + (t.Typical_Timing ? '<div class="appr-type-timing">⏱ ' + t.Typical_Timing + '</div>' : '') + '</div>'; });
        html += '</div></div>';
      }
      if (d.authVsAppr && d.authVsAppr.length) {
        html += '<div class="appr-section"><div class="appr-section-title"><span style="font-size:22px;">⚖️</span> Authorization vs. Appropriation</div><table class="appr-compare-table"><thead><tr><th>Dimension</th><th>Authorization</th><th>Appropriation</th></tr></thead><tbody>';
        d.authVsAppr.forEach(function(r) { html += '<tr><td style="font-weight:600;color:#1e293b;">' + (r.Dimension || '') + '</td><td>' + (r.Authorization || '') + '</td><td>' + (r.Appropriation || '') + '</td></tr>'; });
        html += '</tbody></table></div>';
      }
      if (d.mandatory && d.mandatory.length) {
        var mainCats = d.mandatory.filter(function(r) { return r.Category && ['Historical Trend','Era'].indexOf(r.Category) === -1 && String(r.Category).indexOf('1981') === -1 && String(r.Category).indexOf('FY2023') === -1 && String(r.Category).indexOf('Projected') === -1; });
        if (mainCats.length) {
          html += '<div class="appr-section"><div class="appr-section-title"><span style="font-size:22px;">💰</span> Mandatory vs. Discretionary Spending</div><table class="appr-compare-table"><thead><tr><th>Category</th><th>Definition</th><th>FY23 %</th><th>Examples</th><th>Controlled By</th></tr></thead><tbody>';
          mainCats.forEach(function(r) { html += '<tr><td style="font-weight:700;color:#002D62;">' + (r.Category||'') + '</td><td>' + (r.Definition||'') + '</td><td style="font-weight:800;text-align:center;">' + (r.FY23_Pct_of_Federal_Spending||'') + '</td><td>' + (r.Examples||'') + '</td><td>' + (r.Controlled_By||'') + '</td></tr>'; });
          html += '</tbody></table></div>';
        }
      }
      if (d.subcommittees && d.subcommittees.length) {
        html += '<div class="appr-section"><div class="appr-section-title"><span style="font-size:22px;">🏢</span> The 12 Appropriations Subcommittees</div><div class="appr-sub-grid">';
        d.subcommittees.forEach(function(s) { 
          html += '<div class="appr-sub-card"><div class="appr-sub-num">' + (s.Number || '') + '</div><div style="flex:1; display:flex; flex-direction:column; align-self:stretch;">';
          html += '<div class="appr-sub-short">' + (s.Short_Name || '') + '</div><div class="appr-sub-name">' + (s.Full_Subcommittee_Name || '') + '</div><div class="appr-sub-scope">' + (s.Typical_Jurisdictional_Scope || '') + '</div>';
          if (s.Defense_Share_Note) html += '<div style="font-size:11px;color:#e65100;font-weight:600;margin-top:4px;">⚠ ' + s.Defense_Share_Note + '</div>';
          
          var chairName = s.Chair || s.Cahir;
          var chairPhoto = s['Chair Photo'] || s['Cahir Photo'];
          if (chairName) {
             html += '<div style="margin-top:auto; padding-top:12px; border-top:1px solid #e2e8f0; display:flex; align-items:center; gap:10px;">';
             if (chairPhoto) html += '<img src="' + chairPhoto + '" style="width:36px; height:36px; border-radius:50%; object-fit:cover; border:2px solid #e2e8f0;" onerror="this.style.display=\'none\'" alt=""/>';
             html += '<div><div style="font-size:10px; font-weight:700; color:#002D62; text-transform:uppercase;">Chair</div><div style="font-size:13px; font-weight:600; color:#1e293b;">' + chairName + '</div></div></div>';
          }
          
          html += '</div></div>'; 
        });
        html += '</div></div>';
      }
      if (d.fiscal && d.fiscal.length) {
        html += '<div class="appr-section"><div class="appr-section-title"><span style="font-size:22px;">📊</span> Evolving Fiscal Landscape</div><div class="appr-fiscal-grid">';
        d.fiscal.forEach(function(f) { html += '<div class="appr-fiscal-card"><div class="fiscal-cat">' + (f.Fact_Category || '') + '</div><div class="fiscal-stat">' + (f.Data_Point || '') + '</div><div class="fiscal-stmt">' + (f.Statement || '') + '</div></div>'; });
        html += '</div></div>';
      }
      // TIMELINES COMPLETELY REMOVED PER USER REQUEST
      if (d.terminology && d.terminology.length) {
        html += '<div class="appr-section"><div class="appr-section-title"><span style="font-size:22px;">📖</span> Key Terminology</div><div style="background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:24px;">';
        d.terminology.forEach(function(t) { html += '<div class="appr-glossary-item"><div class="appr-glossary-term">' + (t.Term || '') + '</div><div class="appr-glossary-def">' + (t.Definition || '') + (t.Context ? '<div style="margin-top:4px;font-size:12px;color:#94a3b8;font-style:italic;">Context: ' + t.Context + '</div>' : '') + '</div></div>'; });
        html += '</div></div>';
      }
      if (d.links && d.links.length) {
        var linkIcons = { 'About':'🏛️', 'Member Requests':'📝', 'Schedule':'📅', 'Legislation':'📜', 'News':'📰' };
        html += '<div class="appr-section"><div class="appr-section-title"><span style="font-size:22px;">🔗</span> Committee Resources & Links</div><div class="appr-links-grid">';
        d.links.forEach(function(l) { if (!l.URL) return; html += '<a class="appr-link-card" href="' + l.URL + '" target="_blank" rel="noopener"><span class="appr-link-icon">' + (linkIcons[l.Category] || '🔗') + '</span><div><div class="appr-link-name">' + (l.Resource || '') + '</div><div class="appr-link-cat">' + (l.Category || '') + (l.Notes ? ' · ' + l.Notes : '') + '</div></div></a>'; });
        html += '</div></div>';
      }
      c.innerHTML = html;
    }
  </script>
<script>
    google.charts.load('current', { packages: ['corechart', 'geochart'] });

    function showNoData(divId, text) {
      const el = document.getElementById(divId);
      if (el) el.innerHTML = `<div class="small-note">${text}</div>`;
    }
  </script>
<script>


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
          console.log("[EndLife] Received data:", data ? data.length : 0, data ? data[0] : "null");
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
  </script>
<script>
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


  </script>
<script>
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
      console.log('drawIndustryOccupations called');
      google.script.run.withSuccessHandler(function (rows) {
        console.log('drawIndustryOccupations rows:', rows);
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
  </script>
<script>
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
  </script>
<script>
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
  </script>
<script>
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
  </script>
<script>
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
  </script>
<script>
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
  </script>
<script>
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
              cardHtml += '<div class="eol-site-img-container"><img src="' + imgSrc + '" alt="' + site.name + '" onerror="this.onerror=null;this.src=\'https://via.placeholder.com/250x150?text=Photo+Unavailable\'"></div>';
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
  
    // ===== ROCKPAC TRUSTEES =====
    
    let miningSchoolsMap = null;
    function initMiningSchoolsMap(data) {
       if (miningSchoolsMap) {
          miningSchoolsMap.remove();
          miningSchoolsMap = null;
       }

       var container = document.getElementById('mining_schools_map_container');
       if (!container) return;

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

       var schoolCoords = {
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

       var markers = [];

       data.forEach(function(school) {
          var latlng = schoolCoords[school.school_name];
          if (!latlng) return;

          var isEmerging = school.program && school.program.toLowerCase().includes('emerging');
          var hasNssga = school.nssga_chapter && school.nssga_chapter.toUpperCase() === 'Y';

          var bgColor = isEmerging ? '#8A2C14' : '#002D62';
          var innerHtml = hasNssga ? '<div style="color:white;font-size:10px;line-height:18px;text-align:center;">&#9733;</div>' : '';

          var customIcon = L.divIcon({
              className: 'custom-school-marker',
              html: '<div style="background-color:' + bgColor + ';width:18px;height:18px;border-radius:50%;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.4);">' + innerHtml + '</div>',
              iconSize: [22, 22],
              iconAnchor: [11, 11]
          });

          var marker = L.marker(latlng, { icon: customIcon }).addTo(miningSchoolsMap);
          marker.bindTooltip('<b>' + school.school_name + '</b><br>' + school.program, { direction: 'top', offset: [0, -10] });
          markers.push(marker);
       });

       if (markers.length > 0) {
          var group = new L.featureGroup(markers);
          miningSchoolsMap.fitBounds(group.getBounds(), { padding: [30, 30] });
       }

       setTimeout(function() {
          if (miningSchoolsMap) miningSchoolsMap.invalidateSize();
       }, 250);
    }

    function loadRockpacTrustees() {
      google.script.run
        .withSuccessHandler(function(data) {
          renderRockpacTrustees(data || []);
        })
        .withFailureHandler(function(err) {
          console.error('Trustee load error:', err);
          renderRockpacTrustees([]);
        })
        .getRockpacTrustees();
    }

    function renderRockpacTrustees(data) {
      var loading = document.getElementById('trustees_loading');
      var grid = document.getElementById('trustees_grid');
      if (!grid) return;
      if (loading) loading.style.display = 'none';
      grid.style.display = 'grid';
      grid.innerHTML = '';

      if (data.length === 0) {
        grid.innerHTML = '<p style="color:#888;grid-column:1/-1;">No trustee data found.</p>';
        return;
      }

      data.forEach(function(t) {
        var card = document.createElement('div');
        card.style.cssText = 'background:#fff;border-radius:14px;box-shadow:0 2px 12px rgba(0,0,0,0.08);padding:24px 20px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px;transition:transform .2s;';
        card.onmouseenter = function(){ this.style.transform='translateY(-3px)'; };
        card.onmouseleave = function(){ this.style.transform=''; };

        // Photo
        var imgWrap = document.createElement('div');
        imgWrap.style.cssText = 'width:96px;height:96px;border-radius:50%;overflow:hidden;border:3px solid #002D62;background:#eef2f5;flex-shrink:0;';
        if (t.photo) {
          var _tImg = document.createElement('img');
          _tImg.src = t.photo;
          _tImg.style.width = '100%';
          _tImg.style.height = '100%';
          _tImg.style.objectFit = 'cover';
          _tImg.onerror = function() {
            var ph = document.createElement('div');
            ph.style.cssText = 'width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:32px;color:#aaa;';
            ph.textContent = '\uD83D\uDC64';
            this.parentNode.replaceChild(ph, this);
          };
          imgWrap.appendChild(_tImg);
        } else {
          imgWrap.innerHTML = '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:32px;color:#aaa;">&#128100;</div>';
        }

        // Name
        var name = document.createElement('div');
        name.style.cssText = 'font-weight:700;font-size:16px;color:#1a1a2e;line-height:1.3;';
        name.textContent = t.name || 'Unknown';

        // Company logo + name
        var companyWrap = document.createElement('div');
        companyWrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:8px;';
        if (t.logo) {
          var _lImg = document.createElement('img');
        _lImg.src = t.logo;
        _lImg.style.maxHeight = '36px';
        _lImg.style.maxWidth = '120px';
        _lImg.style.objectFit = 'contain';
        _lImg.onerror = function() { this.style.display = 'none'; };
        companyWrap.insertBefore(_lImg, companyWrap.firstChild);
        }
        var compName = document.createElement('div');
        compName.style.cssText = 'font-size:13px;color:#555;font-weight:500;';
        compName.textContent = t.company || '';
        companyWrap.appendChild(compName);

        card.appendChild(imgWrap);
        card.appendChild(name);
        card.appendChild(companyWrap);
        grid.appendChild(card);
      });
    }

    // ===== LEARNING CENTER =====
    var _learningData = [];

    function loadLearningData() {
      google.script.run
        .withSuccessHandler(function(data) {
          if (!data || data.length === 0) return;
          renderLearningCenter(data);
        })
        .withFailureHandler(function(err) {
          console.error('Learning load error:', err);
          renderLearningCenter([]);
        })
        .getLearningData();
    }

    function filterLearningResources() {
      var q = (document.getElementById('learning_search').value || '').toLowerCase();
      var filtered = q
        ? _learningData.filter(function(r){
            return (r.file_name || '').toLowerCase().includes(q);
          })
        : _learningData;
      renderLearningAccordion(filtered);
    }

    function renderLearningCenter(data) {
      // Stats bar
      var statsEl = document.getElementById('learning_stats');
      if (statsEl) {
        var total = data.length;
        var byType = {};
        var byCat = {};
        data.forEach(function(r) {
          byType[r.file_type || 'Other'] = (byType[r.file_type || 'Other'] || 0) + 1;
          byCat[r.category || 'Other'] = (byCat[r.category || 'Other'] || 0) + 1;
        });
        var colors = ['#002D62','#8A2C14','#0e4f74','#2e7d32','#6a1b9a','#e65100'];
        var cards = [{ label: 'Total Resources', value: total, color: '#002D62' }];
        Object.entries(byType).forEach(function(kv, i) {
          cards.push({ label: kv[0], value: kv[1], color: colors[(i+1)%colors.length] });
        });
        statsEl.innerHTML = cards.map(function(c){
          return '<div style="background:#fff;border:1px solid #e0e0e0;border-left:4px solid '+c.color+';border-radius:10px;padding:14px 20px;min-width:120px;box-shadow:0 1px 4px rgba(0,0,0,0.05);">'
            +'<div style="font-size:26px;font-weight:800;color:'+c.color+';">'+c.value+'</div>'
            +'<div style="font-size:12px;color:#555;margin-top:2px;">'+c.label+'</div>'
            +'</div>';
        }).join('');
      }
      renderLearningAccordion(data);
    }

    function renderLearningAccordion(data) {
      var accordion = document.getElementById('learning_accordion');
      if (!accordion) return;
      accordion.innerHTML = '';

      if (!data.length) {
        accordion.innerHTML = '<p style="color:#888;text-align:center;padding:40px;">No resources match your search.</p>';
        return;
      }

      var byCategory = {};
      data.forEach(function(r) {
        var cat = r.category || 'General';
        if (!byCategory[cat]) byCategory[cat] = [];
        byCategory[cat].push(r);
      });

      var typeIcons = { 'Webinar':'&#127909;', 'Presentation':'&#128196;', 'Recording':'&#127910;', 'Video':'&#127916;', 'PDF':'&#128196;', 'Session':'&#127908;' };

      Object.keys(byCategory).sort().forEach(function(cat, ci) {
        var items = byCategory[cat];
        var section = document.createElement('div');
        section.style.cssText = 'border:1px solid #e0e0e0;border-radius:10px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.04);';

        var header = document.createElement('div');
        header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:14px 20px;background:#fff;cursor:pointer;user-select:none;border-left:4px solid #002D62;';
        header.innerHTML = '<div style="display:flex;align-items:center;gap:10px;">'
          +'<span style="font-weight:700;font-size:15px;color:#1a1a2e;">'+cat+'</span>'
          +'<span style="background:#002D62;color:#fff;border-radius:20px;padding:2px 10px;font-size:12px;font-weight:600;">'+items.length+'</span>'
          +'</div><span class="acc-arrow" style="font-size:18px;color:#555;transition:transform .3s;">&#9660;</span>';

        var body = document.createElement('div');
        body.style.cssText = 'display:none;background:#f9fafc;border-top:1px solid #e8e8e8;';

        items.forEach(function(r, i) {
          var row = document.createElement('div');
          row.style.cssText = 'display:flex;align-items:center;gap:14px;padding:13px 20px;border-bottom:1px solid #f0f0f0;'+(i%2===0?'background:#fff;':'background:#f9fafc;');

          var icon = document.createElement('span');
          icon.style.cssText = 'font-size:20px;flex-shrink:0;width:28px;text-align:center;';
          icon.innerHTML = typeIcons[r.file_type] || typeIcons[r.event_type] || '&#128196;';

          var info = document.createElement('div');
          info.style.cssText = 'flex:1;min-width:0;';
          var title = r.file_name || 'Untitled';
          var meta = [r.event_type, r.file_type, r.year].filter(Boolean).join(' &bull; ');
            
            var previewHtml = '';
            if ((r.file_type === 'Video' || r.file_type === 'Recording') && r.link) {
                previewHtml = '<div style="margin-top:10px;width:100%;max-width:320px;height:180px;background:#1a1a2e;border-radius:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-size:12px;cursor:pointer;position:relative;overflow:hidden;border:1px solid #333;" onclick="window.open(\''+r.link+'\', \'_blank\')">'
                    +'<div style="font-size:40px;margin-bottom:8px;opacity:0.9;">&#9654;</div>'
                    +'<div style="font-weight:600;">Video Preview Unavailable</div>'
                    +'<div style="font-size:10px;margin-top:4px;opacity:0.7;">(Sharepoint / Restricted Access)</div>'
                    +'<div style="position:absolute;bottom:0;left:0;right:0;background:rgba(0,0,0,0.6);padding:6px 10px;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+title+'</div>'
                    +'</div>';
            }

            info.innerHTML = '<div style="font-weight:600;font-size:14px;color:#222;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+title+'</div>'
              +'<div style="font-size:12px;color:#777;margin-top:2px;">'+meta+'</div>'
              + previewHtml;

          var linkBtn = document.createElement('div');
          linkBtn.style.cssText = 'flex-shrink:0;';
          if (r.link) {
            linkBtn.innerHTML = '<a href="'+r.link+'" target="_blank" style="display:inline-flex;align-items:center;gap:6px;background:#002D62;color:#fff;padding:6px 14px;border-radius:6px;font-size:12px;font-weight:600;text-decoration:none;white-space:nowrap;">&#128279; Open</a>';
          } else {
            linkBtn.innerHTML = '<span style="background:#eee;color:#999;padding:6px 14px;border-radius:6px;font-size:12px;font-weight:600;white-space:nowrap;">No Link</span>';
          }

          row.appendChild(icon);
          row.appendChild(info);
          row.appendChild(linkBtn);
          body.appendChild(row);
        });

        header.addEventListener('click', function() {
          var open = body.style.display !== 'none';
          body.style.display = open ? 'none' : 'block';
          var arrow = header.querySelector('.acc-arrow');
          if (arrow) arrow.style.transform = open ? '' : 'rotate(180deg)';
        });

        section.appendChild(header);
        section.appendChild(body);
        accordion.appendChild(section);
      });
    }

    
    
    
    // --- REFINED DASHBOARD LOGIC ---
    function loadStateLocalData() {
        google.script.run.withSuccessHandler(drawDOTBudgetChart).getStateDOTBudget();
        google.script.run.withSuccessHandler(drawDOTSpendingChart).getStateDOTSpending();
        google.script.run.withSuccessHandler(drawConstructionActivityChart).getConstructionActivity();
    }

    function setFootnote(id, data) {
        const el = document.getElementById(id);
        if (!el || !data || data.length === 0) return;
        const sub = data[0]; 
        let text = "";
        if (sub.Source) text += "<strong>Source:</strong> " + sub.Source;
        if (sub.Footnote) text += (text ? " | " : "") + "<strong>Note:</strong> " + sub.Footnote;
        if (sub.Footnotes) text += (text ? " | " : "") + "<strong>Note:</strong> " + sub.Footnotes;
        el.innerHTML = text;
    }

    function drawDOTBudgetChart(data) {
        if (!data || data.length === 0) return;
        setFootnote('dot_budget_footer', data);
        const header = ['Year', 'Budget Authority', {role:'annotation'}, 'Highway & Bridge Capital', {role:'annotation'}];
        const rows = [header];
        data.forEach(r => { 
            if(r.Year) {
                const b = parseFloat(r['Budget Authority (Billions)']);
                const c = parseFloat(r['Highway & Bridge Capital (Billions)']);
                rows.push([String(r.Year), b, b.toFixed(1), c, c.toFixed(1)]); 
            }
        });
        const options = { 
            chartArea: { width: '85%', height: '70%', bottom: 60 }, 
            legend: { position: 'top' }, 
            colors: ['#002D62', '#C8102E'], 
            vAxis: { title: 'Billion USD' },
            annotations: { textStyle: { fontSize: 10, bold: true } }
        };
        new google.visualization.ColumnChart(document.getElementById('chart_dot_budget')).draw(google.visualization.arrayToDataTable(rows), options);
    }

    function drawDOTSpendingChart(data) {
        if (!data || data.length === 0) return;
        setFootnote('dot_spending_footer', data);
        const chartData = [['Category', 'Percent']];
        data.forEach(r => { if(r.Category) chartData.push([r.Category, parseFloat(r.Percent)]); });
        const options = { 
            chartArea: { width: '90%', height: '80%' }, 
            pieHole: 0.4, 
            colors: ['#002D62', '#C8102E', '#EAAA00', '#007C92', '#53565A', '#E35205', '#24135F'], 
            legend: { position: 'right' },
            pieSliceText: 'percentage'
        };
        new google.visualization.PieChart(document.getElementById('chart_dot_spending')).draw(google.visualization.arrayToDataTable(chartData), options);
    }

    function drawConstructionActivityChart(data) {
        if (!data || data.length === 0) return;
        setFootnote('construction_footer', data);
        const years = [...new Set(data.map(r => r.Year))].filter(Boolean).sort();
        const cats = [...new Set(data.map(r => r.Category))].filter(Boolean);
        const header = ['Year'];
        cats.forEach(c => { header.push(c); header.push({ role: 'annotation' }); });
        
        const rows = [header];
        years.forEach(y => {
            const row = [String(y)];
            cats.forEach(c => {
                const item = data.find(r => r.Year === y && r.Category === c);
                const val = item ? parseFloat(item['Amount (Billions)']) : 0;
                row.push(val);
                row.push(val > 0 ? val.toFixed(1) : '');
            });
            rows.push(row);
        });
        const options = { chartArea: { width: '85%', height: '70%', bottom: 60 }, legend: { position: 'top' }, colors: ['#002D62', '#C8102E', '#EAAA00'], vAxis: { title: 'Billion USD' }, annotations: { alwaysOutside: false } };
        new google.visualization.ColumnChart(document.getElementById('chart_construction_activity')).draw(google.visualization.arrayToDataTable(rows), options);
    }

    function loadIIJAData() {
        google.script.run.withSuccessHandler(drawIIJAFunding).getIIJAFundingBreakdown();
        google.script.run.withSuccessHandler(drawIIJASurface).getIIJASurfaceBreakdown();
        google.script.run.withSuccessHandler(drawIIJAMechanism).getIIJAHighwayFunding();
        google.script.run.withSuccessHandler(drawIIJAFederalAid).getIIJAFederalAid();
        initIIJAStateMap(); 
    }

    function drawIIJAFunding(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_funding_footer', data);
        data.sort((a,b) => parseFloat(b['Funding (Billions)']) - parseFloat(a['Funding (Billions)']));
        const chartData = [['Category', 'Funding']];
        data.forEach(r => { if(r.Category) chartData.push([r.Category, parseFloat(r['Funding (Billions)'])]); });
        const options = { 
            pieHole: 0.4, 
            chartArea: { width: '90%', height: '80%' }, 
            colors: ['#002D62', '#C8102E', '#EAAA00', '#007C92', '#53565A', '#E35205', '#24135F'],
            legend: { position: 'right' },
            pieSliceText: 'percentage',
            tooltip: { text: 'value' }
        };
        const view = google.visualization.arrayToDataTable(chartData);
        var formatter = new google.visualization.NumberFormat({prefix: '$', suffix: 'B', fractionDigits: 0});
        formatter.format(view, 1);
        new google.visualization.PieChart(document.getElementById('chart_iija_funding')).draw(view, options);
    }

    function drawIIJASurface(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_surface_footer', data);
        data.sort((a,b) => parseFloat(b['Funding (Billions)']) - parseFloat(a['Funding (Billions)']));
        const header = ['Program', 'Funding', {role:'annotation'}];
        const rows = [header];
        data.forEach(r => { 
            if(r.Program) {
                const val = parseFloat(r['Funding (Billions)']);
                rows.push([r.Program, val, '$'+val.toFixed(0)+'B']);
            }
        });
        const options = { chartArea: { width: '70%', height: '70%' }, colors: ['#C8102E'], legend: 'none', hAxis: { title: 'Billion USD' }, annotations: { alwaysOutside: true } };
        new google.visualization.BarChart(document.getElementById('chart_iija_surface')).draw(google.visualization.arrayToDataTable(rows), options);
    }

    function drawIIJAMechanism(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_mechanism_footer', data);
        const chartData = [['Mechanism', 'Funding']];
        data.forEach(r => { if(r['Funding Mechanism']) chartData.push([r['Funding Mechanism'], parseFloat(r['Funding (Billions)'])]); });
        const options = { 
            pieHole: 0.4, 
            chartArea: { width: '90%', height: '80%' }, 
            colors: ['#53565A', '#002D62', '#C8102E'],
            pieSliceText: 'percentage'
        };
        const view = google.visualization.arrayToDataTable(chartData);
        var formatter = new google.visualization.NumberFormat({prefix: '$', suffix: 'B', fractionDigits: 0});
        formatter.format(view, 1);
        new google.visualization.PieChart(document.getElementById('chart_iija_mechanism')).draw(view, options);
    }

    
    
    
    
    
    function drawIIJAFederalAid(data) {
        if (!data || data.length === 0) return;
        setFootnote('iija_fed_footer', data);
        const years = [...new Set(data.map(r => r.Year))].filter(Boolean).sort();
        
        const chartData = new google.visualization.DataTable();
        chartData.addColumn('string', 'Year');
        chartData.addColumn('number', 'Highway Oblig');
        chartData.addColumn('number', 'Highway Suppl');
        chartData.addColumn({type:'string', role:'annotation'});
        chartData.addColumn('number', 'Transit Oblig');
        chartData.addColumn('number', 'Transit Suppl');
        chartData.addColumn({type:'string', role:'annotation'});

        years.forEach((y, index) => {
            const h = data.find(r => r.Year === y && String(r.Programs).includes('Highway')) || {};
            const t = data.find(r => r.Year === y && String(r.Programs).includes('Transit')) || {};
            const ho = parseFloat(h['IIJA Obligation Limit (Billions)']) || 0;
            const hs = parseFloat(h['Supplemental Investment']) || 0;
            const to = parseFloat(t['IIJA Obligation Limit (Billions)']) || 0;
            const ts = parseFloat(t['Supplemental Investment']) || 0;
            const hTotal = ho + hs;
            const tTotal = to + ts;

            // Bar 1
            chartData.push([String(y), ho, hs, (hTotal > 0 ? '$'+hTotal.toFixed(1)+'B' : ''), null, null, null]);
            // Bar 2
            chartData.push(['', null, null, null, to, ts, (tTotal > 0 ? '$'+tTotal.toFixed(1)+'B' : '')]);
            // Spacer
            if(index < years.length - 1) {
                chartData.push([' ', null, null, null, null, null, null]);
            }
        });

        const options = {
            isStacked: true,
            height: 500,
            chartArea: { width: '90%', height: '70%', bottom: 100, left: 80 },
            colors: ['#002D62', '#4d75a1', '#C8102E', '#d65163'],
            vAxis: { title: 'Billion USD' },
            hAxis: { 
                slantedText: false, 
                maxAlternation: 1, 
                textStyle: { fontSize: 11 } 
            },
            legend: { position: 'bottom' },
            bar: { groupWidth: '100%' },
            annotations: { alwaysOutside: true, textStyle: { fontSize: 9, bold: true } }
        };
        new google.visualization.ColumnChart(document.getElementById('chart_iija_federal_aid')).draw(google.visualization.arrayToDataTable(chartData), options);
    }


    let iijaMap;
    let iijaStateData;
    let iijaGeoLayer;

function initIIJAStateMap() {
        if (iijaMap) return; 
        iijaMap = L.map('iija_state_map').setView([37.8, -96], 4);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(iijaMap);

        google.script.run.withSuccessHandler(function(data) {
            iijaStateData = data;
            setFootnote('iija_state_bar_footer', data);
            
            function cleanVal(v) {
                if (!v) return 0;
                if (typeof v === 'number') return v;
                return parseFloat(String(v).replace(/[$,\s]/g, '')) || 0;
            }

            const values = data.map(r => cleanVal(r['IIJA Total'])).filter(v => v > 0);
            const maxVal = values.length > 0 ? Math.max(...values) : 1000000;
            const minVal = values.length > 0 ? Math.min(...values) : 0;
            
            fetch('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json')
                .then(res => res.json())
                .then(geojson => {
                    iijaGeoLayer = L.geoJson(geojson, {
                        style: function(f) {
                            const stName = String(f.properties.name).trim().toLowerCase();
                            const row = data.find(r => String(r.State).trim().toLowerCase() === stName);
                            const val = row ? cleanVal(row['IIJA Total']) : 0;
                            const ratio = maxVal > minVal ? (val - minVal) / (maxVal - minVal) : 0;
                            return { 
                                fillOpacity: 0.9, weight: 1.5, color: '#fff', 
                                fillColor: (ratio <= 0) ? '#eee' : (ratio > 0.85 ? '#001a3d' : ratio > 0.65 ? '#002D62' : ratio > 0.45 ? '#1a4780' : ratio > 0.25 ? '#33629e' : ratio > 0.1 ? '#668fc2' : '#a1bcde')
                            };
                        },
                        onEachFeature: function(f, l) {
                            l.on({ click: (e) => { updateIIJAStateBar(f.properties.name); L.DomEvent.stopPropagation(e); } });
                        }
                    }).addTo(iijaMap);
                    updateIIJAStateBar('US Total');
                });
        }).getIIJAStateFormula();
    }

    
    function updateIIJAStateBar(stateName) {
        const years = ['FY 2026', 'FY 2025', 'FY 2024', 'FY 2023', 'FY 2022', 'FY 2021']; 
        const chartData = [['Year', 'Million USD', {role: 'style'}, {role: 'annotation'}]];
        
        let iijaSum = 0;
        const iijaYears = ['FY 2026', 'FY 2025', 'FY 2024', 'FY 2023', 'FY 2022'];

        if (stateName === 'US Total') {
            years.forEach(yr => { 
                const sum = iijaStateData.reduce((acc, row) => acc + (parseFloat(String(row[yr]).replace(/[$,\s]/g, '')) || 0), 0);
                if (iijaYears.includes(yr)) iijaSum += sum;
                
                // Color Code: Deep Navy for IIJA years, Grey for Baseline
                const barStyle = iijaYears.includes(yr) ? '#002D62' : '#b2c1d1';
                chartData.push([yr, sum, barStyle, Math.round(sum).toLocaleString()]); 
            });
        } else {
            const row = iijaStateData.find(r => String(r.State).trim().toLowerCase() === String(stateName).trim().toLowerCase());
            years.forEach(yr => {
                const val = row ? (parseFloat(String(row[yr]).replace(/[$,\s]/g, '')) || 0) : 0;
                if (iijaYears.includes(yr)) iijaSum += val;
                
                const barStyle = iijaYears.includes(yr) ? '#C8102E' : '#b2c1d1'; // Red highlight for states
                chartData.push([yr, val, barStyle, Math.round(val).toLocaleString()]);
            });
        }

        // Update Title with formatted total (Convert to Billion if large)
        let totalDisplay = "";
        if (iijaSum > 1000) {
            totalDisplay = ' | Total IIJA = $' + (iijaSum / 1000).toFixed(2) + ' B';
        } else {
            totalDisplay = ' | Total IIJA = $' + Math.round(iijaSum).toLocaleString() + ' M';
        }
        document.getElementById('iija_bar_title').innerHTML = stateName + ': Funding Breakdown <span style="color:#8A2C14; font-weight:bold; font-size:14px; margin-left:10px;">' + totalDisplay + '</span>';

        const options = { 
            chartArea: { width: '65%', height: '80%', left: 80, bottom: 65 }, 
            hAxis: { title: 'Million USD', gridlines: { color: '#eee' } }, 
            legend: 'none',
            annotations: { alwaysOutside: true, textStyle: { fontSize: 11, bold: true } }
        };
        new google.visualization.BarChart(document.getElementById('chart_iija_state_bar')).draw(google.visualization.arrayToDataTable(chartData), options);
    }

    // ============================================
    // PCR Dashboard Rendering
    // ============================================
    let pcrDataLoaded = false;
    const catColors = { 'Manufacturer':'#002D62', 'Trade Association':'#8A2C14', 'User':'#4e79a7', 'User / Agency':'#59a14f', 'Academia':'#e15759', 'LCA Expertise':'#f28e2c', 'Former Program Operator':'#76b7b2', 'Industry':'#002D62', 'LCA Consultants':'#f28e2c', 'General Interest':'#af7aa1', 'Academia / NGO':'#e15759', 'Agency':'#59a14f' };

    function loadPCRData() {
        if (pcrDataLoaded) return;
        pcrDataLoaded = true;

        google.script.run.withSuccessHandler(renderPCRHero).getPCROverview();
        google.script.run.withSuccessHandler(renderPCRTimeline).getPCRTimeline();
        google.script.run.withSuccessHandler(renderPCRLifeCycle).getPCRLifeCycleModules();
        google.script.run.withSuccessHandler(renderPCRScopeCovered).getPCRScopeCovered();
        google.script.run.withSuccessHandler(renderPCRScopeExcluded).getPCRScopeExcluded();
        google.script.run.withSuccessHandler(renderPCRImpact).getPCRImpactCategories();
        google.script.run.withSuccessHandler(renderPCRRequirements).getPCRKeyRequirements();
        google.script.run.withSuccessHandler(renderPCRCarbonation).getPCRCarbonation();
        google.script.run.withSuccessHandler(renderPCRCommittee).getPCRCommittee();
        google.script.run.withSuccessHandler(renderPCRBalance).getPCRCommitteeBalance();
        google.script.run.withSuccessHandler(renderPCRReviewPanel).getPCRReviewPanel();
        google.script.run.withSuccessHandler(function(url) {
            if (url) document.getElementById('pcr_pdf_frame').src = url;
        }).getPCRUrl();
    }

    function renderPCRHero(ov) {
        if (!ov) return;
        document.getElementById('pcr_title').textContent = ov['Title'] || 'PCR for Construction Aggregates';
        document.getElementById('pcr_version').textContent = (ov['Version'] || '') + ' • ' + (ov['Scope Type'] || '');
        const pills = [
            { label:'Program Operator', value: ov['Program Operator'] || '' },
            { label:'Published', value: ov['Publication Date'] || '' },
            { label:'Valid Through', value: ov['Valid Through'] || '' },
            { label:'Declared Unit', value: ov['Declared Unit'] || '' },
            { label:'Core PCR', value: ov['Core PCR (Part A)'] || '' },
            { label:'Market', value: ov['Target Market'] || '' },
            { label:'Contact', value: ov['Contact Email'] || '' }
        ];
        const el = document.getElementById('pcr_pills');
        el.innerHTML = pills.filter(p=>p.value).map(p => '<div class="pcr-pill"><span class="pill-label">'+p.label+'</span><span class="pill-value">'+p.value+'</span></div>').join('');
    }

    function renderPCRTimeline(data) {
        if (!data || !data.length) return;
        const container = document.getElementById('pcr_timeline');
        
        // Sort data by date
        data.sort((a,b) => new Date(a.date) - new Date(b.date));

        let html = '<div class="pcr-version-track">';
        data.forEach((node, idx) => {
            const d = node.date ? new Date(node.date) : null;
            const dateStr = (d && !isNaN(d.getTime())) ? d.toLocaleDateString('en-US', { month:'short', year:'numeric' }) : 'N/A';

            const statusCls = node.status || 'upcoming';
            
            html += `
              <div class="pcr-node-item">
                <div class="pcr-node-point ${statusCls}"></div>
                <div class="pcr-node-date">${dateStr}</div>
                <div class="pcr-node-event">${node.event}</div>
                ${node.category ? `<span class="pcr-node-tag">${node.category}</span>` : ''}
              </div>`;
        });
        html += '</div>';
        container.innerHTML = html;
    }

    function renderPCRLifeCycle(data) {
        if (!data || !data.length) return;
        const container = document.getElementById('pcr_lifecycle');

        const stageIcons = { 'A1':'⛏️', 'A2':'🚛', 'A3':'🏭', 'A4':'🚚', 'A5':'🏗️',
            'B1':'🏠', 'B2':'🔧', 'B3':'🛠️', 'B4':'🔄', 'B5':'✨', 'B6':'⚡', 'B7':'💧',
            'C1':'🏚️', 'C2':'🚛', 'C3':'♻️', 'C4':'🗑️', 'D':'🌱' };

        const stages = {
            'Product': { cls: 'product', label: 'Production Stage', mods: [] },
            'Construction': { cls: 'construction', label: 'Construction Stage', mods: [] },
            'Use': { cls: 'use', label: 'Use Stage', mods: [] },
            'End-of-Life': { cls: 'eol', label: 'End-of-Life Stage', mods: [] },
            'Beyond system': { cls: 'beyond', label: 'Benefits & Loads', mods: [] }
        };

        data.forEach(m => {
            if (stages[m.stage]) stages[m.stage].mods.push(m);
        });

        let html = `
            <div class="pcr-lc-main-container">
                <div class="pcr-lc-legend">
                    <div class="pcr-lc-legend-item"><div class="pcr-lc-legend-box included"></div> Included in PCR Scope</div>
                    <div class="pcr-lc-legend-item"><div class="pcr-lc-legend-box excluded"></div> Excluded / Not Declared</div>
                </div>
                <div class="pcr-pipeline">`;

        Object.keys(stages).forEach((key, idx) => {
            const s = stages[key];
            if (idx > 0) html += '<div class="pcr-lc-side-connector"></div>';
            
            html += `
                <div class="pcr-lc-stage-card">
                    <div class="pcr-lc-stage-header ${s.cls}">${s.label}</div>
                    <div class="pcr-lc-modules-list">`;
            
            s.mods.forEach(m => {
                const isInc = m.status === 'Declared';
                const icon = stageIcons[m.module] || '📦';
                html += `
                    <div class="pcr-lc-module-pill ${isInc ? 'included' : 'excluded'}">
                        <div class="pill-icon">${icon}</div>
                        <div class="pill-details">
                            <div class="pill-code">${m.module}</div>
                            <div class="pill-label">${m.description}</div>
                        </div>
                    </div>`;
            });

            html += `</div></div>`;
        });

        html += '</div></div>';
        container.innerHTML = html;
    }

    function renderPCRScopeCovered(data) {
        if (!data || !data.length) return;
        let html = '<table class="pcr-table"><tr><th>Aggregate Type</th><th>Description</th><th>Standards</th></tr>';
        data.forEach(r => { html += '<tr><td style="font-weight:600;">'+r.type+'</td><td>'+r.description+'</td><td style="font-size:11px;color:#666;">'+r.standards+'</td></tr>'; });
        html += '</table>';
        document.getElementById('pcr_scope_covered').innerHTML = html;
    }

    function renderPCRScopeExcluded(data) {
        if (!data || !data.length) return;
        let html = '<table class="pcr-table"><tr><th>Excluded Type</th><th>Reason</th></tr>';
        data.forEach(r => { html += '<tr><td class="excluded" style="font-weight:600;">'+r.type+'</td><td>'+r.reason+'</td></tr>'; });
        html += '</table>';
        document.getElementById('pcr_scope_excluded').innerHTML = html;
    }

    function renderPCRImpact(data) {
        if (!data || !data.length) return;
        let html = '<table class="pcr-table"><tr><th>Indicator</th><th>Unit</th><th>Method</th></tr>';
        data.forEach(r => { html += '<tr><td style="font-weight:600;">'+r.indicator+'</td><td>'+r.unit+'</td><td>'+r.method+'</td></tr>'; });
        html += '</table>';
        document.getElementById('pcr_impact').innerHTML = html;
    }

    function renderPCRRequirements(data) {
        if (!data || !data.length) return;
        const el = document.getElementById('pcr_requirements');
        el.innerHTML = data.map(r => '<div class="pcr-req-item"><div class="pcr-req-label">'+r.requirement+'</div><div class="pcr-req-detail">'+r.detail+'</div></div>').join('');
    }

    function renderPCRCarbonation(data) {
        if (!data || !data.length) return;
        const el = document.getElementById('pcr_carbonation');
        el.innerHTML = data.map(r => {
            return '<div class="pcr-carb-card">' +
                '<h5>'+r.method+': '+r.name+'</h5>' +
                '<span class="carb-complexity '+r.complexity+'">'+r.complexity+'</span>' +
                '<p>'+r.description+'</p>' +
                '<div class="carb-data">📊 Data: '+r.dataReq+'</div></div>';
        }).join('');
    }

    function renderPCRCommittee(data) {
        if (!data || !data.length) return;
        const el = document.getElementById('pcr_committee');
        el.innerHTML = data.map(r => {
            const initials = r.name.split(' ').map(w=>w[0]).join('').substring(0,2);
            const color = catColors[r.category] || '#666';
            const roleTag = r.role === 'Chair' ? '<div class="pcr-comm-role">⭐ '+r.role+'</div>' : (r.role === 'Vice Chair' ? '<div class="pcr-comm-role">🌟 '+r.role+'</div>' : '');
            return '<div class="pcr-comm-card">' +
                '<div class="pcr-comm-avatar" style="background:'+color+';">'+initials+'</div>' +
                '<div><div class="pcr-comm-name">'+r.name+'</div><div class="pcr-comm-org">'+r.organization+'</div>' +
                '<div style="font-size:11px;color:'+color+';margin-top:2px;">'+r.category+'</div>' +
                roleTag + '</div></div>';
        }).join('');
    }

    function renderPCRBalance(data) {
        if (!data || !data.length) return;
        const dt = new google.visualization.DataTable();
        dt.addColumn('string', 'Category');
        dt.addColumn('number', 'Target %');
        data.forEach(r => dt.addRow([r.category, Number(r.target)]));
        const options = {
            pieHole: 0.45,
            chartArea: { width:'95%', height:'85%' },
            legend: { position:'right', textStyle:{ fontSize:11 } },
            colors: ['#002D62','#4e79a7','#f28e2c','#af7aa1','#e15759','#59a14f'],
            pieSliceTextStyle: { fontSize:11 }
        };
        new google.visualization.PieChart(document.getElementById('pcr_balance_chart')).draw(dt, options);
    }

    function renderPCRReviewPanel(data) {
        if (!data || !data.length) return;
        const el = document.getElementById('pcr_review_panel');
        el.innerHTML = data.map(r => {
            return '<div style="background:#fff;border:1px solid #e8e8e8;border-radius:10px;padding:16px;margin-bottom:12px;">' +
                '<div style="font-weight:700;font-size:14px;color:#1a1a2e;">'+r.name+'</div>' +
                '<div style="font-size:12px;color:#777;margin-top:2px;">'+r.organization+'</div>' +
                '<div style="font-size:11px;color:#002D62;font-weight:600;margin-top:4px;">'+r.role+'</div>' +
                '<div style="font-size:11px;color:#888;margin-top:2px;">📍 '+r.location+'</div>' +
                '</div>';
        }).join('');
    }

    function loadEconomicImpactData() {
        drawEcoImpactCharts();
        drawMarketSectorsPie();
    }
    function loadIndustryOccupationsData() {
        drawIndustryOccupations();
    }
    
    function loadRBAFData() {
        // Placeholder for future RBAF specific loading
        console.log('Loading RBAF data...');
    }

    function loadAFTREData() {
        // Placeholder for future AFTRE specific loading
        console.log('Loading AFTRE data...');
    }

    
    function loadImportsData() {
        google.script.run.withSuccessHandler(drawImportsChart).getImportsData();
    }
    
    function drawImportsChart(data) {
        if(!data || !data.length) return;
        const dt = new google.visualization.DataTable();
        dt.addColumn('string', 'Year');
        dt.addColumn('number', 'Value ($M)');
        data.forEach(r => {
            const val = r.Value !== undefined ? r.Value : r['Total Value'];
            dt.addRow([String(r.Year), Number(val || 0)]);
        });

        const opt = { 
            chartArea: { width: '80%', height: '70%' }, 
            colors: ['#002D62'], 
            legend: { position: 'none' },
            vAxis: { title: 'Million Dollars ($M)' },
            hAxis: { title: 'Year' }
        };
        new google.visualization.ColumnChart(document.getElementById('imports_chart')).draw(dt, opt);



    }

    function loadStateAssociationsData() {
        google.script.run.withSuccessHandler(drawStateAssociationsMap).getStateAssociationsData();
    }

    let stateAssocMap;
    let stateAssocData = [];

    const stateAssocCenters = {
      "Alabama": [32.806, -86.791], "Arizona": [33.729, -111.431], "California": [36.116, -119.681],
      "Colorado": [39.059, -105.311], "Connecticut": [41.597, -72.755], "Georgia": [33.040, -83.643],
      "Illinois": [40.349, -88.986], "Indiana": [39.849, -86.258], "Iowa": [42.011, -93.210],
      "Kansas": [38.526, -96.726], "Kentucky": [37.668, -84.670], "Louisiana": [31.169, -91.867],
      "Maine": [44.693, -69.381], "Maryland": [39.063, -76.802], "Massachusetts": [42.230, -71.530],
      "Michigan": [43.326, -84.536], "Minnesota": [45.694, -93.900], "Mississippi": [32.741, -89.678],
      "Missouri": [38.456, -92.288], "Nebraska": [41.125, -98.268], "New Jersey": [40.298, -74.521],
      "New Mexico": [34.840, -106.248], "New York": [42.165, -74.948], "North Carolina": [35.630, -79.806],
      "Ohio": [40.388, -82.764], "Oklahoma": [35.565, -96.928], "Oregon": [44.572, -122.070],
      "South Carolina": [33.856, -80.945], "Tennessee": [35.747, -86.692], "Texas": [31.054, -97.563],
      "Virginia": [37.769, -78.169], "Washington": [47.400, -121.490], "West Virginia": [38.491, -80.954],
      "Wisconsin": [44.268, -89.616], "Concrete": [31.169, -91.867]
    };


    function drawStateAssociationsMap(data) {
        console.log('drawStateAssociationsMap starting with', data.length, 'records');
        stateAssocData = data;
        
        const container = document.getElementById('state_assoc_map_container');
        if (!container) {
            console.error('CRITICAL: Map container #state_assoc_map_container not found in DOM');
            return;
        }
        
        console.log('Container dimensions:', container.offsetWidth, 'x', container.offsetHeight);

        if (stateAssocMap) {
            console.log('Removing existing map instance');
            stateAssocMap.remove();
            stateAssocMap = null;
        }
        
        try {
            console.log('Initializing Leaflet map (locked)...');
            stateAssocMap = L.map('state_assoc_map_container', {
                zoomControl: false,
                dragging: false,
                scrollWheelZoom: false,
                doubleClickZoom: false,
                boxZoom: false,
                keyboard: false,
                touchZoom: false,
                zoomSnap: 0
            }).setView([37.5, -96.5], 4.5);

            
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; OpenStreetMap contributors'
            }).addTo(stateAssocMap);

            console.log('Adding', data.length, 'markers...');
            let markersAdded = 0;
            const stateCounts = {};
            
            data.forEach(r => {
                const state = r.State;
                if (!stateAssocCenters[state]) return;
                
                stateCounts[state] = (stateCounts[state] || 0) + 1;
                let [lat, lng] = stateAssocCenters[state];
                
                if (stateCounts[state] > 1) {
                    lat += (Math.random() - 0.5) * 0.8;
                    lng += (Math.random() - 0.5) * 0.8;
                }

                // Add a simple circle marker as a base layer so something definitely shows
                L.circleMarker([lat, lng], {
                    radius: 8,
                    fillColor: "#002D62",
                    color: "#fff",
                    weight: 2,
                    opacity: 1,
                    fillOpacity: 0.8
                }).addTo(stateAssocMap);

                let iconUrl = r.Logo_Url || '';
                if (!iconUrl.startsWith('http')) {
                    iconUrl = 'https://www.nssga.org/sites/default/files/logo.png';
                }
                
                const customIcon = L.divIcon({
                    className: 'custom-assoc-icon',
                    html: `<img src="${iconUrl}" onerror="this.src='https://www.nssga.org/sites/default/files/logo.png'" style="width:100%; height:100%; object-fit:contain;">`,
                    iconSize: [40, 40],
                    iconAnchor: [20, 20]
                });

                const marker = L.marker([lat, lng], { icon: customIcon }).addTo(stateAssocMap);
                marker.bindTooltip(`<b>${r.Name}</b>`, { direction: 'top', offset: [0, -20] });
                marker.on('click', (e) => {
                    showStateAssocDetails(r.State);
                    L.DomEvent.stopPropagation(e);
                });
                markersAdded++;
            });

            console.log('Successfully added', markersAdded, 'markers');

            setTimeout(() => {
                if (stateAssocMap) {
                    stateAssocMap.invalidateSize();
                    console.log('Map size invalidated after timeout');
                }
            }, 500);

        } catch (err) {
            console.error('Error during map initialization:', err);
        }
    }





    function showStateAssocDetails(state) {
        const matches = stateAssocData.filter(r => r.State === state);
        const listContainer = document.getElementById('state_assoc_list');
        const placeholder = document.getElementById('state_assoc_placeholder');
        
        placeholder.style.display = 'none';
        let html = `<h2 style="color:#002D62; border-bottom:2px solid #002D62; padding-bottom:8px; margin-bottom:20px;">${state} Partners</h2>`;
        
        matches.forEach(r => {
            const logoUrl = r.Logo_Url && r.Logo_Url.startsWith('http') ? r.Logo_Url : 'https://www.nssga.org/sites/default/files/logo.png';
            const photoUrl = r.Photo_Url && r.Photo_Url.startsWith('http') ? r.Photo_Url : '';

            html += `
                <div class="assoc-card">
                    <div style="display:flex; align-items:flex-start; gap:15px; margin-bottom:15px;">
                        <img src="${logoUrl}" style="height:50px; width:auto; max-width:100px; object-fit:contain;" onerror="this.style.display='none'">
                        ${photoUrl ? `<img src="${photoUrl}" style="height:70px; width:70px; border-radius:50%; object-fit:cover; border:3px solid #f0f0f0; box-shadow: 0 2px 4px rgba(0,0,0,0.1);" onerror="this.style.display='none'">` : ''}
                    </div>
                    <h4 style="margin:0 0 12px 0; font-size:18px; color:#002D62;">${r.Name}</h4>
                    <div style="font-size:14px; line-height:1.6; color:#333;">
                        <p style="margin:4px 0;"><strong>Executive Director:</strong> ${r['Executive Director'] || 'N/A'}</p>
                        <p style="margin:4px 0;"><strong>Email:</strong> <a href="mailto:${r.Email}" style="color:#002D62; text-decoration:none; font-weight:600;">${r.Email || 'N/A'}</a></p>
                        <p style="margin:15px 0 0 0;">
                            <a href="${r.Website}" target="_blank" style="background:#002D62; color:white; padding:8px 16px; border-radius:6px; text-decoration:none; display:inline-block; font-weight:600; font-size:13px; transition: background 0.2s;">Visit Website</a>
                        </p>
                    </div>
                </div>
            `;
        });
        
        listContainer.innerHTML = html;
        
        // Reset scroll of the info panel only, not the whole window
        const panel = document.getElementById('state_assoc_info_panel');
        if (panel) panel.scrollTop = 0;
    }


    </script>