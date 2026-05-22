const fs = require('fs');
const content = fs.readFileSync('src/pages/AdminPages.jsx', 'utf8');
const lines = content.split('\n');
const line = lines[553]; // 0-indexed, so line 554
console.log(`Line 554: "${line}"`);
console.log(`Hex: ${Buffer.from(line).toString('hex')}`);
