const fs = require('fs');
let html = fs.readFileSync('Index_original.html', 'utf8');

// The exact closing block at the end of the script
const target = `        } else {\r\n             existingContainer.appendChild(div);\r\n         }\r\n      });\r\n    }\r\n  </script>`;

const replacement = `        } else {
             existingContainer.appendChild(div);
         }
      });
    }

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
  </script>`;

if (html.includes(target)) {
  html = html.replace(target, replacement);
  fs.writeFileSync('Index_original.html', html);
  console.log('Successfully injected initMiningSchoolsMap!');
} else {
  // Try normalizing line endings
  const normalized = html.replace(/\r\n/g, '\n');
  const normTarget = `        } else {\n             existingContainer.appendChild(div);\n         }\n      });\n    }\n  </script>`;
  if (normalized.includes(normTarget)) {
    const replaced = normalized.replace(normTarget, replacement.replace(/\r\n/g, '\n'));
    fs.writeFileSync('Index_original.html', replaced);
    console.log('Injected with normalized line endings!');
  } else {
    console.error('Target not found. Dumping last 300 chars before </script>:');
    const idx = html.lastIndexOf('</script>');
    console.log(JSON.stringify(html.substring(idx - 300, idx + 15)));
  }
}
