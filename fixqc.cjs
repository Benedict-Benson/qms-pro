const fs = require('fs');
let c = fs.readFileSync('pages/quality-control/index.vue', 'utf8');
const replacements = [
  ['\u00e2\u0080\u0094', '-'],
  ['\u00e2\u0080\u0093', '-'],
  ['\u00e2\u0080\u0099', "'"],
  ['\u00e2\u0080\u0098', "'"],
  ['\u00e2\u0080\u009c', '"'],
  ['\u00e2\u0080\u009d', '"'],
  ['\u00c2\u00b7', '\u00b7'],
  ['\u00e2\u009c\u0094', '\u2713'],
  ['\u00e2\u009c\u0097', '\u2717'],
  ['\u00e2\u0086\u0092', '\u2192'],
  ['\u00e2\u0095\u0090', ''],
  ['\u00e2\u0094\u0080', ''],
  ['\u00e2\u0094\u0082', ''],
];
for (const [bad, good] of replacements) {
  while (c.includes(bad)) c = c.split(bad).join(good);
}
fs.writeFileSync('pages/quality-control/index.vue', c, 'utf8');
const remaining = (c.match(/\u00e2/g) || []).length;
console.log('Done. Remaining bad chars: ' + remaining);
