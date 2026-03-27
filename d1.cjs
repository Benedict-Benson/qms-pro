const fs = require('fs');
const c = fs.readFileSync(require('path').join(process.env.USERPROFILE,'Downloads','index.vue'),'utf8');
fs.writeFileSync('pages/index.vue', c, 'utf8');
console.log('Dashboard deployed:', c.split('\n').length, 'lines');
console.log('Has SSR guard:', c.includes('aiInsights?.narratives'));
console.log('Has ClientOnly:', c.includes('ClientOnly'));
