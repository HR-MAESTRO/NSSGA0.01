const fs = require('fs');
let content = fs.readFileSync('Index_original.html', 'utf8');

const newSections = `
<style>
.dash-header { margin-bottom: 24px; padding: 10px 0; border-bottom: 1px solid #eee; }
.dash-subtitle { color: #666; font-size: 14px; margin-top: 4px; }
.dash-card { background: #fff; border: 1px solid #e0e0e0; border-radius: 12px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
.dash-card h4 { margin-top: 0; color: #1a1a2e; margin-bottom: 16px; font-size: 16px; border-bottom: 2px solid #002D62; padding-bottom: 8px; display: inline-block; }
.dash-footer { font-size: 11px; color: #888; margin-top: 12px; font-style: italic; }
.small-pill-btn { padding: 6px 16px; border-radius: 20px; border: 1px solid #ddd; background: #fff; cursor: pointer; font-size: 13px; font-weight: 600; margin-right: 8px; }
.small-pill-btn.active { background: #002D62; color: #fff; border-color: #002D62; }
.iija-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
@media (max-width: 992px) { .iija-grid { grid-template-columns: 1fr; } }
</style>

<!-- ============== STATE & LOCAL TAB ============== -->
<div id="StateLocalTab" class="tabcontent">
    <div class="dash-header">
        <h3>State & Local Funding Overview</h3>
        <p class="dash-subtitle">Analysis of DOT budget authority, capital investment, and construction activity.</p>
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
    <div class="dash-card">
        <h4>Historical Construction Activity</h4>
        <div id="chart_construction_activity" style="height:400px;"></div>
        <div class="dash-footer" id="construction_footer"></div>
    </div>
</div>

<!-- ============== IIJA TAB ============== -->
<div id="IIJATab" class="tabcontent">
    <div class="dash-header">
        <h3>Infrastructure Investment and Jobs Act (IIJA)</h3>
        <div class="sub-nav-tabs">
            <button id="btn_iija_overview" class="small-pill-btn active" onclick="toggleIIJASection('overview', this)">Overview</button>
            <button id="btn_iija_states" class="small-pill-btn" onclick="toggleIIJASection('states', this)">States</button>
        </div>
    </div>
    <div id="iija_overview_section">
        <div class="iija-grid">
            <div class="dash-card">
                <h4>$852B Funding Breakdown</h4>
                <div id="chart_iija_funding" style="height:350px;"></div>
            </div>
            <div class="dash-card">
                <h4>Surface Transportation Breakdown</h4>
                <div id="chart_iija_surface" style="height:350px;"></div>
            </div>
        </div>
        <div class="iija-grid">
            <div class="dash-card">
                <h4>Highway & Bridge Funding Mechanism</h4>
                <div id="chart_iija_mechanism" style="height:350px;"></div>
            </div>
            <div class="dash-card">
                <h4>Federal-Aid Highway & Transit Investment</h4>
                <div id="chart_iija_federal_aid" style="height:350px;"></div>
            </div>
        </div>
    </div>
    <div id="iija_states_section" style="display:none;">
        <div class="iija-grid" style="grid-template-columns: 1.2fr 0.8fr;">
            <div class="dash-card">
                <h4>IIJA Total Formula Funding (FY 2022-2026)</h4>
                <div id="iija_state_map" style="height:500px; border-radius:12px; border:1px solid #eee;"></div>
                <div class="dash-footer">Select a state to view local funding. Click outside to reset.</div>
            </div>
            <div class="dash-card">
                <h4 id="iija_bar_title">US Total: Historical Funding (FY 21 - FY 26)</h4>
                <div id="chart_iija_state_bar" style="height:500px;"></div>
            </div>
        </div>
    </div>
</div>

<!-- ============== GRANT PROGRAMS TAB ============== -->
<div id="GrantProgramsTab" class="tabcontent">
    <div class="dash-header">
        <h3>Grant Programs</h3>
        <p class="dash-subtitle">Overview of federal and state grant opportunities.</p>
    </div>
    <div class="dash-card" style="text-align:center; padding:60px; color:#888;">
        <div style="font-size:48px; margin-bottom:20px;">🏗️</div>
        <p>Grant Programs data collection is in progress.</p>
    </div>
</div>
`;

// Insert before the main script tag
const marker = '<!-- ============== TABS + BOOTSTRAP ============== -->';
if (content.includes(marker)) {
    content = content.replace(marker, newSections + '\n' + marker);
    fs.writeFileSync('Index_original.html', content);
    console.log('New sections inserted successfully.');
} else {
    console.error('Marker not found!');
}
