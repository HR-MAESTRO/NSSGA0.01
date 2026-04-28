const http = require('http');
const req = http.request({
  host: 'localhost',
  port: 3000,
  path: '/api/getMiningSchoolsData',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  }
}, res => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => console.log(data));
});
req.write(JSON.stringify({args: []}));
req.on('error', (e) => {
  if(e.code === 'ECONNREFUSED') {
     console.log("SERVER_OFFLINE");
  } else {
     console.log(e);
  }
});
req.end();
