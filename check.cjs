const fs = require('fs');

// 1. Fix QC page encoding
let qc = fs.readFileSync('pages/quality-control/index.vue', 'utf8');
qc = qc.replace(/\u00e2\u0080\u0094/g,'-').replace(/\u00e2\u0080\u0099/g,"'").replace(/\u00c2\u00b7/g,'·').replace(/\u00e2\u009c\u0094/g,'✓').replace(/\u00e2\u009c\u0097/g,'✗').replace(/\u00e2\u0086\u0092/g,'→').replace(/\u00e2\u0080\u009c/g,'"').replace(/\u00e2\u0080\u009d/g,'"');
// Simpler - just replace the garbled sequences
qc = qc.split('â€"').join('-').split('â€™').join("'").split('â€˜').join("'").split('Â·').join('·').split('âœ"').join('✓').split('âœ—').join('✗').split('â†'').join('→').split('â€"').join('-');
fs.writeFileSync('pages/quality-control/index.vue', qc, 'utf8');
console.log('QC encoding fixed');

// 2. Check audits
const audit = fs.readFileSync('pages/audits/index.vue', 'utf8');
console.log('Audits lines: ' + audit.split('\n').length);
console.log('Has handleCreate: ' + audit.includes('handleCreate'));
console.log('Has bad tables: ' + (audit.includes('><td') || audit.includes('<table>\n<tbody>')));
