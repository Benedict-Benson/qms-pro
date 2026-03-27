const fs = require('fs');
const c = fs.readFileSync('components/ui/QmsModal.vue','utf8');
const fixed = c.replace(/@click="close"/g,'@click.stop="close"').replace(/function close\(\)/,'function close()');
fs.writeFileSync('components/ui/QmsModal.vue', fixed, 'utf8');
console.log('Modal done');
