const http = require('http');

const data = JSON.stringify({ args: [] });

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/getImportsData',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = http.request(options, (res) => {
  console.log(`Status: ${res.statusCode}`);
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    console.log('Body:', body);
    try {
        JSON.parse(body);
        console.log('Successfully parsed JSON');
    } catch (e) {
        console.log('Failed to parse JSON:', e.message);
    }
  });
});

req.on('error', (e) => {
  console.error(`problem with request: ${e.message}`);
});

req.write(data);
req.end();
