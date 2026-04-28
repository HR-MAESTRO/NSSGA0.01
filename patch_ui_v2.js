const fs = require('fs');
let h = fs.readFileSync('Index_original.html', 'utf8');

// 1. Fix EOL CSS
const oldCss = `.eol-site-img-container {
        flex: 0 0 250px;
      }
      .eol-site-img-container img {
        width: 100%;
        border-radius: 6px;
        object-fit: cover;
        box-shadow: 0 2px 6px rgba(0,0,0,0.1);
      }`;

const newCss = `.eol-site-img-container {
        flex: 0 0 250px;
        height: 160px;
        background: #f0f0f0;
        border-radius: 6px;
        overflow: hidden;
      }
      .eol-site-img-container img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        box-shadow: 0 2px 6px rgba(0,0,0,0.1);
      }`;

if (h.includes(oldCss)) {
  h = h.replace(oldCss, newCss);
  console.log('Fixed EOL CSS');
} else {
  // Try with flexible whitespace
  const re = /\.eol-site-img-container\s*{\s*flex:\s*0\s*0\s*250px;\s*}\s*\.eol-site-img-container\s*img\s*{\s*width:\s*100%;\s*border-radius:\s*6px;\s*object-fit:\s*cover;\s*box-shadow:\s*0\s*2px\s*6px\s*rgba\(0,0,0,0\.1\);\s*}/;
  h = h.replace(re, newCss);
  console.log('Fixed EOL CSS (regex)');
}

// 2. Fix EOL image src with onerror
const oldImg = `cardHtml += '<div class="eol-site-img-container"><img src="' + imgSrc + '" alt="' + site.name + '"></div>';`;
const newImg = `cardHtml += '<div class="eol-site-img-container"><img src="' + imgSrc + '" alt="' + site.name + '" onerror="this.src=\'https://via.placeholder.com/250x150?text=Photo+Unavailable\'"></div>';`;

if (h.includes(oldImg)) {
  h = h.replace(oldImg, newImg);
  console.log('Fixed EOL site card image');
}

// 3. Add Webinar Video Preview
const oldWebinar = `var meta = [r.event_type, r.file_type, r.year].filter(Boolean).join(' &bull; ');
            info.innerHTML = '<div style="font-weight:600;font-size:14px;color:#222;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+title+'</div>'
              +'<div style="font-size:12px;color:#777;margin-top:2px;">'+meta+'</div>';`;

const newWebinar = `var meta = [r.event_type, r.file_type, r.year].filter(Boolean).join(' &bull; ');
            
            var previewHtml = '';
            if ((r.file_type === 'Video' || r.file_type === 'Recording') && r.link) {
                previewHtml = '<div style="margin-top:10px;width:100%;max-width:320px;height:180px;background:#1a1a2e;border-radius:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-size:12px;cursor:pointer;position:relative;overflow:hidden;border:1px solid #333;" onclick="window.open(\\\\''+r.link+'\\\\', \\\\'_blank\\\\')">'
                    +'<div style="font-size:40px;margin-bottom:8px;opacity:0.9;">&#9654;</div>'
                    +'<div style="font-weight:600;">Video Preview Unavailable</div>'
                    +'<div style="font-size:10px;margin-top:4px;opacity:0.7;">(SharePoint / Restricted Access)</div>'
                    +'<div style="position:absolute;bottom:0;left:0;right:0;background:rgba(0,0,0,0.6);padding:6px 10px;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+title+'</div>'
                    +'</div>';
            }

            info.innerHTML = '<div style="font-weight:600;font-size:14px;color:#222;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+title+'</div>'
              +'<div style="font-size:12px;color:#777;margin-top:2px;">'+meta+'</div>'
              + previewHtml;`;

if (h.includes(oldWebinar)) {
  h = h.replace(oldWebinar, newWebinar);
  console.log('Added Webinar video preview');
}

fs.writeFileSync('Index_original.html', h);
console.log('Done.');
