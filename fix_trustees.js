const fs = require('fs');

let h = fs.readFileSync('Index_original.html', 'utf8');

// ── Fix 1: Replace the broken imgWrap.innerHTML line with DOM-based approach ──
// The issue is deeply nested quote escaping in the inline onerror handler
const badImgLine = `imgWrap.innerHTML = '<img src="' + t.photo + '" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentNode.innerHTML=\\'<div style=\\"width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:32px;color:#aaa;\\">&#128100;</div>\\'">';`;
const goodImgLines = `var _tImg = document.createElement('img');
          _tImg.src = t.photo;
          _tImg.style.width = '100%';
          _tImg.style.height = '100%';
          _tImg.style.objectFit = 'cover';
          _tImg.onerror = function() {
            var ph = document.createElement('div');
            ph.style.cssText = 'width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:32px;color:#aaa;';
            ph.textContent = '\\u{1F464}';
            this.parentNode.replaceChild(ph, this);
          };
          imgWrap.appendChild(_tImg);`;

if (h.includes(badImgLine)) {
  h = h.replace(badImgLine, goodImgLines);
  console.log('Fix 1: Replaced broken imgWrap innerHTML');
} else {
  // Try to find and replace whatever is there by regex
  const re = /var _img = document\.createElement\('img'\)[\s\S]*?imgWrap\.appendChild\(_img\);/;
  if (re.test(h)) {
    h = h.replace(re, goodImgLines);
    console.log('Fix 1: Replaced _img block by regex');
  } else {
    const re2 = /imgWrap\.innerHTML = '[\s\S]*?onerror[\s\S]*?>';/;
    if (re2.test(h)) {
      h = h.replace(re2, goodImgLines);
      console.log('Fix 1: Replaced imgWrap.innerHTML by regex');
    } else {
      console.error('Fix 1 FAILED: could not find target');
    }
  }
}

// ── Fix 2: Replace broken companyWrap logo onerror inline ──
const badLogoLine = `companyWrap.innerHTML += '<img src="' + t.logo + '" style="max-height:36px;max-width:120px;object-fit:contain;" onerror="this.style.display='none'">';`;
const goodLogoLines = `var _lImg = document.createElement('img');
        _lImg.src = t.logo;
        _lImg.style.maxHeight = '36px';
        _lImg.style.maxWidth = '120px';
        _lImg.style.objectFit = 'contain';
        _lImg.onerror = function() { this.style.display = 'none'; };
        companyWrap.insertBefore(_lImg, companyWrap.firstChild);`;

if (h.includes(badLogoLine)) {
  h = h.replace(badLogoLine, goodLogoLines);
  console.log('Fix 2: Replaced broken companyWrap logo');
} else {
  const re3 = /companyWrap\.innerHTML \+= '[\s\S]*?onerror[\s\S]*?>';/;
  if (re3.test(h)) {
    h = h.replace(re3, goodLogoLines);
    console.log('Fix 2: Replaced companyWrap logo by regex');
  } else {
    console.error('Fix 2 FAILED: could not find target');
  }
}

// ── Fix 3: Fix the doubled display style on trustees_grid div ──
h = h.replace(
  'style="display:none; display:grid;',
  'style="display:grid;'
);
console.log('Fix 3: Fixed doubled display style');

fs.writeFileSync('Index_original.html', h);
console.log('Done! Index_original.html saved.');
