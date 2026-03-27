const fs = require('fs');
let c = fs.readFileSync('composables/useEquipment.ts', 'utf8');
c = c.replace(
  ".neq('stage', 'closed')\n        row.open_capas = cc ?? 0",
  "row.open_capas = cc ?? 0"
);
fs.writeFileSync('composables/useEquipment.ts', c, 'utf8');
console.log('Fixed. neq removed:', !c.includes(".neq('stage', 'closed')"));
