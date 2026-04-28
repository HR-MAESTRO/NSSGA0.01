const fs = require('fs');
let content = fs.readFileSync('Index_original.html', 'utf8');

const updatedHTML = `
<!-- ============== STATE & LOCAL TAB ============== -->
<div id="StateLocalTab" class="tabcontent">
    <div class="dash-header">
        <h3 style="font-size:24px; color:#002D62; margin-bottom:8px;">State & Local Funding</h3>
        <p class="dash-subtitle">Analysis of DOT budget authority and construction activity trends.</p>
    </div>
    <div class="iija-grid">
        <div class="dash-card">
            <h4>State DOT Budget Authority & Capital</h4>
            <div id="chart_dot_budget" style="height:400px;"></div>
            <div class="dash-footer" id="dot_budget_footer"></div>
        </div>
        <div class="dash-card">
            <h4>State DOT Funding Spending Breakdown</h4>
            <div id="chart_dot_spending" style="height:400px;"></div>
            <div class="dash-footer" id="dot_spending_footer"></div>
        </div>
    </div>
    <div class="dash-card" style="margin-top:20px;">
        <h4>Historical Construction Activity</h4>
        <div id="chart_construction_activity" style="height:400px;"></div>
        <div class="dash-footer" id="construction_footer"></div>
    </div>
</div>

<!-- ============== IIJA TAB ============== -->
<div id="IIJATab" class="tabcontent">
    <!-- Part A: National Overview -->
    <div class="dash-header" style="background:#f8f9fa; padding:20px; border-radius:12px; border-left:5px solid #002D62; margin-bottom:40px;">
        <h3 style="font-size:26px; color:#002D62; margin-bottom:4px;">IIJA National Overview</h3>
        <p class="dash-subtitle">Aggregate data on the $852B Infrastructure Investment and Jobs Act funding channels.</p>
    </div>

    <div class="iija-grid">
        <div class="dash-card">
            <h4>$852B Funding Breakdown</h4>
            <div id="chart_iija_funding" style="height:350px;"></div>
            <div class="dash-footer" id="iija_funding_footer"></div>
        </div>
        <div class="dash-card">
            <h4>Surface Transportation Breakdown</h4>
            <div id="chart_iija_surface" style="height:350px;"></div>
            <div class="dash-footer" id="iija_surface_footer"></div>
        </div>
    </div>
    <div class="iija-grid">
        <div class="dash-card">
            <h4>Highway & Bridge Funding Mechanism</h4>
            <div id="chart_iija_mechanism" style="height:350px;"></div>
            <div class="dash-footer" id="iija_mechanism_footer"></div>
        </div>
        <div class="dash-card">
            <h4>Federal-Aid Highway & Transit Investment</h4>
            <div id="chart_iija_federal_aid" style="height:350px;"></div>
            <div class="dash-footer" id="iija_fed_footer"></div>
        </div>
    </div>

    <!-- Part B: State Analysis (Heatmap) -->
    <div class="dash-header" style="background:#f8f9fa; padding:20px; border-radius:12px; border-left:5px solid #8A2C14; margin-top:60px; margin-bottom:30px;">
        <h3 style="font-size:26px; color:#8A2C14; margin-bottom:4px;">IIJA State Allocation Analysis</h3>
        <p class="dash-subtitle">Interactive heatmap showing total formula funding (FY 2022-2026).</p>
    </div>

    <div class="iija-grid" style="grid-template-columns: 1.1fr 0.9fr; gap:30px; margin-bottom:80px;">
        <div class="dash-card" style="min-height:550px;">
            <h4>Total Formula Funding by State</h4>
            <div id="iija_state_map" style="height:480px; border-radius:12px; border:1px solid #eee;"></div>
            <div class="dash-footer">ℹ️ <strong>Interactive:</strong> Click a state to filter the historical chart. Click the background to reset.</div>
        </div>
        <div class="dash-card" style="min-height:550px;">
            <h4 id="iija_bar_title">US Total: Historical Funding Highlights</h4>
            <div id="chart_iija_state_bar" style="height:480px;"></div>
            <div class="dash-footer" id="iija_state_bar_footer"></div>
        </div>
    </div>
</div>
`;

const startToken = '<!-- ============== STATE & LOCAL TAB ============== -->';
const endToken = '<!-- ============== GRANT PROGRAMS TAB ============== -->';
const sIdx = content.indexOf(startToken);
const eIdx = content.indexOf(endToken);

if (sIdx !== -1 && eIdx !== -1) {
    content = content.substring(0, sIdx) + updatedHTML + '\n' + content.substring(eIdx);
    fs.writeFileSync('Index_original.html', content);
    console.log('HTML Structure overhauled.');
} else {
    console.log('Markers not found!');
}
