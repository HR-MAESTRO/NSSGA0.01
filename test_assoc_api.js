const http = require('http');
const data = JSON.stringify({ args: [] });
const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/getStateAssociationsData',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};
const req = http.request(options, (res) => {
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    console.log('--- API Response for getStateAssociationsData ---');
    console.log(body.slice(0, 500));
  });
});
req.write(data);
req.end();
