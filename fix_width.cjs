const fs = require('fs');
let c = fs.readFileSync('components/ui/QmsModal.vue', 'utf8');
c = c.replace('max-width: px;', 'max-width: \px;');
fs.writeFileSync('components/ui/QmsModal.vue', c, 'utf8');
console.log('Done');
