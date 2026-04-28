const fs = require('fs');

const rawHtml = fs.readFileSync('Index_original.html', 'utf8');

// 1. Extract Head
const headEndIdx = rawHtml.indexOf('</head>');
let headContent = rawHtml.substring(0, headEndIdx);

// Extract ALL style blocks from the entire file to preserve GARA and other custom styles
const styleBlocks = [];
const styleRegex = /<style[^>]*>([\s\S]*?)<\/style>/gi;
let styleMatch;
while ((styleMatch = styleRegex.exec(rawHtml)) !== null) {
    styleBlocks.push(styleMatch[0]);
}

// Remove original style blocks from headContent so we can inject them cleanly later
headContent = headContent.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');

// 2. Extract Javascript securely by matching all scripts and compiling them
const scriptMatches = [...rawHtml.matchAll(/<script[\s\S]*?<\/script>/gi)];
let scriptsContent = scriptMatches.map(m => m[0]).join('\n');

// 3. Remove all scripts from the body before extracting sections to avoid bleeding
let cleanHtml = rawHtml;
scriptMatches.reverse().forEach(m => {
    cleanHtml = cleanHtml.substring(0, m.index) + cleanHtml.substring(m.index + m[0].length);
});

// 4. Extract sections handling simple nesting
function extractById(id, tag) {
    const regex = new RegExp(`<${tag}[^>]*id=["']${id}["'][^>]*>`, 'i');
    const match = cleanHtml.match(regex);
    if (!match) {
        console.warn('Could not find:', id);
        return '';
    }
    const startIdx = match.index;
    let depth = 0;
    const tagRegex = new RegExp(`(<${tag}[\\s/>])|(</${tag}>)`, 'gi');
    tagRegex.lastIndex = startIdx;
    
    let m;
    while ((m = tagRegex.exec(cleanHtml)) !== null) {
        if (m[1]) {
            if (!m[1].endsWith('/>')) depth++;
        } else if (m[2]) {
            depth--;
        }
        
        if (depth === 0) {
            return cleanHtml.substring(startIdx, tagRegex.lastIndex);
        }
    }
    
    console.warn('Could not find closing tag for:', id);
    return cleanHtml.substring(startIdx); 
}


const newCss = `
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

:root {
  --nssga-orange: rgb(194, 77, 0);
  --nssga-light-gray: rgb(219, 219, 214);
  --nssga-med-gray: rgb(195, 198, 195);
  --nssga-dark-gray: rgb(138, 138, 141);
  --nssga-dark-slate: rgb(78, 80, 88);
  --nssga-dark-red: rgb(138, 44, 20);
  --nssga-deep-red-brown: rgb(80, 27, 15);
  --nssga-light-blue: rgb(83, 175, 227);
  --nssga-dark-blue: rgb(14, 79, 116);
  --bg-color: #f4f6f8;
  --card-bg: #ffffff;
  --sidebar-width: 280px;
}

html, body {
  height: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
}

body {
  font-family: 'Inter', Arial, sans-serif;
  background-color: var(--bg-color);
  color: #333;
}

h2, h3, h4 { color: var(--nssga-dark-blue); margin-top: 0; }

#hubContainer {
  min-height: 100vh; 
  height: 100vh;
  overflow-y: auto;
  padding: 60px 40px 60px 40px; 
  display: flex; 
  flex-direction: column; 
  align-items: center;
  background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
  box-sizing: border-box;
}

.hub-header { text-align: center; margin-bottom: 40px; }
.hub-header h1 { font-size: 42px; color: var(--nssga-dark-blue); margin-bottom: 12px; }
.hub-header p { color: var(--nssga-dark-slate); font-size: 20px; }

.hub-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px; width: 100%; max-width: 1400px; }

.hub-card {
  background: var(--card-bg); border-radius: 16px; padding: 40px 24px; text-align: center;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05), 0 10px 15px rgba(0,0,0,0.03);
  cursor: pointer; transition: all 0.3s ease; border-top: 6px solid var(--nssga-orange);
  display: flex; flex-direction: column; align-items: center; gap: 20px;
}
.hub-card:hover { transform: translateY(-8px); box-shadow: 0 12px 16px rgba(0,0,0,0.1), 0 20px 30px rgba(0,0,0,0.05); }
.hub-card-icon { font-size: 48px; }
.hub-card h3 { margin: 0; font-size: 24px; color: var(--nssga-dark-blue); font-weight: 600;}

#appLayout { display: none; width: 100vw; height: 100vh; overflow: hidden; flex-direction: row; }

.sidebar { 
  width: var(--sidebar-width); 
  background: var(--nssga-dark-blue); 
  color: white; 
  height: 100vh; 
  overflow-y: auto; 
  flex-shrink: 0; 
  display: flex; 
  flex-direction: column; 
  z-index: 100;
  box-shadow: 4px 0 10px rgba(0,0,0,0.1);
}
.sidebar-header { 
  padding: 32px 24px; 
  text-align: left; 
  background: rgba(0,0,0,0.2); 
  border-bottom: 1px solid rgba(255,255,255,0.05); 
}
.sidebar-header h2 { 
  color: white; 
  font-size: 20px; 
  margin: 0; 
  letter-spacing: 0.02em;
  font-weight: 800;
  text-transform: uppercase;
}

.btn-home { 
  margin-top: 20px; 
  background: var(--nssga-orange); 
  color: white; 
  border: none; 
  padding: 12px 16px; 
  border-radius: 8px; 
  cursor: pointer; 
  font-weight: 700; 
  transition: all 0.2s; 
  width: 100%; 
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.btn-home:hover { 
  background: #e05e00; 
  transform: translateY(-1px);
  box-shadow: 0 4px 6px rgba(0,0,0,0.2);
}

.nav-item { border-bottom: 1px solid rgba(255,255,255,0.03); }
.nav-header { 
  padding: 16px 24px; 
  cursor: pointer; 
  font-weight: 600; 
  display: flex; 
  justify-content: space-between; 
  align-items: center; 
  transition: all 0.2s; 
  font-size: 14px;
  color: rgba(255,255,255,0.8);
}
.nav-header:hover, .nav-header.active { 
  background: rgba(255,255,255,0.05); 
  color: white;
}
.nav-header.active {
  border-left: 4px solid var(--nssga-orange);
  padding-left: 20px;
}
.nav-content { 
  display: none; 
  background: rgba(0,0,0,0.15); 
  padding: 4px 0; 
}
.nav-content.active { display: block; }
.nav-link { 
  padding: 10px 24px 10px 48px; 
  cursor: pointer; 
  font-size: 13px; 
  color: rgba(255,255,255,0.6); 
  transition: all 0.2s;
  display: block;
}
.nav-link:hover, .nav-link.active { 
  color: white; 
  background: rgba(255,255,255,0.05); 
}
.nav-link.active {
  font-weight: 700;
  color: var(--nssga-orange);
}

.main-content { 
  flex: 1; 
  height: 100%; 
  overflow-y: auto !important; 
  padding: 40px; 
  background: #f1f5f9; 
  position: relative; 
  min-width: 0; 
  box-sizing: border-box; 
}
.view-section { display: none; }
.view-section.active { display: block; }

@keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

/* Base Chart/Table styling applied to extracted sections */
section { background: var(--card-bg); border-radius: 12px; padding: 28px; margin-bottom: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.04); border: 1px solid #e9ecef; }
table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 14px;}
th, td { border: 1px solid #e2e8f0; padding: 10px 14px; text-align: left; }
th { background-color: #f8fafc; font-weight: 600; color: var(--nssga-dark-slate);}
tr:hover { background-color: #f8fafc; }

.small-btn { font-size: 0.8em; border: 1px solid #ccc; background: #fff; cursor: pointer; margin-left: 4px; padding: 4px 8px; border-radius: 4px; }
.dropdown { display: none; position: absolute; top: 100%; left: 0; background: #fff; border: 1px solid #ccc; max-height: 220px; overflow-y: auto; padding: 6px 8px; z-index: 5000; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15); min-width: 220px; border-radius: 6px; }
.dropdown.active { display: block; }
.dropdown label { display: block; padding: 4px 0; }

#down_pie_wrap { position:relative; padding:12px; border-radius:12px; background: radial-gradient(circle at center, #ffffff 0%, #f1f5f9 100%); box-shadow: 0 4px 12px rgba(0, 0, 0, .05); }
#down_pie_center { position:absolute; inset:0; display:grid; place-items:center; pointer-events:none; }

.eol-category-details { margin-bottom: 16px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
.eol-category-summary { background: #f8fafc; padding: 16px 20px; font-weight: 600; cursor: pointer; display: flex; align-items: center; font-size: 16px;}
.eol-category-content { padding: 24px; background: #fff; display: flex; flex-direction: column; gap: 24px; }
.eol-site-card { display: flex; gap: 24px; padding-bottom: 24px; border-bottom: 1px solid #f1f5f9; }
.eol-site-img-container { flex: 0 0 280px; }
.eol-site-img-container img { width: 100%; border-radius: 8px; object-fit: cover; box-shadow: 0 4px 8px rgba(0,0,0,0.1);}
.eol-site-info { flex: 1; }
.eol-site-title { font-size: 20px; color: var(--nssga-dark-blue); margin-bottom: 8px;}

.placeholder-box { padding: 80px; text-align: center; border: 2px dashed #cbd5e1; border-radius: 16px; color: #64748b; margin-top: 24px; background: #f8fafc; }
.placeholder-box p { font-size: 16px; margin-top: 12px; }

/* Overrides for specific sections to prevent breaking */
.tab { display: none !important; } /* Hide old horizontal tabs */
.tabcontent { display: block !important; padding: 0 !important; border: none !important; background: transparent !important; } /* Ensure extracted tabs are visible when their parent is */
.gara-leader-photo { width: 60px !important; height: 60px !important; border-radius: 50% !important; object-fit: cover !important; border: 3px solid #fff !important; box-shadow: 0 2px 4px rgba(0,0,0,0.1) !important; }
.gara-leader-card { display: flex !important; align-items: center !important; gap: 12px !important; background: #fff !important; border: 1px solid #ddd !important; padding: 12px !important; border-radius: 10px !important; }

#rankingSection .chartsRow { display: flex; gap: 20px; overflow-x: auto; padding-bottom: 10px; }

.disclaimer-box {
  background-color: #fff3cd;
  color: #856404;
  border-left: 5px solid #ffeeba;
  padding: 20px;
  border-radius: 6px;
  margin-bottom: 20px;
}

.state-assoc-container {
  display: flex;
  gap: 20px;
  margin-top: 20px;
  height: 700px;
}

.state-assoc-map-box {
  flex: 2;
  border: 1px solid #ccc;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  background: #eee;
  min-height: 500px;
}

.state-assoc-info-panel {
  flex: 1;
  background: #fdfdfd;
  border: 1px solid #ddd;
  border-radius: 12px;
  padding: 20px;
  overflow-y: auto;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
}

.assoc-card {
  background: #fff;
  border: 1px solid #eee;
  border-radius: 10px;
  padding: 16px;
  margin-bottom: 16px;
  transition: transform 0.2s, box-shadow 0.2s;
}

.assoc-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}

.custom-assoc-icon {
  border: 2px solid #002D62;
  border-radius: 50%;
  background: #fff;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  width: 40px !important;
  height: 40px !important;
}

.custom-assoc-icon img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
${styleBlocks.join('\n')}
`;

const bodyHtml = `
<body>
  <!-- HUB LANDING PAGE -->
  <div id="hubContainer">
    <div class="hub-header">
      <h1>NSSGA Aggregates Dashboard</h1>
      <p>Select a pillar to view analytics, reports, and resources.</p>
    </div>
    <div class="hub-grid">
      <div class="hub-card" onclick="openPillar('industry')">
        <div class="hub-card-icon">🏭</div>
        <h3>Industry</h3>
      </div>


      <div class="hub-card" onclick="openPillar('safety')">
        <div class="hub-card-icon">🛡️</div>
        <h3>Safety</h3>
      </div>
      <div class="hub-card" onclick="openPillar('sustainability')">
        <div class="hub-card-icon">🌱</div>
        <h3>Sustainability</h3>
      </div>
      <div class="hub-card" onclick="openPillar('business')">
        <div class="hub-card-icon">📈</div>
        <h3>Business & Economics</h3>
      </div>
      <div class="hub-card" onclick="openPillar('funding')">
        <div class="hub-card-icon">💰</div>
        <h3>Funding</h3>
      </div>
      <div class="hub-card" onclick="openPillar('gara')">
        <div class="hub-card-icon">🏛️</div>
        <h3>GARA</h3>
      </div>
      <div class="hub-card" onclick="openPillar('state-assoc')">
        <div class="hub-card-icon">🤝</div>
        <h3>State Associations</h3>
      </div>

      <div class="hub-card" onclick="openPillar('work-force')">
        <div class="hub-card-icon">👷</div>
        <h3>Work Force</h3>
      </div>
      <div class="hub-card" onclick="openPillar('learning')">
        <div class="hub-card-icon">📚</div>
        <h3>Learning Center</h3>
      </div>
      <div class="hub-card" onclick="openPillar('resource')">
        <div class="hub-card-icon">📂</div>
        <h3>Resource Center</h3>
      </div>
      <div class="hub-card" onclick="openPillar('buy-ms')">
        <div class="hub-card-icon" style="height: 60px; display: flex; align-items: center; justify-content: center; width: 100%;">
          <img src="/buy_ms_logo.png" alt="Buy M&S" style="height: 100%; width: auto; object-fit: contain;" />
        </div>
        <h3>Buy M&S</h3>
      </div>
      <div class="hub-card" onclick="openPillar('foundations')">
        <div class="hub-card-icon">🏢</div>
        <h3>Foundations</h3>
      </div>
      <div class="hub-card" onclick="openPillar('rockpac')" style="grid-column: 1 / -1; max-width: 600px; margin: 16px auto 0 auto;">
        <div class="hub-card-icon" style="height: 80px; display: flex; align-items: center; justify-content: center; width: 100%;">
          <img src="/rockpac_logo.jpg" alt="ROCKPAC" style="height: 100%; width: auto; object-fit: contain;" />
        </div>
      </div>

    </div>
  </div>

  <!-- DASHBOARD APP LAYOUT -->
  <div id="appLayout">
    <!-- SIDEBAR -->
    <div class="sidebar">
      <div class="sidebar-header">
        <h2>Dashboard</h2>
        <button class="btn-home" onclick="showHub()">← Back to Hub</button>
      </div>

      <div class="nav-item">
        <div class="nav-header" onclick="toggleNav(this, 'industry')">🏭 Industry <span>+</span></div>
        <div class="nav-content" id="nav-industry">
          <div class="nav-link" onclick="showView('v-supply-disc')">Disclaimer</div>
          <div class="nav-link" onclick="showView('v-supply-nat')">National</div>
          <div class="nav-link" onclick="showView('v-supply-state')">State</div>
          <div class="nav-link" onclick="showView('v-supply-prod')">Producers</div>
          <div class="nav-link" onclick="showView('v-bus-imports')">Imports</div>
          <div class="nav-link" onclick="showView('v-ind-eco')">Economic Impact</div>
        </div>
      </div>


      <div class="nav-item">
        <div class="nav-header" onclick="toggleNav(this, 'safety')">🛡️ Safety <span>+</span></div>
        <div class="nav-content" id="nav-safety">
          <div class="nav-link" onclick="showView('v-safety')">MSHA Fatalities</div>
        </div>
      </div>

      <div class="nav-item">
        <div class="nav-header" onclick="toggleNav(this, 'sustainability')">🌱 Sustainability <span>+</span></div>
        <div class="nav-content" id="nav-sustainability">
          <div class="nav-link" onclick="showView('v-sustain-eol')">End of Life</div>
          <div class="nav-link" onclick="showView('v-sustain-pcr')">PCR</div>
          <div class="nav-link" onclick="showView('v-sustain-epd')">AggAware-EPD</div>
          <div class="nav-link" onclick="showView('v-sustain-lca')">LCA Report</div>

        </div>
      </div>

      <div class="nav-item">
        <div class="nav-header" onclick="toggleNav(this, 'funding')">💰 Funding <span>+</span></div>
        <div class="nav-content" id="nav-funding">
           <div class="nav-link" onclick="showView('v-bus-state-local')">State & Local</div>
           <div class="nav-link" onclick="showView('v-bus-iija')">IIJA</div>
           <div class="nav-link" onclick="showView('v-bus-grants')">Grant Programs</div>
        </div>
      </div>


      <div class="nav-item">
        <div class="nav-header" onclick="toggleNav(this, 'business')">📈 Business & Economics <span>+</span></div>
        <div class="nav-content" id="nav-business">
           <div class="nav-link" onclick="showView('v-ind-eco')">Economic Impact</div>
        </div>
      </div>

      <div class="nav-item">
        <div class="nav-header" onclick="toggleNav(this, 'gara')">🏛️ GARA <span>+</span></div>
        <div class="nav-content" id="nav-gara">
            <div class="nav-link" onclick="showView('v-gara-congress')">119th Congress 2025-2026</div>
            <div class="nav-link" onclick="showView('v-gara-washington')">Washington Report</div>
            <div class="nav-link" onclick="showView('v-gara-appr101')">Appropriations 101</div>
            <div class="nav-link" onclick="showView('v-gara-travel')">NSSGA Travel</div>
        </div>
      </div>

      <div class="nav-item">
        <div class="nav-header" onclick="toggleNav(this, 'state-assoc')">🤝 State Associations <span>+</span></div>
        <div class="nav-content" id="nav-state-assoc">
           <div class="nav-link" onclick="showView('v-state-assoc')">State Partners</div>
        </div>
      </div>


      <div class="nav-item">
        <div class="nav-header" onclick="toggleNav(this, 'work-force')">👷 Work Force <span>+</span></div>
        <div class="nav-content" id="nav-work-force">
          <div class="nav-link" onclick="showView('v-work-occ')">Industry Occupations</div>
          <div class="nav-link" onclick="showView('v-work-schools')">Mining Schools & Chapters</div>
          <div class="nav-link" onclick="showView('v-work-int')">Internships</div>
        </div>
      </div>

      <div class="nav-item">
        <div class="nav-header" onclick="toggleNav(this, 'learning')">📚 Learning Center <span>+</span></div>
        <div class="nav-content" id="nav-learning">
          <div class="nav-link" onclick="showView('v-learning')">Webinars & Sessions</div>
        </div>
      </div>

      <div class="nav-item">
        <div class="nav-header" onclick="toggleNav(this, 'resource')">📂 Resource Center <span>+</span></div>
        <div class="nav-content" id="nav-resource">
           <div class="nav-link" onclick="showView('v-resource')">Reserve Studies</div>
           <div class="nav-link" onclick="showView('v-resource-permitting')">Permitting</div>
           <div class="nav-link" onclick="showView('v-resource-prod-spec')">Product Specification</div>
           <div class="nav-link" onclick="showView('v-resource-outreach')">Community Outreach</div>
        </div>
      </div>

      <div class="nav-item">
        <div class="nav-header" onclick="toggleNav(this, 'buy-ms')">🛒 Buy M&S <span>+</span></div>
        <div class="nav-content" id="nav-buy-ms">
           <!-- New tabs to be added here later -->
        </div>
      </div>

      <div class="nav-item">
        <div class="nav-header" onclick="toggleNav(this, 'rockpac')">🗳️ ROCKPAC <span>+</span></div>
        <div class="nav-content" id="nav-rockpac">
          <div class="nav-link" onclick="showView('v-rockpac-mission')">Mission</div>
          <div class="nav-link" onclick="showView('v-rockpac-trustees')">Trustees</div>
          <div class="nav-link" onclick="showView('v-rockpac-leg')">Legislative</div>
          <div class="nav-link" onclick="showView('v-rockpac-fin-over')">Financial Overview</div>
          <div class="nav-link" onclick="showView('v-rockpac-fin-dis')">Financial Disbursements</div>
          <div class="nav-link" onclick="showView('v-rockpac-cand')">Supported Candidates</div>
        </div>
      </div>

      <div class="nav-item">
        <div class="nav-header" onclick="toggleNav(this, 'foundations')">🏢 Foundations <span>+</span></div>
        <div class="nav-content" id="nav-foundations">
           <div class="nav-link" onclick="showView('v-found-rbaf')">RBAF</div>
           <div class="nav-link" onclick="showView('v-found-aftre')">AFTRE</div>
        </div>
      </div>

    </div>


    <!-- MAIN DASH CONTENT -->
    <div class="main-content">

      <!-- SUPPLY CHAIN VIEWS -->
      <div id="v-supply-disc" class="view-section active">
        <section>
          <h2>Legal Disclaimer & Anti-Trust Policy</h2>
          <div class="disclaimer-box">
             <p><strong>Disclaimer of Liability:</strong> The data and information presented within this dashboard are compiled from publicly available datasets provided by various government agencies, including the USGS, MSHA, and others.</p>
             <p>The National Stone, Sand & Gravel Association (NSSGA) presents this information for general educational and informational purposes only. NSSGA makes no representations, warranties, or guarantees as to the accuracy, completeness, or reliability of the data. The views, trends, and information represented by these datasets do not necessarily reflect the views or policies of NSSGA.</p>
          </div>
          <div class="disclaimer-box" style="background-color: #d1ecf1; color: #0c5460; border-left-color: #bee5eb;">
             <p><strong>Anti-Trust Compliance:</strong> NSSGA is strictly committed to compliance with all applicable federal and state antitrust laws. This dashboard is provided as a general resource and is not intended, nor should it be used, to fix prices, allocate markets, or facilitate any other anti-competitive behavior. Users of this dashboard are solely responsible for ensuring their use of the data complies with all antitrust laws and their own corporate policies.</p>
          </div>
          <p style="margin-top:20px; font-weight:bold; color:var(--nssga-dark-slate);">By using the navigation on the left, you acknowledge and agree to these terms.</p>
        </section>
      </div>

      <!-- We just dump the full tabs as they were originally built by the old dashboard -->
      <div id="v-supply-nat" class="view-section">
        ${extractById('NationalTab', 'div')}
      </div>
      
      <div id="v-supply-state" class="view-section">
        ${extractById('StateTab', 'div')}
      </div>
      
      <div id="v-supply-prod" class="view-section">
        ${extractById('ProducersTab', 'div')}
      </div>

      <!-- SAFETY VIEWS -->
      <div id="v-safety" class="view-section">
         ${extractById('MSHAFatalitiesTab', 'div')}
      </div>

      <!-- SUSTAINABILITY VIEWS -->
      <div id="v-sustain-eol" class="view-section">
        ${extractById('EndLifeTab', 'div')}
      </div>

      <div id="v-sustain-pcr" class="view-section">
        ${extractById('PCRTab', 'div')}
      </div>

      <div id="v-sustain-epd" class="view-section">
        ${extractById('AggAwareEPDTab', 'div')}
      </div>

      <div id="v-sustain-lca" class="view-section">
        ${extractById('LCAReportTab', 'div')}
      </div>


      <!-- BUSINESS & ECON VIEWS -->
      <div id="v-bus-state-local" class="view-section">
        ${extractById('StateLocalTab', 'div')}
      </div>
      <div id="v-bus-iija" class="view-section">
        ${extractById('IIJATab', 'div')}
      </div>
      <div id="v-bus-grants" class="view-section">
        ${extractById('GrantProgramsTab', 'div')}
      </div>

      <div id="v-bus-imports" class="view-section">
        ${extractById('BusImportsTab', 'div')}
      </div>
      <div id="v-ind-eco" class="view-section">
         ${extractById('EconomicImpactTab', 'div')}
      </div>

      <div id="v-found-rbaf" class="view-section">
        ${extractById('RBAFTab', 'div')}
      </div>
      <div id="v-found-aftre" class="view-section">
        ${extractById('AFTRETab', 'div')}
      </div>


      <!-- WORK FORCE VIEWS -->
      <div id="v-work-int" class="view-section">
         ${extractById('InternshipsTab', 'div')}
      </div>
      <div id="v-work-occ" class="view-section">
         ${extractById('IndustryOccupationsTab', 'div')}
      </div>
      <div id="v-work-schools" class="view-section">
        ${extractById('MiningSchoolsTab', 'div')}
      </div>

        <!-- ROCKPAC VIEWS -->
        <div id="v-rockpac-mission" class="view-section">
          ${extractById('RockpacMissionTab', 'div')}
        </div>
        <div id="v-rockpac-trustees" class="view-section">
          ${extractById('RockpacTrusteesTab', 'div')}
        </div>
        <div id="v-rockpac-leg" class="view-section">
          ${extractById('RockpacLegTab', 'div')}
        </div>
        <div id="v-rockpac-fin-over" class="view-section">
          ${extractById('RockpacFinOverTab', 'div')}
        </div>
        <div id="v-rockpac-fin-dis" class="view-section">
          ${extractById('RockpacFinDisTab', 'div')}
        </div>
        <div id="v-rockpac-cand" class="view-section">
          ${extractById('RockpacCandTab', 'div')}
        </div>

        <!-- PLACEHOLDERS -->
            <div id="v-learning" class="view-section">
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
            <input id="learning_search" type="text" placeholder="Search by keyword, title, category, year…"
              style="border:none;outline:none;width:100%;font-size:14px;background:transparent;color:#222;"
              oninput="filterLearningResources()">
          </div>

          <!-- Category Accordion -->
          <div id="learning_accordion" style="display:flex;flex-direction:column;gap:14px;"></div>

        </section>
      </div>
      <div id="v-resource" class="view-section">
         <section>
             <h2>Resource Center</h2>
             <div class="placeholder-box">
                <h3>Reserve Studies</h3>
                <p>Economic impact, aggregate reserve analysis, and long-term studies.</p>
             </div>
         </section>
      </div>
      <div id="v-resource-permitting" class="view-section">
         <section>
             <h2>Permitting</h2>
             <div class="placeholder-box">
                <div style="font-size:48px; margin-bottom:20px;">📜</div>
                <h3>Permitting Resources</h3>
                <p>Guidelines, forms, and regulatory information for permitting.</p>
             </div>
         </section>
      </div>
      <div id="v-resource-prod-spec" class="view-section">
         <section>
             <h2>Product Specification</h2>
             <div class="placeholder-box">
                <div style="font-size:48px; margin-bottom:20px;">🔬</div>
                <h3>Product Specifications</h3>
                <p>Technical standards and material quality specifications.</p>
             </div>
         </section>
      </div>
      <div id="v-resource-outreach" class="view-section">
         <section>
             <h2>Community Outreach</h2>
             <div class="placeholder-box">
                <div style="font-size:48px; margin-bottom:20px;">🤝</div>
                <h3>Community Outreach</h3>
                <p>Public relations, community engagement toolkits, and initiatives.</p>
             </div>
         </section>
      </div>
      <div id="v-state-assoc" class="view-section">
         ${extractById('StateAssociationsTab', 'div')}
      </div>


      <div id="v-gara-congress" class="view-section">
         ${extractById('GARACongressTab', 'div')}

      </div>
      <div id="v-gara-appr101" class="view-section">
         ${extractById('GARAAppr101Tab', 'div')}
      </div>
      <div id="v-gara-travel" class="view-section">
         ${extractById('NSSGATravelTab', 'div')}
      </div>
      <div id="v-gara-washington" class="view-section">
         ${extractById('GARAWashingtonReportTab', 'div')}
      </div>

    </div>
  </div>

  <script>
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
            drawDownstreamPie();
            drawDownstreamSection();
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
          if (typeof loadImportsData === 'function') loadImportsData();
        }

        if (viewId === 'v-bus-state-local') {
          if (typeof loadStateLocalData === 'function') loadStateLocalData();
        }

        if (viewId === 'v-bus-iija') {
          if (typeof loadIIJAData === 'function') loadIIJAData();
        }

        if (viewId === 'v-sustain-pcr') {
          if (typeof loadPCRData === 'function') loadPCRData();
        }

        if (viewId === 'v-sustain-eol') {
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

        if (viewId === 'v-safety') {
          if (typeof loadMSHAFatalitiesData === 'function') loadMSHAFatalitiesData();
        }

        if (viewId === 'v-rockpac-trustees') {
          if (typeof loadRockpacTrustees === 'function') loadRockpacTrustees();
        }

        if (viewId === 'v-learning') {
          if (typeof loadLearningData === 'function') loadLearningData();
        }

        if (viewId === 'v-gara-congress') {
          if (typeof loadGARACongressData === 'function') loadGARACongressData();
        }

        if (viewId === 'v-gara-washington') {
          if (typeof loadGARAWashingtonData === 'function') loadGARAWashingtonData();
        }

        if (viewId === 'v-gara-appr101') {
          if (typeof loadGARAAppr101Data === 'function') loadGARAAppr101Data();
        }

        if (viewId === 'v-gara-travel') {
          if (typeof loadNSSGATravelData === 'function') loadNSSGATravelData();
        }

        if (viewId === 'v-ind-eco') {
          if (typeof loadEconomicImpactData === 'function') loadEconomicImpactData();
        }
        if (viewId === 'v-work-occ') {
          if (typeof loadIndustryOccupationsData === 'function') loadIndustryOccupationsData();
        }
        if (viewId === 'v-state-assoc') {
          if (typeof loadStateAssociationsData === 'function') loadStateAssociationsData();
        }
        if (viewId === 'v-found-rbaf') {
          if (typeof loadRBAFData === 'function') loadRBAFData();
        }
        if (viewId === 'v-found-aftre') {
          if (typeof loadAFTREData === 'function') loadAFTREData();
        }

        setTimeout(() => {
            window.dispatchEvent(new Event('resize'));
            if(typeof map !== 'undefined' && map.invalidateSize) map.invalidateSize();
            if(typeof producersMapAll !== 'undefined' && producersMapAll.invalidateSize) producersMapAll.invalidateSize();
            if(typeof endLifeMap !== 'undefined' && endLifeMap.invalidateSize) endLifeMap.invalidateSize();
            if(typeof internMap !== 'undefined' && internMap.invalidateSize) internMap.invalidateSize();
            if(typeof usPopMap !== 'undefined' && usPopMap.invalidateSize) usPopMap.invalidateSize();
            if(typeof usChgMap !== 'undefined' && usChgMap.invalidateSize) usChgMap.invalidateSize();
            if(typeof stateAssocMap !== 'undefined' && stateAssocMap.invalidateSize) stateAssocMap.invalidateSize();
        }, 100);

    }
  </script>
`;

const updatedHtml = headContent + newCss + "</head>" + bodyHtml + scriptsContent;
fs.writeFileSync('index.html', updatedHtml, 'utf8');
console.log("Successfully created index.html");
