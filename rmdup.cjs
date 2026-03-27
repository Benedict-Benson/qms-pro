const fs = require('fs');
let qms = fs.readFileSync('composables/useQms.ts', 'utf8');
const before = qms.split('\n').length;

const start = qms.indexOf('// ============ EQUIPMENT ============');
const end = qms.indexOf('// ============ SUPPLIERS ============');

if (start !== -1 && end !== -1) {
  qms = qms.substring(0, start) + qms.substring(end);
  fs.writeFileSync('composables/useQms.ts', qms, 'utf8');
  console.log('Removed useEquipment from useQms.ts: ' + before + ' -> ' + qms.split('\n').length + ' lines');
} else {
  console.log('Section markers not found. start=' + start + ' end=' + end);
}
