const fs = require('fs');
let c = fs.readFileSync('components/ui/QmsModal.vue', 'utf8');
c = c.replace('v-if=".footer"', 'v-if=".footer"');
fs.writeFileSync('components/ui/QmsModal.vue', c, 'utf8');
console.log('Done');
