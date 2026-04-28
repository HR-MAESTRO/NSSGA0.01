const fs = require('fs');
const path = require('path');

// Simple PDF text extraction - look for text between BT and ET operators
const pdfPath = path.join('C:\\Users\\HadiRashidi\\.gemini\\antigravity\\brain\\6a12887c-890c-432a-a5bc-0892370e3821\\.tempmediaStorage\\e1c305e713d2cfb0.pdf');

try {
    const pdfParse = require('pdf-parse');
    const dataBuffer = fs.readFileSync(pdfPath);
    pdfParse(dataBuffer).then(function(data) {
        // Write first 10000 chars to a text file for review
        fs.writeFileSync('pcr_text_extract.txt', data.text.substring(0, 15000));
        console.log('Pages:', data.numpages);
        console.log('Text length:', data.text.length);
        console.log('First 3000 chars:');
        console.log(data.text.substring(0, 3000));
    });
} catch(e) {
    console.log('pdf-parse not available, trying manual approach...');
    // Fallback: just read raw bytes and look for readable text
    const buf = fs.readFileSync(pdfPath);
    const raw = buf.toString('latin1');
    // Extract text between parentheses in PDF stream (very basic)
    const matches = raw.match(/\(([^)]+)\)/g);
    if (matches) {
        const text = matches.slice(0, 200).map(m => m.slice(1, -1)).join(' ');
        console.log('Extracted basic text:', text.substring(0, 3000));
    }
}
