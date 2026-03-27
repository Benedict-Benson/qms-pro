const fs = require('fs');
const current = fs.readFileSync('pages/audits/index.vue', 'utf8');
console.log('Current lines:', current.split('\n').length);
console.log('Has overdue banner:', current.includes('overdue'));
console.log('Has compliance tab:', current.includes('compliance'));
console.log('Has CAPA link:', current.includes('createCAPAFromFinding'));
console.log('Has e-signature:', current.includes('signature'));
