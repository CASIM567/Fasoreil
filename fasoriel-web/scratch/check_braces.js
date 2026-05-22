const fs = require('fs');
const content = fs.readFileSync('c:/Users/USER/Documents/fasoriel-platform/fasoriel-web/src/App.jsx', 'utf8');
let open = 0;
let close = 0;
for (let char of content) {
  if (char === '{') open++;
  if (char === '}') close++;
}
console.log(`Braces: { = ${open}, } = ${close}`);
if (open !== close) console.log('ERROR: Unbalanced braces!');
