const fs = require('fs');

let content = fs.readFileSync('Index_original.html', 'utf8');

const marker = '<!-- ============== SHARED HELPERS ============== -->';
const idx = content.indexOf(marker);
if (idx === -1) {
  console.error('Marker not found!');
  process.exit(1);
}

const garaBlock = `
  <!-- ============== GARA: 119th CONGRESS TAB ============== -->
  <div id="GARACongressTab" class="tabcontent">
    <style>
      .gara-hero { background: linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #334155 100%); color:#fff; padding:40px; border-radius:16px; margin-bottom:32px; position:relative; overflow:hidden; }
      .gara-hero::after { content:''; position:absolute; top:-60%; right:-15%; width:450px; height:450px; background:rgba(255,255,255,0.03); border-radius:50%; }
      .gara-hero h2 { font-size:32px; margin:0 0 8px; color:#fff; font-weight:800; }
      .gara-hero .gara-sub { font-size:16px; opacity:0.8; font-weight:500; }
      .gara-chamber-label { font-size:14px; font-weight:800; text-transform:uppercase; letter-spacing:2px; color:#64748b; margin:32px 0 16px; padding-bottom:8px; border-bottom:2px solid #e2e8f0; display:flex; align-items:center; gap:10px; }
      .gara-committee-card { background:#fff; border:1px solid #e2e8f0; border-radius:16px; margin-bottom:16px; overflow:hidden; box-shadow:0 4px 6px rgba(0,0,0,0.04); }
      .gara-committee-card:hover { box-shadow:0 8px 20px rgba(0,0,0,0.08); }
      .gara-committee-header { padding:20px 24px; cursor:pointer; display:flex; align-items:center; justify-content:space-between; background:#f8fafc; border-bottom:1px solid #e2e8f0; user-select:none; }
      .gara-committee-header:hover { background:#f1f5f9; }
      .gara-committee-name { font-size:18px; font-weight:700; color:#0f172a; }
      .gara-chevron { font-size:18px; color:#94a3b8; transition:transform 0.3s; }
      .gara-committee-card.open .gara-chevron { transform:rotate(180deg); }
      .gara-committee-body { display:none; padding:24px; }
      .gara-committee-card.open .gara-committee-body { display:block; }
      .gara-leaders-row { display:flex; gap:24px; flex-wrap:wrap; margin-bottom:20px; }
      .gara-leader-card { flex:1; min-width:240px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:16px; display:flex; align-items:center; gap:16px; }
      .gara-leader-photo { width:56px; height:56px; border-radius:50%; object-fit:cover; border:3px solid #e2e8f0; background:#e2e8f0; }
      .gara-leader-role { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:1px; margin-bottom:4px; }
      .gara-leader-role.chair { color:#002D62; }
      .gara-leader-role.ranking { color:#8A2C14; }
      .gara-leader-name { font-size:14px; font-weight:600; color:#1e293b; }
      .gara-jurisdiction { background:#f0f4f8; border-radius:10px; padding:16px; margin-bottom:20px; font-size:13px; line-height:1.7; color:#475569; max-height:200px; overflow-y:auto; border:1px solid #e2e8f0; }
      .gara-sub-section-title { font-size:15px; font-weight:700; color:#334155; margin:20px 0 12px; padding-left:8px; border-left:4px solid #002D62; }
      .gara-subcommittee-card { background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:12px; margin-left:20px; border-left:4px solid #94a3b8; }
      .gara-subcommittee-card .sub-name { font-size:16px; font-weight:700; color:#1e293b; margin-bottom:12px; }
    </style>
    <div class="gara-hero">
      <h2>🏛️ 119th Congress (2025-2026)</h2>
      <div class="gara-sub">Key Committees & Subcommittees Relevant to the Aggregates Industry</div>
    </div>
    <div id="gara_congress_content"><div style="text-align:center; color:#94a3b8; padding:40px;">Loading committee data…</div></div>
  </div>

  <!-- ============== GARA: APPROPRIATIONS 101 TAB ============== -->
  <div id="GARAAppr101Tab" class="tabcontent">
    <style>
      .appr-hero { background: linear-gradient(135deg, #1e3a5f 0%, #2d5f8a 60%, #3a7bb8 100%); color:#fff; padding:40px; border-radius:16px; margin-bottom:32px; position:relative; overflow:hidden; }
      .appr-hero::after { content:''; position:absolute; top:-60%; right:-15%; width:450px; height:450px; background:rgba(255,255,255,0.03); border-radius:50%; }
      .appr-hero h2 { font-size:32px; margin:0 0 8px; color:#fff; font-weight:800; }
      .appr-hero .appr-sub { font-size:16px; opacity:0.8; font-weight:500; }
      .appr-section { margin-bottom:36px; }
      .appr-section-title { font-size:20px; color:#002D62; font-weight:700; margin-bottom:16px; padding-bottom:10px; border-bottom:3px solid #002D62; display:flex; align-items:center; gap:10px; }
      .appr-process-track { position:relative; padding-left:40px; }
      .appr-step { position:relative; padding:16px 0 16px 24px; border-left:3px solid #e2e8f0; }
      .appr-step:last-child { border-left-color:transparent; }
      .appr-step-dot { position:absolute; left:-44px; top:18px; width:28px; height:28px; border-radius:50%; background:#002D62; color:#fff; display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:800; }
      .appr-step-name { font-size:16px; font-weight:700; color:#1e293b; margin-bottom:4px; }
      .appr-step-desc { font-size:14px; color:#475569; line-height:1.6; }
      .appr-step-actor { font-size:12px; font-weight:600; color:#64748b; margin-top:6px; }
      .appr-step-concept { display:inline-block; font-size:11px; font-weight:700; padding:3px 10px; border-radius:8px; background:#eff6ff; color:#1d4ed8; margin-top:6px; text-transform:uppercase; letter-spacing:0.5px; }
      .appr-types-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(280px,1fr)); gap:20px; }
      .appr-type-card { background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:24px; border-top:4px solid #002D62; }
      .appr-type-card h4 { margin:0 0 8px; font-size:16px; color:#002D62; }
      .appr-type-card p { font-size:13px; color:#555; line-height:1.6; margin:0 0 8px; }
      .appr-type-timing { font-size:12px; color:#64748b; font-style:italic; }
      .appr-compare-table { width:100%; border-collapse:collapse; font-size:14px; border-radius:12px; overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,0.04); }
      .appr-compare-table th { background:#002D62; color:#fff; padding:12px 16px; text-align:left; font-weight:600; }
      .appr-compare-table td { padding:12px 16px; border-bottom:1px solid #f1f5f9; background:#fff; }
      .appr-compare-table tr:hover td { background:#f8fafc; }
      .appr-sub-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(320px,1fr)); gap:16px; }
      .appr-sub-card { background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:20px; display:flex; gap:14px; align-items:flex-start; transition:transform 0.2s, box-shadow 0.2s; }
      .appr-sub-card:hover { transform:translateY(-2px); box-shadow:0 6px 16px rgba(0,0,0,0.08); }
      .appr-sub-num { width:36px; height:36px; border-radius:10px; background:#002D62; color:#fff; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:14px; flex-shrink:0; }
      .appr-sub-name { font-size:14px; font-weight:700; color:#1e293b; margin-bottom:4px; }
      .appr-sub-short { font-size:12px; font-weight:600; color:#002D62; margin-bottom:4px; }
      .appr-sub-scope { font-size:12px; color:#64748b; line-height:1.5; }
      .appr-glossary-item { display:flex; gap:16px; padding:14px 0; border-bottom:1px solid #f0f0f0; }
      .appr-glossary-item:last-child { border-bottom:none; }
      .appr-glossary-term { font-weight:700; color:#002D62; font-size:14px; min-width:200px; flex-shrink:0; }
      .appr-glossary-def { font-size:13px; color:#555; line-height:1.6; }
      .appr-timeline-track { position:relative; padding-left:40px; }
      .appr-timeline-event { position:relative; padding:12px 0 12px 24px; border-left:3px solid #e2e8f0; }
      .appr-timeline-event:last-child { border-left-color:transparent; }
      .appr-timeline-dot { position:absolute; left:-44px; top:14px; width:24px; height:24px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:800; color:#fff; }
      .appr-timeline-dot.recurring { background:#22c55e; }
      .appr-timeline-dot.historical { background:#94a3b8; }
      .appr-timeline-dot.projected { background:#f59e0b; }
      .appr-timeline-date { font-size:13px; font-weight:700; color:#002D62; }
      .appr-timeline-name { font-size:15px; font-weight:600; color:#1e293b; }
      .appr-timeline-desc { font-size:13px; color:#64748b; line-height:1.5; }
      .appr-fiscal-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(280px,1fr)); gap:16px; }
      .appr-fiscal-card { background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:20px; }
      .appr-fiscal-card .fiscal-cat { font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:1px; color:#64748b; margin-bottom:8px; }
      .appr-fiscal-card .fiscal-stat { font-size:24px; font-weight:800; color:#002D62; margin-bottom:6px; }
      .appr-fiscal-card .fiscal-stmt { font-size:13px; color:#475569; line-height:1.5; }
      .appr-links-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(280px,1fr)); gap:12px; }
      .appr-link-card { background:#fff; border:1px solid #e2e8f0; border-radius:10px; padding:14px 18px; display:flex; align-items:center; gap:12px; transition:background 0.2s; cursor:pointer; text-decoration:none; color:#1e293b; }
      .appr-link-card:hover { background:#f0f4ff; border-color:#93c5fd; }
      .appr-link-icon { font-size:20px; }
      .appr-link-name { font-size:14px; font-weight:600; }
      .appr-link-cat { font-size:11px; color:#64748b; }
    </style>
    <div class="appr-hero">
      <h2>📋 Appropriations 101</h2>
      <div class="appr-sub">Understanding How Congress Funds the Federal Government</div>
    </div>
    <div id="appr101_content"><div style="text-align:center; color:#94a3b8; padding:40px;">Loading appropriations data…</div></div>
  </div>

  <!-- ============== GARA RENDERING JS ============== -->
  <script>
    var garaCongressLoaded = false;
    function loadGARACongressData() {
      if (garaCongressLoaded) return;
      garaCongressLoaded = true;
      google.script.run.withSuccessHandler(renderGARACongressData).getGARAKeyCommittees();
    }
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
          var cardId = 'gara-comm-' + chamber + '-' + ci;
          html += '<div class="gara-committee-card" id="' + cardId + '">';
          html += '<div class="gara-committee-header" onclick="document.getElementById(\\'' + cardId + '\\').classList.toggle(\\&apos;open\\&apos;)">';
          html += '<span class="gara-committee-name">' + (comm['Key Committees'] || '') + '</span>';
          html += '<span class="gara-chevron">▼</span></div>';
          html += '<div class="gara-committee-body">';
          html += '<div class="gara-leaders-row">';
          if (comm.Chair) {
            html += '<div class="gara-leader-card"><img class="gara-leader-photo" src="' + (comm['Cahir Photo Url'] || '') + '" onerror="this.style.display=\\'none\\'" alt="" /><div><div class="gara-leader-role chair">Chair</div><div class="gara-leader-name">' + comm.Chair + '</div></div></div>';
          }
          if (comm['Ranking Member']) {
            html += '<div class="gara-leader-card"><img class="gara-leader-photo" src="' + (comm['Ranking Member Photo Url'] || '') + '" onerror="this.style.display=\\'none\\'" alt="" /><div><div class="gara-leader-role ranking">Ranking Member</div><div class="gara-leader-name">' + comm['Ranking Member'] + '</div></div></div>';
          }
          html += '</div>';
          if (comm.Jurisdiction) {
            html += '<div class="gara-sub-section-title">Jurisdiction</div>';
            html += '<div class="gara-jurisdiction">' + String(comm.Jurisdiction).replace(/\\r?\\n/g, '<br>') + '</div>';
          }
          for (var i = 1; i <= 2; i++) {
            var subName = comm['Key Subcommittee ' + i];
            if (!subName) continue;
            html += '<div class="gara-sub-section-title">Subcommittee: ' + subName + '</div>';
            html += '<div class="gara-subcommittee-card"><div class="sub-name">' + subName + '</div>';
            html += '<div class="gara-leaders-row">';
            if (comm['Key Subcommittee ' + i + ' Cahir']) {
              html += '<div class="gara-leader-card"><img class="gara-leader-photo" src="' + (comm['Key Subcommittee ' + i + ' Cahir Photo'] || '') + '" onerror="this.style.display=\\'none\\'" alt="" /><div><div class="gara-leader-role chair">Chair</div><div class="gara-leader-name">' + comm['Key Subcommittee ' + i + ' Cahir'] + '</div></div></div>';
            }
            if (comm['Key Subcommittee ' + i + ' Ranking Member']) {
              html += '<div class="gara-leader-card"><img class="gara-leader-photo" src="' + (comm['Key Subcommittee ' + i + ' Ranking Member Photo'] || '') + '" onerror="this.style.display=\\'none\\'" alt="" /><div><div class="gara-leader-role ranking">Ranking Member</div><div class="gara-leader-name">' + comm['Key Subcommittee ' + i + ' Ranking Member'] + '</div></div></div>';
            }
            html += '</div>';
            if (comm['Key Subcommittee ' + i + ' Jurisdiction']) {
              html += '<div class="gara-jurisdiction" style="margin-top:12px;">' + String(comm['Key Subcommittee ' + i + ' Jurisdiction']).replace(/\\r?\\n/g, '<br>') + '</div>';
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
      function fetchAPI(func) {
        return fetch('/api/' + func, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ args: [] }) }).then(function(r) { return r.json(); });
      }
      Promise.all([
        fetchAPI('getGARAApprProcess'), fetchAPI('getGARAApprTypes'), fetchAPI('getGARAApprMandatory'),
        fetchAPI('getGARAApprSubcommittees'), fetchAPI('getGARAAuthVsAppr'), fetchAPI('getGARAApprTerminology'),
        fetchAPI('getGARAApprTimeline'), fetchAPI('getGARAApprFiscal'), fetchAPI('getGARAApprLinks')
      ]).then(function(results) {
        renderAppr101({ process: results[0], types: results[1], mandatory: results[2], subcommittees: results[3], authVsAppr: results[4], terminology: results[5], timeline: results[6], fiscal: results[7], links: results[8] });
      }).catch(function(err) { console.error('Appr101 load error:', err); });
    }

    function renderAppr101(d) {
      var c = document.getElementById('appr101_content');
      var html = '';
      if (d.process && d.process.length) {
        html += '<div class="appr-section"><div class="appr-section-title"><span style="font-size:22px;">⚙️</span> The Appropriations Process</div><div style="background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:28px;"><div class="appr-process-track">';
        d.process.forEach(function(s) { html += '<div class="appr-step"><div class="appr-step-dot">' + (s.Step_Number || '') + '</div><div class="appr-step-name">' + (s.Step_Name || '') + '</div><div class="appr-step-desc">' + (s.Description || '') + '</div>' + (s.Key_Actor ? '<div class="appr-step-actor">👤 ' + s.Key_Actor + '</div>' : '') + (s.Key_Concept ? '<span class="appr-step-concept">' + s.Key_Concept + '</span>' : '') + '</div>'; });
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
        d.subcommittees.forEach(function(s) { html += '<div class="appr-sub-card"><div class="appr-sub-num">' + (s.Number || '') + '</div><div><div class="appr-sub-short">' + (s.Short_Name || '') + '</div><div class="appr-sub-name">' + (s.Full_Subcommittee_Name || '') + '</div><div class="appr-sub-scope">' + (s.Typical_Jurisdictional_Scope || '') + '</div>' + (s.Defense_Share_Note ? '<div style="font-size:11px;color:#e65100;font-weight:600;margin-top:4px;">⚠ ' + s.Defense_Share_Note + '</div>' : '') + '</div></div>'; });
        html += '</div></div>';
      }
      if (d.fiscal && d.fiscal.length) {
        html += '<div class="appr-section"><div class="appr-section-title"><span style="font-size:22px;">📊</span> Evolving Fiscal Landscape</div><div class="appr-fiscal-grid">';
        d.fiscal.forEach(function(f) { html += '<div class="appr-fiscal-card"><div class="fiscal-cat">' + (f.Fact_Category || '') + '</div><div class="fiscal-stat">' + (f.Data_Point || '') + '</div><div class="fiscal-stmt">' + (f.Statement || '') + '</div></div>'; });
        html += '</div></div>';
      }
      if (d.timeline && d.timeline.length) {
        var recurring = d.timeline.filter(function(t) { return t.Status === 'Annual Recurring'; });
        var historical = d.timeline.filter(function(t) { return t.Status !== 'Annual Recurring'; });
        var monthNames = {'01':'Jan','02':'Feb','03':'Mar','04':'Apr','05':'May','06':'Jun','07':'Jul','08':'Aug','09':'Sep','10':'Oct','11':'Nov','12':'Dec'};
        if (recurring.length) {
          html += '<div class="appr-section"><div class="appr-section-title"><span style="font-size:22px;">📅</span> Annual Appropriations Calendar</div><div style="background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:28px;"><div class="appr-timeline-track">';
          recurring.forEach(function(t) { var month = String(t['Date (YYYY-MM-DD)'] || '').replace('YYYY-','').substring(0,2); html += '<div class="appr-timeline-event"><div class="appr-timeline-dot recurring">' + (monthNames[month] || '') + '</div><div class="appr-timeline-name">' + (t.Event || '') + '</div><div class="appr-timeline-desc">' + (t.Description || '') + '</div></div>'; });
          html += '</div></div></div>';
        }
        if (historical.length) {
          html += '<div class="appr-section"><div class="appr-section-title"><span style="font-size:22px;">🕰️</span> Key Historical & Projected Dates</div><div style="background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:28px;"><div class="appr-timeline-track">';
          historical.forEach(function(t) { var dotCls = t.Status === 'Projected' ? 'projected' : 'historical'; html += '<div class="appr-timeline-event"><div class="appr-timeline-dot ' + dotCls + '">●</div><div class="appr-timeline-date">' + (t['Date (YYYY-MM-DD)'] || '') + '</div><div class="appr-timeline-name">' + (t.Event || '') + '</div><div class="appr-timeline-desc">' + (t.Description || '') + '</div></div>'; });
          html += '</div></div></div>';
        }
      }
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

`;

content = content.substring(0, idx) + garaBlock + content.substring(idx);
fs.writeFileSync('Index_original.html', content, 'utf8');
console.log('GARA tabs inserted successfully!');
