const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Ensure the CSS for the grid is strong
const gridStyle = `
<style id="iija_layout_styles">
  .dash-row-side { display: flex; gap: 24px; margin-bottom: 30px; align-items: flex-start; }
  .dash-col-map { flex: 1.2; min-width: 0; background: #fff; border: 1px solid #e0e0e0; border-radius: 12px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
  .dash-col-chart { flex: 0.8; min-width: 0; background: #fff; border: 1px solid #e0e0e0; border-radius: 12px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
  @media (max-width: 1100px) { .dash-row-side { flex-direction: column; } }
</style>
`;
if (!h.includes('iija_layout_styles')) {
    h = h.replace('</head>', gridStyle + '\n</head>');
}

// 2. Rewrite the IIJA State Section for guaranteed side-by-side
const newSection = `
    <!-- Part B: State Analysis (Heatmap) -->
    <div class="dash-header" style="background:#f8f9fa; padding:20px; border-radius:12px; border-left:5px solid #8A2C14; margin-top:60px; margin-bottom:30px;">
        <h3 style="font-size:26px; color:#8A2C14; margin-bottom:4px;">IIJA State Allocation Analysis</h3>
        <p class="dash-subtitle">Interactive heatmap showing total formula funding (FY 2022-2026).</p>
    </div>

    <div class="dash-row-side">
        <div class="dash-col-map">
            <h4 style="margin-top:0; border-bottom:2px solid #8A2C14; padding-bottom:8px; display:inline-block;">Total Formula Funding by State</h4>
            <div id="iija_state_map" style="height:550px; width:100%; border-radius:8px; background:#f0f0f0;"></div>
            <div class="dash-footer" style="margin-top:15px; font-size:12px; color:#666;">ℹ️ <strong>Interactive:</strong> Click any state to see the historical breakdown. Click the ocean/background to reset to US Total.</div>
        </div>
        <div class="dash-col-chart">
            <h4 id="iija_bar_title" style="margin-top:0; border-bottom:2px solid #8A2C14; padding-bottom:8px; display:inline-block;">US Total: Funding Highlights</h4>
            <div id="chart_iija_state_bar" style="height:550px; width:100%;"></div>
            <div class="dash-footer" id="iija_state_bar_footer" style="margin-top:15px;"></div>
        </div>
    </div>
`;

// Find the Part B header and replace everything after it until the end of the div
const sIdx = h.indexOf('<!-- Part B: State Analysis (Heatmap) -->');
const eIdx = h.indexOf('<!-- ============== GRANT PROGRAMS TAB ============== -->');
if (sIdx !== -1 && eIdx !== -1) {
    h = h.substring(0, sIdx) + newSection + '\n' + h.substring(eIdx);
}

fs.writeFileSync('Index_original.html', h);
console.log('HTML Structure fixed for map.');
