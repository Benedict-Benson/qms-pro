const fs = require('fs');
let c = fs.readFileSync('components/ui/QmsModal.vue', 'utf8');
console.log('Has close fn:', c.includes('function close'));
console.log('Has emit inline:', c.includes('@click="$emit'));
console.log('Lines:', c.split('\n').length);
