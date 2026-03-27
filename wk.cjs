const fs = require('fs');
const c = fs.readFileSync(process.env.USERPROFILE + '/Downloads/KpiCard.vue', 'utf8');
fs.writeFileSync('components/ui/KpiCard.vue', c, 'utf8');
console.log('KpiCard done');
