const fs = require('fs');
let html = fs.readFileSync('Index_original.html', 'utf8');

const mapRegex = /<!-- Map Image Area -->\s*<div style="width: 100%; display: flex; align-items: center; justify-content: center; margin-bottom: 30px; position: relative; overflow: hidden; border-radius: 8px;">\s*<img id="mining_schools_static_map" src="\/mining_schools_map\.jpg" style="display:block; width: 100%; max-width: 1000px; height: auto; border-radius: 8px; box-shadow: 0 4px 12px rgba\(0,0,0,0\.1\);" alt="Mining Schools Map"\/>\s*<\/div>/g;

const newMapStr = `    <!-- Leaflet Map Area -->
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

html = html.replace(mapRegex, newMapStr);

const jsLoaderRegex = /\.withSuccessHandler\(function\(data\)\s*\{\s*if\s*\(!data\s*\|\|\s*data\.length\s*===\s*0\)\s*return;\s*renderMiningSchoolsList\(data\);\s*\}\)/g;
const newJsLoaderStr = `.withSuccessHandler(function(data) {
          if (!data || data.length === 0) return;
          renderMiningSchoolsList(data);
          initMiningSchoolsMap(data);
        })`;
html = html.replace(jsLoaderRegex, newJsLoaderStr);

const scriptEndRegex = /          } else {\s*existingContainer\.appendChild\(div\);\s*}\s*}\);\s*}\s*<\/script>/g;
const newScriptEndStr = `          } else {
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
              html: \`<div style="background-color: \${bgColor}; width: 18px; height: 18px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.4);">\${innerHtml}</div>\`,
              iconSize: [22, 22],
              iconAnchor: [11, 11]
          });

          const marker = L.marker(latlng, { icon: customIcon }).addTo(miningSchoolsMap);
          marker.bindTooltip(\`<b>\${school.school_name}</b><br>\${school.program}\`, { direction: 'top', offset: [0, -10] });
          markers.push(marker);
       });

       if (markers.length > 0) {
          const group = new L.featureGroup(markers);
          miningSchoolsMap.fitBounds(group.getBounds(), { padding: [30, 30] });
       }
    }
  </script>`;
html = html.replace(scriptEndRegex, newScriptEndStr);

fs.writeFileSync('Index_original.html', html);
console.log('Done!');
