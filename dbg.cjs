const fs = require('fs');

// Check which useEquipment is being used
const eq = fs.readFileSync('composables/useEquipment.ts', 'utf8');
console.log('useEquipment.ts first 3 lines:');
console.log(eq.split('\n').slice(0,3).join('\n'));
console.log('Has ts-nocheck:', eq.startsWith('// @ts-nocheck'));
console.log('Stats is reactive:', eq.includes('const stats = reactive'));
console.log('Stats is ref:', eq.includes('const stats = ref'));

// Check useQms still has equipment?
const qms = fs.readFileSync('composables/useQms.ts', 'utf8');
console.log('\nuseQms.ts has useEquipment:', qms.includes('useEquipment'));
console.log('useQms.ts first export:', qms.match(/export const \w+/)?.[0]);
