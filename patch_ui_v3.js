const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// Use a regex for the webinar info section to ignore indentation
const oldWebinarRe = /var\s+meta\s*=\s*\[r\.event_type,\s*r\.file_type,\s*r\.year\]\.filter\(Boolean\)\.join\('\s*&bull;\s*'\);\s*info\.innerHTML\s*=\s*'<div\s+style=\"font-weight:600;font-size:14px;color:#222;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;\">'\+title\+'<\/div>'\s*\+'<div\s+style=\"font-size:12px;color:#777;margin-top:2px;\">'\+meta\+'<\/div>';/;

const newWebinar = `var meta = [r.event_type, r.file_type, r.year].filter(Boolean).join(' &bull; ');
            
            var previewHtml = '';
            if ((r.file_type === 'Video' || r.file_type === 'Recording') && r.link) {
                previewHtml = '<div style="margin-top:10px;width:100%;max-width:320px;height:180px;background:#1a1a2e;border-radius:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-size:12px;cursor:pointer;position:relative;overflow:hidden;border:1px solid #333;" onclick="window.open(\\\\''+r.link+'\\\\', \\\\'_blank\\\\')">'
                    +'<div style="font-size:40px;margin-bottom:8px;opacity:0.9;">&#9654;</div>'
                    +'<div style="font-weight:600;">Video Preview Unavailable</div>'
                    +'<div style="font-size:10px;margin-top:4px;opacity:0.7;">(Sharepoint / Restricted Access)</div>'
                    +'<div style="position:absolute;bottom:0;left:0;right:0;background:rgba(0,0,0,0.6);padding:6px 10px;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+title+'</div>'
                    +'</div>';
            }

            info.innerHTML = '<div style="font-weight:600;font-size:14px;color:#222;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+title+'</div>'
              +'<div style="font-size:12px;color:#777;margin-top:2px;">'+meta+'</div>'
              + previewHtml;`;

if (oldWebinarRe.test(h)) {
  h = h.replace(oldWebinarRe, newWebinar);
  console.log('Added Webinar video preview');
} else {
  console.log('Failing to find webinar info section with regex');
}

fs.writeFileSync('Index_original.html', h);
console.log('Done.');
