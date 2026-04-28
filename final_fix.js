const fs = require('fs');
let html = fs.readFileSync('Index_original.html', 'utf8');

// 1. Restore the missing functions and fix the broken loop end in renderMiningSchoolsList
const brokenAreaStart = /emergingContainer\.appendChild\(div\);[\s\S]*?\}\);[\s\S]*?\}\s*name\.textContent = t\.name \|\| 'Unknown';/g;

const replacementArea = `             emergingContainer.appendChild(div);
         } else {
             existingContainer.appendChild(div);
         }
      });
    }

    // ===== ROCKPAC TRUSTEES =====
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
            ph.textContent = '\\uD83D\\uDC64';
            this.parentNode.replaceChild(ph, this);
          };
          imgWrap.appendChild(_tImg);
        } else {
          imgWrap.innerHTML = '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:32px;color:#aaa;">&#128100;</div>';
        }

        // Name
        var name = document.createElement('div');
        name.style.cssText = 'font-weight:700;font-size:16px;color:#1a1a2e;line-height:1.3;';
        name.textContent = t.name || 'Unknown';`;

html = html.replace(brokenAreaStart, replacementArea);

// 2. Restore Leaflet Map in HTML
const staticMapArea = /<!-- Map Image Area -->[\s\S]*?<\/div>/g;
const leafletMapArea = `<!-- Leaflet Map Area -->
    <div id="mining_schools_map_container" style="height: 500px; width: 100%; border-radius: 8px; border: 1px solid #ccc; margin-bottom: 20px; z-index: 1;"></div>

    <!-- Map Legend -->
    <div style="display: flex; gap: 24px; align-items: center; justify-content: center; margin-bottom: 30px; font-size: 14px; background: #fff; padding: 12px; border-radius: 8px; border: 1px solid #e0e0e0; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
        <div style="display: flex; align-items: center; gap: 8px;">
            <div style="width: 14px; height: 14px; border-radius: 50%; background: #002D62;"></div> Existing Programs
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
            <div style="width: 14px; height: 14px; border-radius: 50%; background: #8A2C14;"></div> Emerging Programs
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
            <div style="background: linear-gradient(135deg, #002D62, #0e4f74); border-radius: 50%; width: 14px; height: 14px; display: flex; align-items: center; justify-content: center; font-size: 10px; color: white;">★</div> NSSGA Chapter
        </div>
    </div>`;
html = html.replace(staticMapArea, leafletMapArea);

// 3. Restore initMiningSchoolsMap JS
const miningSchoolsJS = `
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
    }`;

// Inject before loadRockpacTrustees
html = html.replace('function loadRockpacTrustees()', miningSchoolsJS + '\n\n    function loadRockpacTrustees()');

// 4. Update Success Handler to call the map init
html = html.replace('renderMiningSchoolsList(data);', 'renderMiningSchoolsList(data);\n          initMiningSchoolsMap(data);');

fs.writeFileSync('Index_original.html', html);
console.log('Final Fix for Index_original.html completed');
