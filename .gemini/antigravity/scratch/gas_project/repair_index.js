const fs = require('fs');
let lines = fs.readFileSync('Index_original.html', 'utf8').split('\n');

// The mangled area starts around line 3641
// Let's find the exact markers to be safe
let startIndex = lines.findIndex(l => l.includes('mining_schools_emerging_list'));
if (startIndex !== -1) {
    // Restore Mining Schools
    lines[startIndex] = '        <div id="mining_schools_emerging_list" style="display: flex; flex-direction: column; gap: 12px;"></div>';
    lines[startIndex + 1] = '      </div>';
    lines[startIndex + 2] = '    </div>';
    lines[startIndex + 3] = '    <div style="height: 150px; width: 100%;"></div>';
    lines[startIndex + 4] = '  </div>';

    // Re-insert ROCKPAC Mission
    const rockpacMission = [
        '',
        '  <!-- ============== ROCKPAC MISSION TAB ============== -->',
        '  <div id="RockpacMissionTab" class="tabcontent">',
        '    <h2>ROCKPAC Mission</h2>',
        '    <div style="background: #fff; padding: 24px; border-radius: 8px; border: 1px solid #e0e0e0; box-shadow: 0 2px 8px rgba(0,0,0,0.05); margin-bottom: 24px;">',
        '      <p style="font-size: 16px; line-height: 1.6; color: #444; margin-top: 0;">',
        '        ROCKPAC is the only political action committee solely dedicated to advancing the aggregate industry’s priorities with federal candidates. It is registered with the Federal Election Commission and allows industry executives and employees of NSSGA to pool personal, voluntary financial contributions. These contributions are used to support candidates regardless of party affiliation, who are pro-business, pro-transportation and who understand the interests and concerns of the aggregates industry.',
        '      </p>',
        '    </div>'
    ];
    lines.splice(startIndex + 5, 0, ...rockpacMission);
}

fs.writeFileSync('Index_original.html', lines.join('\n'));
console.log('Repair complete');
