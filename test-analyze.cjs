const http = require('http');
const fs = require('fs');

const fileData = fs.readFileSync('test-large.md');
const boundary = '----FormBoundary' + Date.now();

const parts = [
  `--${boundary}\r\n`,
  `Content-Disposition: form-data; name="file"; filename="test.md"\r\n`,
  `Content-Type: text/markdown\r\n\r\n`,
];

const body = Buffer.concat([
  Buffer.from(parts.join('')),
  fileData,
  Buffer.from(`\r\n--${boundary}--\r\n`),
]);

console.log('Sending analyze request...');
const start = Date.now();

const req = http.request({
  hostname: 'localhost',
  port: 3001,
  path: '/api/v1/documents/analyze',
  method: 'POST',
  headers: {
    'Content-Type': `multipart/form-data; boundary=${boundary}`,
    'Content-Length': body.length,
  },
  timeout: 180000,
}, (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    console.log(`Status: ${res.statusCode} (${Date.now() - start}ms)`);
    console.log('Body:', data.substring(0, 1000));
  });
});

req.on('error', (e) => console.error('Error:', e.message));
req.on('timeout', () => { console.error('Request timed out'); req.destroy(); });
req.write(body);
req.end();
