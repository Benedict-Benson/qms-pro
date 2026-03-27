const fs = require('fs');
let c = fs.readFileSync('components/ui/QmsModal.vue', 'utf8');
c = c.replace('@click="$emit(', '@click.stop="$emit(').replace('@click.self="$emit(', '@click.self="$emit(');
fs.writeFileSync('components/ui/QmsModal.vue', c, 'utf8');
console.log('Done:', c.includes('@click.stop'));
