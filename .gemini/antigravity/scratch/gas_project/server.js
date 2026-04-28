const express = require('express');
const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const app = express();
const port = 3000;

app.use(express.static('public'));
app.use(express.json());

// Load real data directly from the Excel file
let DATA = {};
const EXCEL_PATH = path.join(__dirname, 'State_Data.xlsx');

function loadData() {
    DATA = {};
    const filesToLoad = [];

    // 1. Check for root State_Data.xlsx
    if (fs.existsSync(EXCEL_PATH)) {
        filesToLoad.push(EXCEL_PATH);
    }

    // 2. Check for all .xlsx files in the /data directory
    const dataDir = path.join(__dirname, 'data');
    if (fs.existsSync(dataDir)) {
        const extraFiles = fs.readdirSync(dataDir)
            .filter(f => f.endsWith('.xlsx'))
            .map(f => path.join(dataDir, f));
        filesToLoad.push(...extraFiles);
    }

    if (filesToLoad.length === 0) {
        console.warn('No Excel files found in root or /data directory!');
        return;
    }

    filesToLoad.forEach(filePath => {
        try {
            const workbook = xlsx.readFile(filePath);
            workbook.SheetNames.forEach(sheetName => {
                const sheet = workbook.Sheets[sheetName];
                // Merge into DATA object. Sheet name is the key.
                DATA[sheetName] = xlsx.utils.sheet_to_json(sheet);
            });
            console.log(`Loaded file: ${path.basename(filePath)} (${workbook.SheetNames.join(', ')})`);
        } catch (err) {
            console.error(`Error loading ${filePath}:`, err.message);
        }
    });

    console.log('\n--- Local Dev Server Data Store Ready ---');
    console.log('Available Sheets:', Object.keys(DATA).join(', '));
}

loadData();

app.get('/', (req, res) => {
  try {
    const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
    res.send(html);
  } catch (e) {
    res.status(500).send('Error loading file: ' + e.message);
  }
});

// --- REAL DATA SERVICE (ported from Code.js) ---

// Helper functions
function cleanNumber(v) {
  if (v === undefined || v === null || v === "" || v === "--") return null;
  const n = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
  return isNaN(n) ? null : n;
}

const GENERATORS = {
  getStates: () => {
    const stateData = DATA.State_Data || [];
    const states = [...new Set(stateData.map(r => r.State))].filter(s => s && s !== 'United States').sort();
    return states;
  },

  getDataForStateAndMetric: (args) => {
    const state = args[0] || "Alabama";
    const metric = args[1] || "Production";

    const stateData = DATA.State_Data || [];
    const rcaData = DATA.RCA || [];
    const rapData = DATA.RAP || [];

    const NAT_COMMS = new Set(["Sand and gravel", "Stone, crushed"]);
    const out = [];
    const seen = new Set();

    // Main commodities from State_Data
    stateData.forEach(row => {
      if (String(row.State).trim() !== state) return;
      if (!NAT_COMMS.has(String(row.Commodity || "").trim())) return;

      const year = parseInt(row.Year, 10);
      if (!year) return;

      const key = `${year}__${row.Commodity}`;
      if (seen.has(key)) return;
      seen.add(key);

      let value = null;
      if (metric === "Production") value = cleanNumber(row.Quantity);
      else if (metric === "Total Value") value = cleanNumber(row["Total Value"]);
      else if (metric === "Unit Value") value = cleanNumber(row["Unit Value"]);

      if (value !== null && isFinite(value)) {
        out.push({ year, commodity: row.Commodity, value });
      }
    });

    // Add RCA data
    rcaData.forEach(row => {
      if (String(row.State).trim() !== state) return;
      const year = parseInt(row.Year, 10);
      if (!year) return;

      let value = null;
      if (metric === "Production") value = cleanNumber(row.Quantity);
      else if (metric === "Total Value") value = cleanNumber(row["Total Value"]);
      else if (metric === "Unit Value") value = cleanNumber(row["Unit Value"]);

      if (value !== null) {
        out.push({ year, commodity: "RCA", value });
      }
    });

    // Add RAP data
    rapData.forEach(row => {
      if (String(row.State).trim() !== state) return;
      const year = parseInt(row.Year, 10);
      if (!year) return;

      let value = null;
      if (metric === "Production") value = cleanNumber(row.Quantity);
      else if (metric === "Total Value") value = cleanNumber(row["Total Value"]);
      else if (metric === "Unit Value") value = cleanNumber(row["Unit Value"]);

      if (value !== null) {
        out.push({ year, commodity: "RAP", value });
      }
    });

    return out;
  },

  getStateGDP: (args) => {
    const state = args[0];
    const gdpData = DATA.State_GDP || [];
    return gdpData
      .filter(r => String(r.State || "").trim() === String(state || "").trim())
      .map(r => ({ Year: Number(r.Year), State: r.State, Billions_USD: Number(r.Billions_USD) }))
      .filter(r => Number.isFinite(r.Year) && Number.isFinite(r.Billions_USD));
  },

  getCountyRows: (args) => {
    const state = args[0];
    const countyData = DATA.County || [];
    const want = String(state || '').trim().toLowerCase();

    return countyData
      .filter(r => String(r.State || '').trim().toLowerCase() === want)
      .map(r => ({
        State: r.State,
        County: r.County,
        Year: Number(r.Year),
        'Production (Total Tons)': r['Production (Total Tons)'],
        'Permit Acres': r['Permit Acres'],
        'Number of Employees': r['Number of Employees']
      }));
  },

  getPopulationRows: (args) => {
    const state = args[0];
    const popData = DATA.Pop || [];
    const want = String(state || '').trim().toLowerCase();

    return popData
      .filter(r => String(r.State || '').trim().toLowerCase() === want)
      .map(r => ({
        State: r.State,
        County: r.County || '',
        Pop_2024: r.Pop_2024,
        Avg_Ann_Change: r.Avg_Ann_Change
      }));
  },

  // National Data
  getNationalSeries: (args) => {
    const metric = args[0] || 'Production';
    const stateData = DATA.State_Data || [];
    const NAT_COMMS = new Set(['Sand and gravel', 'Stone, crushed']);
    const out = [];
    const seen = new Set();

    stateData.forEach(row => {
      if (String(row.State) !== 'United States') return;
      if (!NAT_COMMS.has(String(row.Commodity || '').trim())) return;

      const year = parseInt(row.Year, 10);
      if (!year) return;

      const key = `${year}__${row.Commodity}`;
      if (seen.has(key)) return;
      seen.add(key);

      let value = null;
      if (metric === 'Production') value = cleanNumber(row.Quantity);
      else if (metric === 'Total Value') value = cleanNumber(row['Total Value']);
      else if (metric === 'Unit Value') value = cleanNumber(row['Unit Value']);

      if (value !== null && isFinite(value)) {
        out.push({ year, commodity: row.Commodity, value });
      }
    });

    return out;
  },

  getUSGDP: () => {
    const gdpData = DATA.US_GDP || [];
    return gdpData.map(r => ({ year: Number(r.Year), gdp: Number(r.Billions_USD) }))
      .filter(r => Number.isFinite(r.year) && Number.isFinite(r.gdp));
  },

  getEcoImpact: () => {
    const data = DATA.ECO_Impact || [];
    return data.map(r => ({
      category: r.Category,
      agg: r['Aggregates Industry'],
      other: r['Impact on Other Industries'],
      total: r['Total Impact']
    }));
  },

  getMarketSectors: () => {
    const data = DATA.Market_Sectors || [];
    return data.map(r => ({
      sector: r.Sector,
      share: r['Share of Total Consumption (%)']
    }));
  },

  getWashingtonReport: () => {
    return DATA.Washington_Report || [];
  },

  getImportsData: () => {
    const data = DATA.Imports || [];
    return data.map(r => ({
      Year: r.Year,
      Value: r['Total Value'] || r['Import Value ($M)'] || 0,
      'Total Value': r['Total Value'] || r['Import Value ($M)'] || 0
    }));

  },

  getEconomicImpactData: () => {
    return DATA.ECO_Impact || [];
  },

  getRBAFData: () => {
    return DATA.RBAF || [];
  },

  getAFTREData: () => {
    return DATA.AFTRE || [];
  },
  getStateAssociationsData: () => {
    return DATA.State_Associations || [];
  },



  getIndustryOccupations: () => {
    const data = DATA.Salaries || [];
    return data.map(r => {
      // Find keys robustly as they may contain \n or \r\n
      const wageKey = Object.keys(r).find(k => k.includes('Median Hourly'));
      const shareKey = Object.keys(r).find(k => k.includes('% of Jobs'));
      const eduKey = Object.keys(r).find(k => k.includes('Entry Education'));
      
      const wageRaw = wageKey ? r[wageKey] : null;
      const wage = (wageRaw !== null && wageRaw !== undefined) ? Number(String(wageRaw).replace(/[$,\s]/g, '')) : null;
      
      return {
        description: r.Description,
        share: shareKey ? Number(r[shareKey]) : 0,
        education: eduKey ? r[eduKey] : 'Unknown',
        wage: isNaN(wage) ? null : wage
      };
    });
  },

  getOperationSizes: () => {
    const data = DATA.Op_Size || [];
    return data.map(r => ({
      Type: r.Type,
      Size: r['Size range'],
      Count: r['Number of Operations']
    }));
  },

  getDownstreamData: () => {
    const data = DATA.Downstream || [];
    return data.map(r => ({
      year: Number(r.Year),
      asphalt_tons: r.Asphalt ? Number(r.Asphalt) : null,
      concrete_yd3: r.Concrete ? Number(r.Concrete) : null,
      readymix_yd3: r['Ready Mix'] ? Number(r['Ready Mix']) : null
    })).filter(r => Number.isFinite(r.year));
  },

  getDSPieData: () => {
    const dsPie = DATA.DS_Pie || [];
    const pctRow = dsPie.find(r => r.Year === 'Percentage');

    if (!pctRow) return { concrete: 52, asphalt: 48 };

    // Convert fractions to percentages
    const concrete = (pctRow.Agg_Conc || 0) * 100;
    const asphalt = (pctRow.Agg_Asp || 0) * 100;  // Use Agg_Asp (aggregates in asphalt)

    return { concrete, asphalt };
  },

  getRockpacTrustees: () => {
    return DATA.ROCKPACK_Trustees || [];
  },

  getLearningData: () => {
    return DATA.Learning || [];
  },

  // --- NEW: State & Local / Business Data ---
  getStateDOTBudget: () => {
    return DATA.StateDOT_Budget || [];
  },
  getStateDOTSpending: () => {
    return DATA.StateDOT_Spending || [];
  },
  getConstructionActivity: () => {
    return DATA.Construction_Activity || [];
  },

  // --- NEW: IIJA Data ---
  getIIJAFundingBreakdown: () => {
    return DATA.IIJA_Funding_Breakdown || [];
  },
  getIIJASurfaceBreakdown: () => {
    return DATA.IIJA_Surface_Breakdown || [];
  },
  getIIJAHighwayFunding: () => {
    return DATA.IIJA_Highway_Funding_Breakdown || [];
  },
  getIIJAFederalAid: () => {
    return DATA.IIJA_Federal_Aid_Highway_Progra || [];
  },
  getIIJAStateFormula: () => {
    return DATA.IIJA_State_Formula || [];
  },

  getImportsData: () => {
    return DATA.Imports || [];
  },

  getEndLifeData: () => {
    const data = DATA.End_Life || [];
    return data.map(r => ({
      name: r.site,
      category: r.category || '',
      state: r.state || '',
      description: r.end_use,
      former_use: r.former_use || '',
      lat: Number(r.lat),
      lng: Number(r.lng),
      highlight: r.highlight || '',
      link1: r.source_1 || '',
      link2: r.source_2 || '',
      image_url: r.image_url || ''
    }));
  },

  // --- PCR Data Endpoints ---
  getPCROverview: () => {
    const raw = DATA.PCR_Overview || [];
    const result = {};
    raw.forEach(r => {
      const keys = Object.keys(r);
      const field = r[keys[0]];
      const value = r[keys[1]] || '';
      if (field && field !== 'Field') result[field] = value;
    });
    return result;
  },
  getPCRTimeline: () => {
    const raw = DATA.PCR_Timeline || [];
    return raw.filter((r,i) => i > 0).map(r => {
      const k = Object.keys(r);
      return { date: r[k[0]], event: r[k[1]], description: r[k[2]] || '', category: r[k[3]] || '', status: r[k[4]] || '' };
    });
  },
  getPCRReviewPanel: () => {
    const raw = DATA.PCR_ReviewPanel || [];
    return raw.filter((r,i) => i > 0).map(r => {
      const k = Object.keys(r);
      return { name: r[k[0]], organization: r[k[1]] || '', location: r[k[2]] || '', email: r[k[3]] || '', role: r[k[4]] || '' };
    });
  },
  getPCRCommittee: () => {
    const raw = DATA.PCR_Committee || [];
    return raw.filter((r,i) => i > 0).map(r => {
      const k = Object.keys(r);
      return { name: r[k[0]], organization: r[k[1]] || '', category: r[k[2]] || '', role: r[k[3]] || '' };
    });
  },
  getPCRScopeCovered: () => {
    const raw = DATA.PCR_Scope_Covered || [];
    return raw.filter((r,i) => i > 0).map(r => {
      const k = Object.keys(r);
      return { type: r[k[0]], description: r[k[1]] || '', standards: r[k[2]] || '' };
    });
  },
  getPCRScopeExcluded: () => {
    const raw = DATA.PCR_Scope_Excluded || [];
    return raw.filter((r,i) => i > 0).map(r => {
      const k = Object.keys(r);
      return { type: r[k[0]], reason: r[k[1]] || '' };
    });
  },
  getPCRLifeCycleModules: () => {
    const raw = DATA.PCR_LifeCycleModules || [];
    return raw.filter((r,i) => i > 0).map(r => {
      const k = Object.keys(r);
      return { module: r[k[0]], stage: r[k[1]] || '', description: r[k[2]] || '', status: r[k[3]] || '' };
    });
  },
  getPCRImpactCategories: () => {
    const raw = DATA.PCR_ImpactCategories || [];
    return raw.filter((r,i) => i > 0).map(r => {
      const k = Object.keys(r);
      return { indicator: r[k[0]], unit: r[k[1]] || '', description: r[k[2]] || '', method: r[k[3]] || '' };
    });
  },
  getPCRKeyRequirements: () => {
    const raw = DATA.PCR_KeyRequirements || [];
    return raw.filter((r,i) => i > 0).map(r => {
      const k = Object.keys(r);
      return { requirement: r[k[0]], detail: r[k[1]] || '' };
    });
  },
  getPCRCarbonation: () => {
    const raw = DATA.PCR_Carbonation || [];
    return raw.filter((r,i) => i > 0).map(r => {
      const k = Object.keys(r);
      return { method: r[k[0]], name: r[k[1]] || '', complexity: r[k[2]] || '', description: r[k[3]] || '', dataReq: r[k[4]] || '' };
    });
  },
  getPCRCommitteeBalance: () => {
    const raw = DATA.PCR_CommitteeBalance || [];
    return raw.filter((r,i) => i > 0).map(r => {
      const k = Object.keys(r);
      return { category: r[k[0]], target: r[k[1]] || 0, notes: r[k[2]] || '' };
    });
  },
  getPCRUrl: () => {
    const raw = DATA.PCR_URL || [];
    return raw.length > 0 ? raw[0]['File Address'] || '' : '';
  },

  getRankingAllStates: () => {
    const stateData = DATA.State_Data || [];
    const year = 2023;
    const rankingData = [];

    stateData.forEach(row => {
      if (row.Year === year &&
        (row.Commodity === "Sand and gravel" || row.Commodity === "Stone, crushed") &&
        row.State !== "United States") {
        rankingData.push({
          state: row.State,
          commodity: row.Commodity,
          production: Number(row.Quantity || 0),
          totalValue: Number(row['Total Value'] || 0),
          unitValue: Number(row['Unit Value'] || 0)
        });
      }
    });

    const allStates = {};
    rankingData.forEach(r => {
      if (!allStates[r.state]) {
        allStates[r.state] = { state: r.state, sand: 0, sand_value: 0, sand_unit: 0, stone: 0, stone_value: 0, stone_unit: 0 };
      }
      if (r.commodity === "Sand and gravel") {
        allStates[r.state].sand = r.production;
        allStates[r.state].sand_value = r.totalValue;
        allStates[r.state].sand_unit = r.unitValue;
      } else {
        allStates[r.state].stone = r.production;
        allStates[r.state].stone_value = r.totalValue;
        allStates[r.state].stone_unit = r.unitValue;
      }
    });

    return Object.values(allStates);
  },

  getProducersRanking: () => {
    const data = DATA.Ranking || [];
    return data.map(r => ({
      rank: r.Rank,
      company: r.Company
    }));
  },

  getAllProducers: () => {
    const data = DATA.Location || [];
    return data.map(r => ({
      quarry: r['Quarry NAME'],
      business: r['BUSINESS NAME'],
      product: r['PRIMARY Product'],
      address: r['Full address'],
      lat: Number(r.Lat),
      lng: Number(r.Long),
      state: r.State || '',
      county: r.County || '',
      district: r['Congressional District'] || ''
    })).filter(r => r.lat && r.lng);
  },

  getProducersByState: (args) => {
    const state = args[0];
    const location = DATA.Location || [];
    return location
      .filter(r => String(r.State || '').toLowerCase() === String(state || '').toLowerCase())
      .map(r => ({
        quarry: r['Quarry NAME'],
        business: r['BUSINESS NAME'],
        product: r['PRIMARY Product'],
        address: r['Full address'],
        lat: Number(r.Lat),
        lng: Number(r.Long),
        county: r.County || '',
        district: r['Congressional District'] || ''
      }));
  },

  getShippingData: (args) => {
    const state = args[0];
    const shipping = DATA.Shipping || [];
    const targetYears = ["2017", "2022"];
    const commodities = ["Natural sands", "Gravel and crushed stone (excludes dolomite and slate)"];

    const result = {};
    commodities.forEach(c => {
      result[c] = {};
      targetYears.forEach(y => result[c][y] = "NA");
    });

    shipping.forEach(row => {
      if (row.State === state) {
        const commodity = row.Commodity;
        const year = String(row.Year);
        const distance = row['Average distance per shipment (miles)'];
        if (commodities.includes(commodity) && targetYears.includes(year)) {
          result[commodity][year] = distance;
        }
      }
    });

    return result;
  },

  getMineAndEmployment: (args) => {
    const state = args[0];
    const mineData = DATA.Mine_Data || [];
    const empData = DATA.Employment_Data || [];

    let typeCounts = {};
    let operationCounts = {};

    mineData.forEach(row => {
      if (state === "United States" || row.State === state) {
        const mineType = row['Type of Mine'];
        const opType = row['Type of Operation'];
        typeCounts[mineType] = (typeCounts[mineType] || 0) + 1;
        operationCounts[opType] = (operationCounts[opType] || 0) + 1;
      }
    });

    let employment = null;
    if (state === "United States") {
      employment = empData.reduce((sum, row) => sum + Number(row.Employment || 0), 0);
    } else {
      const empRow = empData.find(row => row.State === state);
      employment = empRow ? empRow.Employment : null;
    }

    return { typeCounts, operationCounts, employment };
  },

  getASCEReportCard: (args) => {
    const state = args[0];
    const asceData = DATA.ASCE || [];
    return asceData
      .filter(row => row.State === state)
      .map(row => ({
        year: row['Report Year'],
        overall: row['Overall Infrastrcture Score'],
        category: row['Infrastructure Category'],
        score: row['Rating Score'],
        average: row['National Average']
      }));
  },

  getNAPAData: (args) => {
    const state = args[0];
    const napaData = DATA.NAPA || [];
    return napaData.filter(row => String(row.State || '').trim() === String(state || '').trim());
  },

  getRockTypeData: () => {
    const data = DATA.Rock_Type || [];
    return data.map(r => ({
      type: r.Type,
      quarries: r.Quarries
    })).filter(r => r.type && r.quarries);
  },

  getCommodityProductionData: (args) => {
    const metric = args[0] || 'Production';
    const stateData = DATA.State_Data || [];
    const year = 2023;
    const result = [];

    stateData.forEach(row => {
      if (row.Year === year &&
        (row.Commodity === "Sand and gravel" || row.Commodity === "Stone, crushed") &&
        row.State !== "United States") {

        let value = null;
        if (metric === "Production") {
          value = cleanNumber(row.Quantity);
        } else if (metric === "Total Value") {
          value = cleanNumber(row['Total Value']);
        } else if (metric === "Unit Value") {
          value = cleanNumber(row['Unit Value']);
        }

        result.push({
          state: row.State,
          commodity: row.Commodity,
          value: value
        });
      }
    });

    return result;
  },

  getNationalDistanceData: () => {
    const shipping = DATA.Shipping || [];
    const allStates = [
      "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware",
      "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky",
      "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi",
      "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico",
      "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania",
      "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont",
      "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming"
    ];
    const commodities = ["Natural sands", "Gravel and crushed stone (excludes dolomite and slate)"];
    const year = 2022;
    const output = [];

    allStates.forEach(state => {
      commodities.forEach(comm => {
        const row = shipping.find(r =>
          r.State === state &&
          r.Commodity === comm &&
          Number(r.Year) === year
        );

        let distance = 0;
        if (row && row['Average distance per shipment (miles)'] !== "" &&
          !isNaN(Number(row['Average distance per shipment (miles)']))) {
          distance = Number(row['Average distance per shipment (miles)']);
        }

        const commodityName = comm === "Natural sands" ? "Sand and Gravel" : "Crushed Stone";
        output.push({ state, commodity: commodityName, year, distance });
      });
    });

    return output;
  },

  getPopulationRowsAll: () => {
    const popData = DATA.Pop || [];
    return popData.map(r => ({
      State: r.State || '',
      County: r.County || '',
      Pop_2024: r.Pop_2024 || '',
      Avg_Ann_Change: r.Avg_Ann_Change || ''
    }));
  },

  getCommodityDominance: (args) => {
    const metric = args[0] || 'Production';
    const stateData = DATA.State_Data || [];
    const year = 2023;
    const dominance = {};

    stateData.forEach(row => {
      if (row.Year === year &&
        (row.Commodity === "Sand and gravel" || row.Commodity === "Stone, crushed") &&
        row.State !== "United States") {
        if (!dominance[row.State]) dominance[row.State] = { sand: 0, stone: 0 };
        const metricValue = metric === "Production" ? row.Quantity : row[metric];
        if (row.Commodity === "Sand and gravel") {
          dominance[row.State].sand = Number(metricValue || 0);
        } else {
          dominance[row.State].stone = Number(metricValue || 0);
        }
      }
    });

    return Object.keys(dominance).map(state => ({
      state,
      dominance: dominance[state].stone > dominance[state].sand ? "CrushedStone" : "SandGravel",
      value: dominance[state].stone > dominance[state].sand ? 1 : 0,
      color: dominance[state].stone > dominance[state].sand ? "red" : "blue"
    }));
  },

  getMiningSchoolsData: () => {
    if (DATA.Mining_Schools && DATA.Mining_Schools.length > 0) {
      return DATA.Mining_Schools.map(row => ({
        school_name: row['School_Name'] || '',
        program: row['Program'] || '',
        note: row['Note'] || '',
        nssga_chapter: row['NSSGA_Student_Chapter'] || ''
      }));
    }
    return [];
  },

  getInternshipsData: () => {
    // If the local database has the Internship sheet, read directly from it
    if (DATA.Internship && DATA.Internship.length > 0) {
      return DATA.Internship.map(row => ({
        company: row['Company'] || '',
        title: row['Title'] || '',
        category: row['Category'] || 'General',
        period: row['Period'] || '',
        description: row['Description'] || '',
        about_company: row['About the Company'] || '',
        city: row['Town'] || '',
        state: row['State'] || '',
        lat: Number(row['Lat']) || 0,
        lng: Number(row['Long']) || 0,
        link: row['Application Link'] || ''
      }));
    }

    // Fallback if the sheet isn't created yet or is empty
    return [];
  },

  getRockpacTrustees: () => {
    if (DATA.ROCKPACK_Trustees && DATA.ROCKPACK_Trustees.length > 0) {
      return DATA.ROCKPACK_Trustees.map(row => ({
        name: row['Name'] || '',
        company: row['Company'] || '',
        logo: row['Logo'] || '',
        photo: row['Photo'] || ''
      }));
    }
    return [];
  },

  getLearningData: () => {
    if (DATA.Learning && DATA.Learning.length > 0) {
      return DATA.Learning.map(row => ({
        file_name: row['File_Name'] || '',
        file_type: row['File_Type'] || '',
        event_type: row['Event_Type'] || '',
        category: row['Category'] || '',
        year: row['Year'] ? String(row['Year']) : '',
        link: row['Link'] || ''
      }));
    }
    return [];
  },

  getSafetyAllFatalities: () => {
    return DATA['All_Fatalitits'] || DATA['All_Fatalities'] || [];
  },
  getSafety10YRFatalities: () => {
    return DATA['10YR_Fatalities'] || [];
  },

  // --- GARA Data Endpoints ---
  getGARAKeyCommittees: () => {
    const raw = DATA['Key_Committees'] || [];
    return raw;
  },
  getGARAApprProcess: () => {
    const raw = DATA['Appr_Appropriations_Process'] || [];
    if (!raw.length) return [];
    const hMap = raw[0];
    return raw.slice(1).map(r => { const o = {}; for(const k in hMap) o[hMap[k]] = r[k]; return o; });
  },
  getGARAApprTypes: () => {
    const raw = DATA['Appr_Types_of_Appropriations'] || [];
    if (!raw.length) return [];
    const hMap = raw[0];
    return raw.slice(1).map(r => { const o = {}; for(const k in hMap) o[hMap[k]] = r[k]; return o; });
  },
  getGARAApprMandatory: () => {
    const raw = DATA['Appr_Mandatory_vs_Discretionary'] || [];
    if (!raw.length) return [];
    const hMap = raw[0];
    return raw.slice(1).map(r => { const o = {}; for(const k in hMap) o[hMap[k]] = r[k]; return o; });
  },
  getGARAApprSubcommittees: () => {
    const raw = DATA['Appr_Subcommittees'] || [];
    if (!raw.length) return [];
    const hMap = raw[0];
    return raw.slice(1).map(r => { const o = {}; for(const k in hMap) o[hMap[k]] = r[k]; return o; });
  },
  getGARAAuthVsAppr: () => {
    const raw = DATA['AAuthorization_vs_Appropriation'] || [];
    if (!raw.length) return [];
    const hMap = raw[0];
    return raw.slice(1).map(r => { const o = {}; for(const k in hMap) o[hMap[k]] = r[k]; return o; });
  },
  getGARAApprTerminology: () => {
    const raw = DATA['Appr_Key_Terminology'] || [];
    if (!raw.length) return [];
    const hMap = raw[0];
    return raw.slice(1).map(r => { const o = {}; for(const k in hMap) o[hMap[k]] = r[k]; return o; });
  },
  getGARAApprTimeline: () => {
    const raw = DATA['Appr_Timeline'] || [];
    if (!raw.length) return [];
    const hMap = raw[0];
    return raw.slice(1).map(r => { const o = {}; for(const k in hMap) o[hMap[k]] = r[k]; return o; });
  },
  getGARAApprFiscal: () => {
    const raw = DATA['Appr_Fiscal_Landscape'] || [];
    if (!raw.length) return [];
    const hMap = raw[0];
    return raw.slice(1).map(r => { const o = {}; for(const k in hMap) o[hMap[k]] = r[k]; return o; });
  },
  getGARAApprLinks: () => {
    const raw = DATA['Appr_Committee_Links'] || [];
    if (!raw.length) return [];
    const hMap = raw[0];
    return raw.slice(1).map(r => { const o = {}; for(const k in hMap) o[hMap[k]] = r[k]; return o; });
  },
  getGARAShadowTravel: () => {
    return DATA['Staff_Travel'] || [];
  },
  getGARAShadowPhotos: () => {
    const raw = DATA['Staff_Photo'] || [];
    // Since sheet_to_json with default settings uses first row as headers, 
    // and Staff_Photo might not have headers, we might need to handle both cases.
    // However, if we look at the sample, the first row IS data.
    // If server.js loaded it with default sheet_to_json, it used row 1 as keys.
    const photos = {};
    if (raw.length > 0) {
        // Handle the case where row 1 was used as headers
        const firstRowKeys = Object.keys(raw[0]);
        if (firstRowKeys.length >= 2) {
            photos[firstRowKeys[0]] = raw[0][firstRowKeys[0]];
            photos[firstRowKeys[1]] = raw[0][firstRowKeys[1]]; // This is likely wrong if keys are the data
            // Actually, if row 1 is headers, then raw[0] is the second row.
            // Let's just re-read the sheet if possible or use a more robust way.
            // For now, let's assume raw is array of objects.
            raw.forEach(r => {
                const keys = Object.keys(r);
                if (keys.length >= 2) {
                    photos[r[keys[0]]] = r[keys[1]];
                }
                // Also add the "header" itself if it's data
                photos[keys[0]] = r[keys[0]]; // This is getting messy.
            });
        }
    }
    // Better way: search the DATA['Staff_Photo'] which is already an array of objects.
    // If the first row was data, the keys of the objects are that data.
    if (raw.length > 0) {
        const keys = Object.keys(raw[0]);
        // Add the "headers" themselves as the first entry
        photos[keys[0]] = keys[1];
        // Add all subsequent rows
        raw.forEach(r => {
            photos[r[keys[0]]] = r[keys[1]];
        });
    }
    return photos;
  }
};

// Generic API handler
app.post('/api/:func', (req, res) => {
  const funcName = req.params.func;
  const args = req.body.args || [];

  if (GENERATORS[funcName]) {
    try {
      const result = GENERATORS[funcName](args);
      res.json(result);
    } catch (err) {
      console.error(`Error in ${funcName}:`, err);
      res.status(500).json({ error: err.message });
    }
  } else {
    console.warn(`[RPC] No handler for ${funcName}, returning empty array`);
    res.json([]);
  }
});

app.listen(port, () => {
  console.log(`\n--- Local Dev Server Running ---`);
  console.log(`View Dashboard at: http://localhost:${port}`);
  console.log(`Using REAL DATA from State_Data.xlsx\n`);
});
