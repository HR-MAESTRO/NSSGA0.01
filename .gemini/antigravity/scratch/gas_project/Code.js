function doGet() {
    return HtmlService
        .createHtmlOutputFromFile('Index_original')
        .setTitle('Aggregates Dashboard');
}


function getStates() {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("State_Data");
    const data = sheet.getRange(2, 2, sheet.getLastRow() - 1, 1).getValues(); // column B = State
    const states = [...new Set(data.flat())].sort();
    return states;
}

function getDataForStateAndMetric(state, metric) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const mainSheet = ss.getSheetByName("State_Data");
    const rcaSheet = ss.getSheetByName("RCA");
    const rapSheet = ss.getSheetByName("RAP");

    const out = [];

    function cleanNumber(v) {
        if (v === undefined || v === null || v === "" || v === "--") return null;
        const n = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
        return isNaN(n) ? null : n;
    }

    // exact natural commodities
    const NAT_COMMS = new Set(["Sand and gravel", "Stone, crushed"]);

    if (mainSheet) {
        const data = mainSheet.getDataRange().getValues();
        const h = data[0];

        const iState = h.indexOf("State");
        const iYear = h.indexOf("Year");
        const iComm = h.indexOf("Commodity");
        const iQty = h.indexOf("Quantity");
        const iTot = h.indexOf("Total Value");
        const iUnit = h.indexOf("Unit Value");

        // ✅ de-dupe: only one record per (year, commodity)
        const seen = new Set(); // key = `${year}__${comm}`

        for (let r = 1; r < data.length; r++) {
            const row = data[r];
            if (String(row[iState]).trim() !== state) continue;

            const comm = String(row[iComm] || "").trim();
            if (!NAT_COMMS.has(comm)) continue;

            const year = parseInt(row[iYear], 10);
            if (!year) continue;

            const key = `${year}__${comm}`;
            if (seen.has(key)) continue;          // ← drop duplicates silently
            seen.add(key);

            let value = null;
            if (metric === "Production") value = cleanNumber(row[iQty]);
            else if (metric === "Total Value") value = cleanNumber(row[iTot]);
            else if (metric === "Unit Value") value = cleanNumber(row[iUnit]); // use sheet's unit value

            if (value !== null && isFinite(value)) {
                out.push({ year, commodity: comm, value });
            }
        }
    }

    // Recycled stays as-is (used by the recycled chart only)
    function readRecycleSheet(sheet, label) {
        if (!sheet) return;
        const data = sheet.getDataRange().getValues();
        const h = data[0];
        const iState = h.indexOf("State");
        const iYear = h.indexOf("Year");
        const iVal = (
            metric === "Production" ? h.indexOf("Quantity") :
                metric === "Total Value" ? h.indexOf("Total Value") :
                    h.indexOf("Unit Value")
        );

        for (let r = 1; r < data.length; r++) {
            const row = data[r];
            if (String(row[iState]).trim() !== state) continue;

            const year = parseInt(row[iYear], 10);
            if (!year) continue;

            const v = cleanNumber(row[iVal]);
            if (v === null) continue;

            out.push({ year, commodity: label, value: v }); // "RCA"/"RAP" (frontend ignores in natural chart)
        }
    }
    readRecycleSheet(rcaSheet, "RCA");
    readRecycleSheet(rapSheet, "RAP");

    return out;
}





function parseNumber(v) {
    if (v === undefined || v === null) return 0;
    if (typeof v === "number" && isFinite(v)) return v;
    const cleaned = String(v).replace(/[^0-9.\-]/g, "");
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
}



function getRankingAllStates(metric) {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("State_Data");
    const values = sheet.getDataRange().getValues();
    const headers = values[0];

    const stateIndex = headers.indexOf("State");
    const commodityIndex = headers.indexOf("Commodity");
    const yearIndex = headers.indexOf("Year");

    const prodIndex = headers.indexOf("Quantity");
    const valueIndex = headers.indexOf("Total Value");
    const unitIndex = headers.indexOf("Unit Value");

    const year = 2023;
    const rankingData = [];

    // Collect all rows for Sand & Gravel and Crushed Stone in 2023
    values.slice(1).forEach(row => {
        if (
            row[yearIndex] === year &&
            (row[commodityIndex] === "Sand and gravel" || row[commodityIndex] === "Stone, crushed") &&
            row[stateIndex] !== "United States"
        ) {
            rankingData.push({
                state: row[stateIndex],
                commodity: row[commodityIndex],
                production: Number(row[prodIndex] || 0),
                totalValue: Number(row[valueIndex] || 0),
                unitValue: Number(row[unitIndex] || 0)
            });
        }
    });

    const sand = rankingData
        .filter(r => r.commodity === "Sand and gravel")
        .map(r => ({
            state: r.state,
            sand: r.production,
            sand_value: r.totalValue,
            sand_unit: r.unitValue
        }));

    const stone = rankingData
        .filter(r => r.commodity === "Stone, crushed")
        .map(r => ({
            state: r.state,
            stone: r.production,
            stone_value: r.totalValue,
            stone_unit: r.unitValue
        }));

    const allStates = {};
    sand.forEach(s => {
        allStates[s.state] = {
            state: s.state,
            sand: s.sand,
            sand_value: s.sand_value,
            sand_unit: s.sand_unit,
            stone: 0,
            stone_value: 0,
            stone_unit: 0
        };
    });

    stone.forEach(s => {
        if (!allStates[s.state]) {
            allStates[s.state] = {
                state: s.state,
                sand: 0,
                sand_value: 0,
                sand_unit: 0,
                stone: s.stone,
                stone_value: s.stone_value,
                stone_unit: s.stone_unit
            };
        } else {
            allStates[s.state].stone = s.stone;
            allStates[s.state].stone_value = s.stone_value;
            allStates[s.state].stone_unit = s.stone_unit;
        }
    });

    return Object.values(allStates);
}



function getMineAndEmployment(state) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // --- Mine Data ---
    const mineSheet = ss.getSheetByName("Mine_Data");
    const mineValues = mineSheet.getDataRange().getValues();
    const mineHeaders = mineValues[0];
    const stateIndex = mineHeaders.indexOf("State");
    const typeIndex = mineHeaders.indexOf("Type of Mine");
    const operationIndex = mineHeaders.indexOf("Type of Operation");

    let typeCounts = {};
    let operationCounts = {};

    if (state === "United States") {
        mineValues.slice(1).forEach(row => {
            const mineType = row[typeIndex];
            const opType = row[operationIndex];
            typeCounts[mineType] = (typeCounts[mineType] || 0) + 1;
            operationCounts[opType] = (operationCounts[opType] || 0) + 1;
        });
    } else {
        mineValues.slice(1).forEach(row => {
            if (row[stateIndex] === state) {
                const mineType = row[typeIndex];
                const opType = row[operationIndex];
                typeCounts[mineType] = (typeCounts[mineType] || 0) + 1;
                operationCounts[opType] = (operationCounts[opType] || 0) + 1;
            }
        });
    }

    // --- Employment Data ---
    const empSheet = ss.getSheetByName("Employment_Data");
    const empValues = empSheet.getDataRange().getValues();
    const empHeaders = empValues[0];
    const empStateIndex = empHeaders.indexOf("State");
    const empIndex = empHeaders.indexOf("Employment");

    let employment = null;
    if (state === "United States") {
        employment = empValues.slice(1).reduce((sum, row) => sum + Number(row[empIndex] || 0), 0);
    } else {
        for (let row of empValues.slice(1)) {
            if (row[empStateIndex] === state) {
                employment = row[empIndex];
                break;
            }
        }
    }

    return { typeCounts, operationCounts, employment };
}

function getShippingData(state) {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Shipping");
    const data = sheet.getDataRange().getValues();

    const targetYears = ["2017", "2022"];
    const commodities = ["Natural sands", "Gravel and crushed stone (excludes dolomite and slate)"];

    const result = {};
    commodities.forEach(c => {
        result[c] = {};
        targetYears.forEach(y => {
            result[c][y] = "NA";
        });
    });

    const headers = data[0];
    const idxState = headers.indexOf("State");
    const idxCommodity = headers.indexOf("Commodity");
    const idxYear = headers.indexOf("Year");
    const idxDistance = headers.indexOf("Average distance per shipment (miles)");

    for (let i = 1; i < data.length; i++) {
        const row = data[i];
        if (row[idxState] === state) {
            const commodity = row[idxCommodity];
            const year = String(row[idxYear]);
            const distance = row[idxDistance];
            if (commodities.includes(commodity) && targetYears.includes(year)) {
                result[commodity][year] = distance;
            }
        }
    }

    return result;
}

function getCommodityDominance(metric) {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("State_Data");
    const values = sheet.getDataRange().getValues();
    const headers = values[0];

    const stateIndex = headers.indexOf("State");
    const commodityIndex = headers.indexOf("Commodity");
    const yearIndex = headers.indexOf("Year");
    const metricIndex = headers.indexOf(metric === "Production" ? "Quantity" : metric);

    const year = 2023;
    const dominance = {};

    values.slice(1).forEach(row => {
        if (
            row[yearIndex] === year &&
            (row[commodityIndex] === "Sand and gravel" || row[commodityIndex] === "Stone, crushed") &&
            row[stateIndex] !== "United States"
        ) {
            if (!dominance[row[stateIndex]]) dominance[row[stateIndex]] = { sand: 0, stone: 0 };
            if (row[commodityIndex] === "Sand and gravel") {
                dominance[row[stateIndex]].sand = Number(row[metricIndex] || 0);
            } else {
                dominance[row[stateIndex]].stone = Number(row[metricIndex] || 0);
            }
        }
    });

    const result = Object.keys(dominance).map(state => ({
        state, // ⚠️ check if your map frontend expects abbreviations here
        dominance: dominance[state].stone > dominance[state].sand ? "CrushedStone" : "SandGravel",
        value: dominance[state].stone > dominance[state].sand ? 1 : 0,
        color: dominance[state].stone > dominance[state].sand ? "red" : "blue"
    }));

    return result;
}

function getCommodityProductionData(metric) {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("State_Data");
    const values = sheet.getDataRange().getValues();
    const headers = values[0];

    const stateIndex = headers.indexOf("State");
    const commodityIndex = headers.indexOf("Commodity");
    const yearIndex = headers.indexOf("Year");

    let metricIndex;
    if (metric === "Production") {
        metricIndex = headers.indexOf("Quantity");
    } else if (metric === "Total Value") {
        metricIndex = headers.indexOf("Total Value");
    } else if (metric === "Unit Value") {
        metricIndex = headers.indexOf("Unit Value");
    } else {
        throw new Error("Unknown metric: " + metric);
    }

    const year = 2023;
    const result = [];

    values.slice(1).forEach(row => {
        if (
            row[yearIndex] === year &&
            (row[commodityIndex] === "Sand and gravel" || row[commodityIndex] === "Stone, crushed") &&
            row[stateIndex] !== "United States"
        ) {
            // Read raw metric value and coerce to number when possible.
            // If it can't be converted to a finite number, set to null (frontend will skip)
            const raw = row[metricIndex];
            const numeric = (raw === null || raw === undefined || raw === "") ? null : Number(raw);
            const value = (numeric === null || !isFinite(numeric)) ? null : numeric;

            result.push({
                state: row[stateIndex],        // return full state name (frontend will convert)
                commodity: row[commodityIndex],
                value: value
            });
        }
    });

    return result;
}


function getNationalDistanceData() {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Shipping");
    if (!sheet) {
        //Logger.log("ERROR: Sheet 'Shipping' not found!");
        return [];
    }

    const values = sheet.getDataRange().getValues();
    const headers = values.shift();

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

    const idxState = headers.indexOf("State");
    const idxCommodity = headers.indexOf("Commodity");
    const idxYear = headers.indexOf("Year");
    const idxDistance = headers.indexOf("Average distance per shipment (miles)");

    const output = [];

    allStates.forEach(state => {
        commodities.forEach(comm => {
            const row = values.find(r => r[idxState] === state && r[idxCommodity] === comm && Number(r[idxYear]) === year);
            let distance = 0;
            if (row && row[idxDistance] !== "" && !isNaN(Number(row[idxDistance]))) {
                distance = Number(row[idxDistance]);
            }
            // Normalize commodity names to match frontend filter
            const commodityName = comm === "Natural sands" ? "Sand and Gravel" : "Crushed Stone";
            output.push({ state, commodity: commodityName, year, distance });
        });
    });

    //Logger.log(JSON.stringify(output));
    return output;
}

function getProducersRanking() {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Ranking");
    const values = sheet.getDataRange().getValues();
    const headers = values.shift(); // remove header row

    const rankIdx = headers.indexOf("Rank");
    const companyIdx = headers.indexOf("Company");

    const result = values.map(row => ({
        rank: row[rankIdx],
        company: row[companyIdx],
    }));

    return result;
}

function getRockTypeData() {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Rock_Type");
    if (!sheet) return [];

    const data = sheet.getDataRange().getValues();
    const headers = data.shift();

    const typeIndex = headers.indexOf("Type");
    const quarryIndex = headers.indexOf("Quarries");

    return data
        .filter(r => r[typeIndex] && r[quarryIndex])
        .map(r => ({
            type: r[typeIndex],
            quarries: r[quarryIndex]
        }));
}

function getImportsData() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName("Imports");
    const values = sheet.getDataRange().getValues();
    const headers = values.shift();

    return values.map(row => ({
        Year: row[0],
        Quantity: row[1],
        "Total Value": row[2],
        "Unit Value": row[3]
    }));
}

function getASCEReportCard(state) {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("ASCE");
    if (!sheet) return [];

    const values = sheet.getDataRange().getValues();
    const headers = values[0];

    const stateIdx = headers.indexOf("State");
    const yearIdx = headers.indexOf("Report Year");
    const overallIdx = headers.indexOf("Overall Infrastrcture Score");
    const categoryIdx = headers.indexOf("Infrastructure Category");
    const ratingIdx = headers.indexOf("Rating Score");
    const avgIdx = headers.indexOf("National Average");

    const result = [];

    values.slice(1).forEach(row => {
        if (row[stateIdx] === state) {
            result.push({
                year: row[yearIdx],
                overall: row[overallIdx],
                category: row[categoryIdx],
                score: row[ratingIdx],
                average: row[avgIdx]
            });
        }
    });

    return result;
}

function getProducersByState(state) {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Location");
    const data = sheet.getDataRange().getValues();
    const headers = data.shift();

    const idxState = headers.indexOf("State");
    const idxQuarry = headers.indexOf("Quarry NAME");
    const idxBusiness = headers.indexOf("BUSINESS NAME");
    const idxProduct = headers.indexOf("PRIMARY Product");
    const idxAddress = headers.indexOf("Full address");
    const idxLat = headers.indexOf("Lat");
    const idxLon = headers.indexOf("Long");
    const idxCounty = headers.indexOf("County");
    const idxDistrict = headers.indexOf("Congressional District");

    return data
        .filter(r => String(r[idxState]).toLowerCase() === state.toLowerCase())
        .map(r => ({
            quarry: r[idxQuarry],
            business: r[idxBusiness],
            product: r[idxProduct],
            address: r[idxAddress],
            lat: Number(r[idxLat]),
            lng: Number(r[idxLon]),
            county: r[idxCounty] || "",
            district: r[idxDistrict] || ""
        }));
}


function getAllProducers() {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Location");
    const values = sheet.getDataRange().getValues();
    const headers = values.shift();

    const idxQuarry = headers.indexOf("Quarry NAME");
    const idxBusiness = headers.indexOf("BUSINESS NAME");
    const idxProduct = headers.indexOf("PRIMARY Product");
    const idxAddress = headers.indexOf("Full address");
    const idxLat = headers.indexOf("Lat");
    const idxLng = headers.indexOf("Long");

    return values
        .filter(r => r[idxQuarry] && r[idxBusiness] && r[idxLat] && r[idxLng])
        .map(r => ({
            quarry: r[idxQuarry],
            business: r[idxBusiness],
            product: r[idxProduct],
            address: r[idxAddress],
            lat: Number(r[idxLat]),
            lng: Number(r[idxLng])
        }));
}

function getNAPAData(state) {
    const ss = SpreadsheetApp.getActive();
    const sh = ss.getSheetByName('NAPA');
    if (!sh) return [];

    const rng = sh.getDataRange().getValues();
    if (rng.length < 2) return [];

    const headers = rng[0];
    const idx = {};
    headers.forEach((h, i) => idx[h] = i);

    // Required columns
    const required = [
        'State',
        'Year',
        'Reported Tons Accepted (M Tons)',
        'Estimated Tons Accepted (M Tons)',
        'Reported Tons Used in HMA/WMA (M Tons)',
        'Estimated Tons Used in HMA/WMA (M Tons)'
    ];
    for (const k of required) if (!(k in idx)) return [];

    const out = [];
    for (let r = 1; r < rng.length; r++) {
        const row = rng[r];
        if (!row[idx['State']] || String(row[idx['State']]).trim() !== String(state).trim()) continue;

        out.push({
            State: row[idx['State']],
            Year: row[idx['Year']],
            'Reported Tons Accepted (M Tons)': row[idx['Reported Tons Accepted (M Tons)']],
            'Estimated Tons Accepted (M Tons)': row[idx['Estimated Tons Accepted (M Tons)']],
            'Reported Tons Used in HMA/WMA (M Tons)': row[idx['Reported Tons Used in HMA/WMA (M Tons)']],
            'Estimated Tons Used in HMA/WMA (M Tons)': row[idx['Estimated Tons Used in HMA/WMA (M Tons)']]
        });
    }
    return out;
}

function getStateGDP(state) {
    const sh = SpreadsheetApp.getActive().getSheetByName('State_GDP');
    if (!sh) return [];
    const vals = sh.getDataRange().getValues();
    const h = vals.shift();
    const iYear = h.indexOf('Year');
    const iState = h.indexOf('State');
    const iVal = h.indexOf('Billions_USD');
    return vals
        .filter(r => String(r[iState]).trim() === String(state).trim())
        .map(r => ({ Year: Number(r[iYear]), State: r[iState], Billions_USD: Number(r[iVal]) }))
        .filter(r => Number.isFinite(r.Year) && Number.isFinite(r.Billions_USD));
}

/** United States time-series for Sand & Gravel + Crushed Stone (no recycled).
 *  Metric = "Production" | "Total Value" | "Unit Value"
 */
function getNationalSeries(metric) {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('State_Data');
    if (!sh) return [];
    const values = sh.getDataRange().getValues();
    const h = values[0];

    const iState = h.indexOf('State');
    const iYear = h.indexOf('Year');
    const iComm = h.indexOf('Commodity');

    const iVal = (
        metric === 'Production' ? h.indexOf('Quantity') :
            metric === 'Total Value' ? h.indexOf('Total Value') :
                h.indexOf('Unit Value')
    );

    const NAT_COMMS = new Set(['Sand and gravel', 'Stone, crushed']);
    const out = [];

    const seen = new Set(); // de-dupe by (year, commodity)
    for (let r = 1; r < values.length; r++) {
        const row = values[r];
        if (String(row[iState]) !== 'United States') continue;
        if (!NAT_COMMS.has(String(row[iComm] || '').trim())) continue;

        const year = parseInt(row[iYear], 10);
        if (!year) continue;

        const key = `${year}__${row[iComm]}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const raw = row[iVal];
        const num = (raw === '' || raw == null) ? null : Number(raw);
        if (num == null || !isFinite(num)) continue;

        out.push({ year, commodity: row[iComm], value: num });
    }
    return out;
}

/** US GDP sheet → [{year, gdp}]  (sheet: US_GDP, headers: Year | Billions_USD) */
function getUSGDP() {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('US_GDP');
    if (!sh) return [];
    const v = sh.getDataRange().getValues();
    const h = v.shift();
    const iYear = h.indexOf('Year');
    const iVal = h.indexOf('Billions_USD');
    const out = [];

    v.forEach(row => {
        const y = Number(row[iYear]);
        const n = Number(row[iVal]);
        if (Number.isFinite(y) && Number.isFinite(n)) out.push({ year: y, gdp: n });
    });
    return out;
}

/** ECO_Impact: Category | Aggregates Industry | Impact on Other Industries | Total Impact */
function getEcoImpact() {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('ECO_Impact');
    if (!sh) return [];
    const values = sh.getDataRange().getValues();
    const headers = values.shift();

    const idx = {};
    headers.forEach((h, i) => { idx[String(h).trim()] = i; });

    function num(v) {
        if (v === null || v === undefined) return null;
        // allow commas, $, B, % etc.
        const s = String(v).replace(/[,$%]/g, '').trim();
        const n = Number(s);
        return Number.isFinite(n) ? n : null;
    }

    return values
        .filter(r => r[idx['Category']])
        .map(r => ({
            category: String(r[idx['Category']]).trim(),
            agg: num(r[idx['Aggregates Industry']]),
            other: num(r[idx['Impact on Other Industries']]),
            total: num(r[idx['Total Impact']])
        }));
}

/** Market_Sectors: Sector | Share of Total Consumption (%) */
function getMarketSectors() {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Market_Sectors');
    if (!sh) return [];
    const values = sh.getDataRange().getValues();
    const headers = values.shift();

    const iSector = headers.indexOf('Sector');
    const iShare = headers.indexOf('Share of Total Consumption (%)');

    function pct(v) {
        if (v === null || v === undefined) return null;
        const s = String(v).replace(/[,%]/g, '').trim();
        const n = Number(s);
        return Number.isFinite(n) ? n : null;
    }

    return values
        .filter(r => r[iSector] && r[iShare] !== '')
        .map(r => ({ sector: String(r[iSector]).trim(), share: pct(r[iShare]) }));
}

/** 
 * Returns occupation data from the Salaries sheet for:
 * - Top 10 occupations by % of Jobs
 * - Entry Education Level breakdown
 * - Median Hourly Earnings
 */
function getIndustryOccupations() {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Salaries');
    if (!sh) return [];
    const v = sh.getDataRange().getValues();
    const h = v.shift();

    const iDesc = h.indexOf('Description');
    const iShare = h.indexOf('% of Jobs');
    const iEdu = h.indexOf('Entry Education Level');
    const iWage = h.findIndex(hh => String(hh).toLowerCase().includes('median hourly'));

    const cleanNum = val => {
        if (val == null || val === '') return null;
        const n = Number(String(val).replace(/[,$%]/g, ''));
        return isNaN(n) ? null : n;
    };

    const out = v.map(r => ({
        description: String(r[iDesc] || '').trim(),
        share: cleanNum(r[iShare]),
        education: String(r[iEdu] || '').trim(),
        wage: cleanNum(r[iWage])
    })).filter(r => r.description && r.share != null);

    return out;
}
/** County snapshot by county for a given state/metric/year.
 *  metric: "Production" | "Permit Acres" | "Site Count"
 *  year: number (default 2024)
 *  Returns: [{ county, value }]
 */
function getCountyYearSnapshot(state, metric, year) {
    year = Number(year || 2024);
    state = String(state || "").trim();

    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('County');
    if (!sh) return [];
    const v = sh.getDataRange().getValues();
    const h = v.shift();

    const idx = {
        State: h.indexOf('State'),
        County: h.indexOf('County'),
        Year: h.indexOf('Year'),
        Production: h.indexOf('Production (Total Tons)'),
        PermitAcres: h.indexOf('Permit Acres')
    };
    if (Object.values(idx).some(i => i < 0)) return [];

    // Optional identifiers for true site counting
    const iSiteId = h.findIndex(x => String(x).trim().toLowerCase() === 'siteid' || String(x).trim().toLowerCase() === 'facility id');
    const iName = h.findIndex(x => /facility|mine|site name/i.test(String(x)));

    // Cleaner for numeric-like cells
    const num = (val) => {
        if (val === '' || val == null) return null;
        const n = Number(String(val).replace(/[^0-9.\-]/g, ''));
        return Number.isFinite(n) ? n : null;
    };

    const key = (metric === 'Permit Acres') ? 'PermitAcres' :
        (metric === 'Site Count') ? 'Sites' :
            'Production';

    // Aggregate by county
    const byCounty = new Map(); // county -> sum/count
    const perCountySets = new Map(); // county -> Set of IDs or names for site counting

    for (const r of v) {
        if (String(r[idx.State]).trim() !== state) continue;
        if (Number(r[idx.Year]) !== year) continue;

        const county = String(r[idx.County] || '').trim();
        if (!county) continue;

        if (key === 'Sites') {
            // Build distinct sets by county
            if (!perCountySets.has(county)) perCountySets.set(county, new Set());
            const set = perCountySets.get(county);

            if (iSiteId >= 0 && r[iSiteId]) {
                set.add(String(r[iSiteId]).trim());
            } else if (iName >= 0 && r[iName]) {
                set.add(String(r[iName]).trim());
            } else {
                // Fallback: count rows with positive Production as a proxy for a site record
                const p = num(r[idx.Production]);
                if (p != null && p > 0) set.add(`row_${set.size + 1}`);
            }
        } else {
            const valRaw = (key === 'PermitAcres') ? r[idx.PermitAcres] : r[idx.Production];
            const val = num(valRaw);
            if (val == null) continue;
            byCounty.set(county, (byCounty.get(county) || 0) + val);
        }
    }

    if (key === 'Sites') {
        // Convert sets to counts
        for (const [county, set] of perCountySets.entries()) {
            byCounty.set(county, set.size);
        }
    }

    return Array.from(byCounty, ([county, value]) => ({ county, value }));
}


/** County time-series for a single county/state/metric across all years.
 *  metric: "Production" | "Permit Acres" | "Site Count"
 *  Returns: [{ year, value }] (sorted by year asc)
 */
function getCountySeries(state, county, metric) {
    state = String(state || "").trim();
    county = String(county || "").trim();

    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('County');
    if (!sh) return [];
    const v = sh.getDataRange().getValues();
    const h = v.shift();

    const idx = {
        State: h.indexOf('State'),
        County: h.indexOf('County'),
        Year: h.indexOf('Year'),
        Production: h.indexOf('Production (Total Tons)'),
        PermitAcres: h.indexOf('Permit Acres')
    };
    if (Object.values(idx).some(i => i < 0)) return [];

    const iSiteId = h.findIndex(x => String(x).trim().toLowerCase() === 'siteid' || String(x).trim().toLowerCase() === 'facility id');
    const iName = h.findIndex(x => /facility|mine|site name/i.test(String(x)));

    const num = (val) => {
        if (val === '' || val == null) return null;
        const n = Number(String(val).replace(/[^0-9.\-]/g, ''));
        return Number.isFinite(n) ? n : null;
    };

    const key = (metric === 'Permit Acres') ? 'PermitAcres' :
        (metric === 'Site Count') ? 'Sites' :
            'Production';

    const byYear = new Map(); // year -> sum/count
    const byYearSets = new Map(); // for Sites metric: year -> Set of IDs/names

    for (const r of v) {
        if (String(r[idx.State]).trim() !== state) continue;
        if (String(r[idx.County]).trim().toLowerCase() !== county.toLowerCase()) continue;

        const y = Number(r[idx.Year]);
        if (!Number.isFinite(y)) continue;

        if (key === 'Sites') {
            if (!byYearSets.has(y)) byYearSets.set(y, new Set());
            const set = byYearSets.get(y);
            if (iSiteId >= 0 && r[iSiteId]) {
                set.add(String(r[iSiteId]).trim());
            } else if (iName >= 0 && r[iName]) {
                set.add(String(r[iName]).trim());
            } else {
                const p = num(r[idx.Production]);
                if (p != null && p > 0) set.add(`row_${set.size + 1}`);
            }
        } else {
            const valRaw = (key === 'PermitAcres') ? r[idx.PermitAcres] : r[idx.Production];
            const val = num(valRaw);
            if (val == null) continue;
            byYear.set(y, (byYear.get(y) || 0) + val);
        }
    }

    if (key === 'Sites') {
        for (const [y, set] of byYearSets.entries()) {
            byYear.set(y, set.size);
        }
    }

    return Array.from(byYear, ([year, value]) => ({ year, value }))
        .sort((a, b) => a.year - b.year);
}


/** Returns all rows for a given state (unchanged shape),
 *  but with stricter parsing for Year and numeric cells.
 */
function getCountyRows(state) {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('County');
    if (!sh) return [];
    const values = sh.getDataRange().getValues();
    const h = values.shift();

    const idx = {
        State: h.indexOf('State'),
        County: h.indexOf('County'),
        Year: h.indexOf('Year'),
        Production: h.indexOf('Production (Total Tons)'),
        PermitAcres: h.indexOf('Permit Acres'),
        Employees: h.indexOf('Number of Employees')
    };

    // If required headers are missing, bail out cleanly
    if (idx.State < 0 || idx.County < 0 || idx.Year < 0) return [];

    const want = String(state || '').trim().toLowerCase();

    return values
        .filter(r => String(r[idx.State] || '').trim().toLowerCase() === want)
        .map(r => ({
            State: r[idx.State],
            County: r[idx.County],
            Year: Number(r[idx.Year]),
            'Production (Total Tons)': idx.Production >= 0 ? r[idx.Production] : null,
            'Permit Acres': idx.PermitAcres >= 0 ? r[idx.PermitAcres] : null,
            'Number of Employees': idx.Employees >= 0 ? r[idx.Employees] : null
        }));
}

function getDownstreamData() {
    const sh = SpreadsheetApp.getActive().getSheetByName('Downstream');
    if (!sh) return [];
    const vals = sh.getDataRange().getValues();
    const h = vals.shift();

    const idx = {
        Year: h.indexOf('Year'),
        Asphalt: h.indexOf('Asphalt'),
        Concrete: h.indexOf('Concrete'),
        ReadyMix: h.indexOf('Ready Mix')
    };
    if (idx.Year < 0) return [];

    function num(v) {
        if (v == null || v === '') return null;
        const n = Number(String(v).replace(/[^0-9.\-]/g, ''));
        return Number.isFinite(n) ? n : null;
    }

    return vals.map(r => ({
        year: Number(r[idx.Year]),
        asphalt_tons: idx.Asphalt >= 0 ? num(r[idx.Asphalt]) : null,
        concrete_yd3: idx.Concrete >= 0 ? num(r[idx.Concrete]) : null,
        readymix_yd3: idx.ReadyMix >= 0 ? num(r[idx.ReadyMix]) : null
    })).filter(x => Number.isFinite(x.year));
}

function getDSPieData() {
    const sh = SpreadsheetApp.getActive().getSheetByName('DS_Pie');
    if (!sh) return { concrete: null, asphalt: null };

    function num(v) {
        if (v == null || v === '') return null;
        const n = Number(String(v).replace(/[^0-9.\-eE]/g, ''));
        return Number.isFinite(n) ? n : null;
    }

    const concreteRaw = num(sh.getRange('C6').getValue());
    const asphaltRaw = num(sh.getRange('F6').getValue());

    // Convert fractions (e.g., 0.52) to percentages (52)
    const concrete = (concreteRaw ?? 0) * 100;
    const asphalt = (asphaltRaw ?? 0) * 100;

    return { concrete, asphalt };
}

function getPopulationRows(state) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName('Pop');
    if (!sh) return [];

    const v = sh.getDataRange().getValues();
    const h = v.shift();
    const idx = {
        State: h.indexOf('State'),
        County: h.indexOf('County'),
        Pop2024: h.indexOf('Pop_2024'),
        AvgChange: h.indexOf('Avg_Ann_Change')
    };
    if (Object.values(idx).some(i => i < 0)) return [];

    const want = String(state || '').trim().toLowerCase();
    let statewide = null;
    const out = [];

    v.forEach(r => {
        if (String(r[idx.State] || '').trim().toLowerCase() !== want) return;

        const county = String(r[idx.County] || '').trim();
        const popRaw = r[idx.Pop2024];
        const changeRaw = r[idx.AvgChange];

        // Parse numbers safely
        const pop = Number(String(popRaw).replace(/[^0-9.\-]/g, '')) || 0;

        // Handle “0.52%”, “-1.2%”, or even “0.005”
        let pct = String(changeRaw || '').trim();
        if (pct.endsWith('%')) pct = pct.slice(0, -1);
        const frac = Number(pct) / 100; // convert to fraction (e.g. 0.0052)

        if (county) {
            out.push({
                State: r[idx.State],
                County: county,
                Pop_2024: pop,
                Avg_Ann_Change: frac
            });
        } else {
            statewide = { State: r[idx.State], County: '', Pop_2024: pop, Avg_Ann_Change: frac };
        }
    });

    if (statewide) out.push(statewide);
    return out;
}

/** Reads Op_Size and returns rows as {Type, Size, Count}. */
function getOperationSizes() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName('Op_Size');
    if (!sh) return [];

    const v = sh.getDataRange().getValues();
    const h = v.shift().map(String);
    const idx = {
        Size: h.indexOf('Size range'),
        Type: h.indexOf('Type'),
        Count: h.indexOf('Number of Operations'),
    };
    if (Object.values(idx).some(i => i < 0)) return [];

    const out = [];
    v.forEach(r => {
        const type = String(r[idx.Type] || '').trim();
        const size = String(r[idx.Size] || '').trim();
        const count = Number(String(r[idx.Count] || '').replace(/[^0-9.\-]/g, ''));
        if (type && size && Number.isFinite(count)) {
            out.push({ Type: type, Size: size, Count: count });
        }
    });
    return out;
}
/** Pop sheet -> one row per state where County is blank. Returns [{State, Pop_2024}] */
function getStatePops2024() {
    const sh = SpreadsheetApp.getActive().getSheetByName('Pop');
    if (!sh) return [];
    const rows = sh.getDataRange().getValues();
    const hdr = rows.shift().map(String);
    const c = {
        State: hdr.indexOf('State'),
        County: hdr.indexOf('County'),
        Pop: hdr.indexOf('Pop_2024')
    };
    if (Object.values(c).some(i => i < 0)) return [];

    const out = [];
    rows.forEach(r => {
        const county = String(r[c.County] ?? '').trim();
        if (county) return;                 // only statewide rows
        const st = String(r[c.State] ?? '').trim();
        const pop = Number(String(r[c.Pop] ?? '').replace(/[^0-9.\-]/g, ''));
        if (st && Number.isFinite(pop)) out.push({ State: st, Pop_2024: pop });
    });
    return out;
}

/** State_GDP sheet -> Year == 2024. Returns [{State, Billions_USD}] */
function getStateGDP2024() {
    const sh = SpreadsheetApp.getActive().getSheetByName('State_GDP');
    if (!sh) return [];
    const rows = sh.getDataRange().getValues();
    const hdr = rows.shift().map(String);
    const c = {
        Year: hdr.indexOf('Year'),
        State: hdr.indexOf('State'),
        Val: hdr.indexOf('Billions_USD')
    };
    if (Object.values(c).some(i => i < 0)) return [];

    const out = [];
    rows.forEach(r => {
        const y = Number(r[c.Year]);
        if (y !== 2024) return;
        const st = String(r[c.State] ?? '').trim();
        const v = Number(String(r[c.Val] ?? '').replace(/[^0-9.\-]/g, ''));
        if (st && Number.isFinite(v)) out.push({ State: st, Billions_USD: v });
    });
    return out;
}

/** Mine_Data -> count rows by State and Type of Operation. 
 *  Returns [{State, Type, Count}] where Type is one of "Crushed Stone", "Sand and gravel", and "Total"
 */
function getOperationCountsByState() {
    const sh = SpreadsheetApp.getActive().getSheetByName('Mine_Data');
    if (!sh) return [];
    const rows = sh.getDataRange().getValues();
    const hdr = rows.shift().map(String);
    const c = {
        State: hdr.indexOf('State'),
        Type: hdr.indexOf('Type of Operation')
    };
    if (Object.values(c).some(i => i < 0)) return [];

    const wanted = new Set(['Crushed Stone', 'Sand and gravel']);
    const map = {}; // map[state] = { "Crushed Stone": n, "Sand and gravel": n }
    rows.forEach(r => {
        const st = String(r[c.State] ?? '').trim();
        const t = String(r[c.Type] ?? '').trim();
        if (!st || !wanted.has(t)) return;
        map[st] = map[st] || { 'Crushed Stone': 0, 'Sand and gravel': 0 };
        map[st][t] += 1;
    });

    const out = [];
    Object.keys(map).forEach(st => {
        const cs = map[st]['Crushed Stone'] || 0;
        const sg = map[st]['Sand and gravel'] || 0;
        const tot = cs + sg;
        out.push({ State: st, Type: 'Crushed Stone', Count: cs });
        out.push({ State: st, Type: 'Sand and gravel', Count: sg });
        out.push({ State: st, Type: 'Total', Count: tot });
    });
    return out;
}

/** Returns every row from Pop sheet: State, County, Pop_2024, Avg_Ann_Change */
function getPopulationRowsAll() {
    const sh = SpreadsheetApp.getActive().getSheetByName('Pop');
    if (!sh) return [];
    const values = sh.getDataRange().getValues();
    const header = values.shift();
    const col = {};
    header.forEach((h, i) => col[String(h).trim()] = i);

    const out = [];
    values.forEach(r => {
        out.push({
            State: r[col.State] || '',
            County: r[col.County] || '',
            Pop_2024: r[col.Pop_2024] || '',
            Avg_Ann_Change: r[col.Avg_Ann_Change] || ''  // may be "0.52%" or 0.0052
        });
    });
    return out;
}


function getEndLifeData() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName("End_Life");
    if (!sheet) return [];

    const data = sheet.getDataRange().getValues();
    const headers = data.shift();

    const idx = {};
    headers.forEach((h, i) => idx[String(h).trim()] = i);

    return data.map(row => ({
        name: row[idx['site']],
        category: row[idx['category']] || '',
        state: row[idx['state']] || '',
        description: row[idx['end_use']],
        former_use: row[idx['former_use']] || '',
        lat: Number(row[idx['lat']]),
        lng: Number(row[idx['lng']]),
        highlight: row[idx['highlight']] || '',
        link1: row[idx['source_1']] || '',
        link2: row[idx['source_2']] || '',
        image_url: row[idx['image_url']] || ''
    }));
}

function getInternshipsData() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName("Internship");
    
    // Fallback if sheet doesn't exist yet
    if (!sheet) {
        console.warn("Internship sheet not found.");
        return [];
    }

    const data = sheet.getDataRange().getValues();
    const headers = data.shift();
    const idx = {};
    headers.forEach((h, i) => idx[String(h).trim()] = i);

    return data.map(row => ({
        company: row[idx['Company']] || '',
        title: row[idx['Title']] || '',
        category: row[idx['Category']] || 'General',
        period: row[idx['Period']] || '',
        description: row[idx['Description']] || '',
        about_company: row[idx['About the Company']] || '',
        city: row[idx['Town']] || '',
        state: row[idx['State']] || '',
        lat: Number(row[idx['Lat']]) || 0,
        lng: Number(row[idx['Long']]) || 0,
        link: row[idx['Application Link']] || ''
    }));
}

// ==========================================
// GARA Data Endpoints (For App/Dashboard)
// ==========================================
function getGARAKeyCommittees() {
    return _garaQuickSheetData('Key_Committees');
}
function getGARAApprProcess() {
    return _garaQuickSheetObjs('Appr_Appropriations_Process');
}
function getGARAApprTypes() {
    return _garaQuickSheetObjs('Appr_Types_of_Appropriations');
}
function getGARAApprMandatory() {
    return _garaQuickSheetObjs('Appr_Mandatory_vs_Discretionary');
}
function getGARAApprSubcommittees() {
    return _garaQuickSheetObjs('Appr_Subcommittees');
}
function getGARAAuthVsAppr() {
    return _garaQuickSheetObjs('AAuthorization_vs_Appropriation');
}
function getGARAApprTerminology() {
    return _garaQuickSheetObjs('Appr_Key_Terminology');
}
function getGARAApprTimeline() {
    return _garaQuickSheetObjs('Appr_Timeline');
}
function getGARAApprFiscal() {
    return _garaQuickSheetObjs('Appr_Fiscal_Landscape');
}
function getGARAApprLinks() {
    return _garaQuickSheetObjs('Appr_Committee_Links');
}

// Helper to load sheets cleanly with column names array directly for the first API
function _garaQuickSheetData(sheetName) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) return [];
    
    // Create an array of arrays. The first row contains the real headers.
    const data = sheet.getDataRange().getValues();
    if(data.length < 2) return [];
    
    const headers = data[0];
    return data.slice(1).map(row => {
        const obj = {};
        headers.forEach((h, i) => { if(h) obj[h] = row[i]; });
        return obj;
    });
}

function _garaQuickSheetObjs(sheetName) {
    return _garaQuickSheetData(sheetName);
}

function getSafetyAllFatalities() {
    return _garaQuickSheetData('All_Fatalitits') || _garaQuickSheetData('All_Fatalities');
}

function getSafety10YRFatalities() {
    return _garaQuickSheetData('10YR_Fatalities');
}

// ==========================================
// NSSGA Travel Data Endpoints
// ==========================================
function getGARAShadowTravel() {
    return _garaQuickSheetData('Staff_Travel');
}

function getGARAShadowPhotos() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Staff_Photo');
    if (!sheet) return {};
    const data = sheet.getDataRange().getValues();
    const photos = {};
    data.forEach(row => {
        if (row[0] && row[1]) {
            photos[String(row[0]).trim()] = String(row[1]).trim();
        }
    });
    return photos;
}