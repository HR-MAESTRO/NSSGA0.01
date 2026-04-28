const fs = require('fs');

// ─── 1. Build the ROCKPAC Trustees HTML ───────────────────────────────────────
const trusteesTabHtml = `<div id="RockpacTrusteesTab" class="tabcontent">
  <h2 style="margin-bottom:6px;">ROCKPAC Trustees</h2>
  <p style="color:#555;margin-top:0;margin-bottom:24px;">Meet the dedicated industry leaders who serve as ROCKPAC Trustees.</p>

  <div id="trustees_loading" style="text-align:center;padding:40px;color:#666;font-size:15px;">Loading trustees\u2026</div>
  <div id="trustees_grid" style="display:none; display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:24px; margin-top:8px;"></div>
</div>`;

// ─── 2. Build the Learning Center HTML (to go into build_ui.js v-learning section) ──
const learningViewHtml = `      <div id="v-learning" class="view-section">
        <section style="padding:0;border:none;background:none;">

          <!-- Header -->
          <div style="margin-bottom:28px;">
            <h2 style="margin:0 0 4px;">Webinars &amp; Learning Sessions</h2>
            <p style="color:#555;margin:0;">Curated library of industry recordings, presentations, and sessions.</p>
          </div>

          <!-- Stats Bar -->
          <div id="learning_stats" style="display:flex;flex-wrap:wrap;gap:16px;margin-bottom:28px;"></div>

          <!-- Search -->
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:28px;background:#fff;border:1px solid #ddd;border-radius:10px;padding:12px 16px;box-shadow:0 1px 4px rgba(0,0,0,0.06);">
            <span style="font-size:18px;">&#128269;</span>
            <input id="learning_search" type="text" placeholder="Search by keyword, title, category, year\u2026"
              style="border:none;outline:none;width:100%;font-size:14px;background:transparent;color:#222;"
              oninput="filterLearningResources()">
          </div>

          <!-- Category Accordion -->
          <div id="learning_accordion" style="display:flex;flex-direction:column;gap:14px;"></div>

        </section>
      </div>`;

// ─── 3. JS functions (append to Index_original.html before </script>) ─────────
const jsFunctions = `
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
          imgWrap.innerHTML = '<img src="' + t.photo + '" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentNode.innerHTML=\\'<div style=\\"width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:32px;color:#aaa;\\">&#128100;</div>\\'">';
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
          companyWrap.innerHTML += '<img src="' + t.logo + '" style="max-height:36px;max-width:120px;object-fit:contain;" onerror="this.style.display=\'none\'">';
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
          _learningData = data || [];
          renderLearningCenter(_learningData);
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
            return (r.file_name+r.event_type+r.category+r.year+r.file_type).toLowerCase().includes(q);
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
          info.innerHTML = '<div style="font-weight:600;font-size:14px;color:#222;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+title+'</div>'
            +'<div style="font-size:12px;color:#777;margin-top:2px;">'+meta+'</div>';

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
    }`;

// ─── 4. Patch Index_original.html ─────────────────────────────────────────────
let html = fs.readFileSync('Index_original.html', 'utf8');

// Replace the trustees placeholder
const trusteeTarget = `<div id="RockpacTrusteesTab" class="tabcontent">\r\n     <h2>Trustees</h2>\r\n     <div class="placeholder-box">\r\n        <p>Trustees information to be added soon.</p>\r\n     </div>\r\n  </div>`;
const trusteeTarget2 = trusteeTarget.replace(/\r\n/g, '\n');

if (html.includes(trusteeTarget)) {
  html = html.replace(trusteeTarget, trusteesTabHtml);
  console.log('Replaced trustees with \r\n');
} else if (html.replace(/\r\n/g, '\n').includes(trusteeTarget2)) {
  html = html.replace(/\r\n/g, '\n').replace(trusteeTarget2, trusteesTabHtml);
  console.log('Replaced trustees with \n');
} else {
  // fuzzy approach — find the div by id and replace
  const re = /(<div id="RockpacTrusteesTab"[^>]*>)[\s\S]*?(<div id="RockpacLegTab")/;
  if (re.test(html)) {
    html = html.replace(re, trusteesTabHtml + '\n\n  <div id="RockpacLegTab"');
    console.log('Replaced trustees with regex');
  } else {
    console.error('ERROR: Could not find trustees placeholder');
  }
}

// Inject JS functions before the last </script>
const scriptClose = html.lastIndexOf('</script>');
if (scriptClose !== -1) {
  html = html.substring(0, scriptClose) + jsFunctions + '\n  </script>';
  console.log('Injected JS functions');
} else {
  console.error('ERROR: Could not find closing </script> tag');
}

fs.writeFileSync('Index_original.html', html);
console.log('Index_original.html updated');

// ─── 5. Patch build_ui.js ─────────────────────────────────────────────────────
let bui = fs.readFileSync('build_ui.js', 'utf8');

// Replace v-learning section (placeholder -> full content)
const learningPlaceholder = `      <div id="v-learning" class="view-section">
         <section>
             <h2>Learning &amp; Education Center</h2>
             <div class="placeholder-box">
                <h3>Webinars &amp; Past Sessions</h3>
                <p>Content will be curated and organized by topics and links here shortly.</p>
             </div>
         </section>
      </div>`;

if (bui.includes(learningPlaceholder)) {
  bui = bui.replace(learningPlaceholder, learningViewHtml);
  console.log('Replaced v-learning placeholder');
} else {
  // Regex fallback
  const learRe = /<div id="v-learning" class="view-section">[\s\S]*?<\/div>\s*<div id="v-resource"/;
  if (learRe.test(bui)) {
    bui = bui.replace(learRe, learningViewHtml + '\n      <div id="v-resource"');
    console.log('Replaced v-learning with regex');
  } else {
    console.error('ERROR: Could not replace v-learning');
  }
}

// Add view triggers for trustees and learning in showView
const triggerInsert = `        if (viewId === 'v-work-schools') {
          if (typeof loadMiningSchools === 'function') loadMiningSchools();
        }`;
const newTriggers = `        if (viewId === 'v-work-schools') {
          if (typeof loadMiningSchools === 'function') loadMiningSchools();
        }

        if (viewId === 'v-rockpac-trustees') {
          if (typeof loadRockpacTrustees === 'function') loadRockpacTrustees();
        }

        if (viewId === 'v-learning') {
          if (typeof loadLearningData === 'function') loadLearningData();
        }`;

if (bui.includes(triggerInsert)) {
  bui = bui.replace(triggerInsert, newTriggers);
  console.log('Added view triggers for trustees and learning');
} else {
  console.error('WARNING: Could not add view triggers - trigger block not found');
}

fs.writeFileSync('build_ui.js', bui);
console.log('build_ui.js updated');
