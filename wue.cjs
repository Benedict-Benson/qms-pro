const fs = require('fs');
const c = fs.readFileSync(process.env.USERPROFILE + '/Downloads/useEquipment.ts', 'utf8');
fs.writeFileSync('composables/useEquipment.ts', c, 'utf8');
console.log('Done:', c.split('\n').length, 'lines');
