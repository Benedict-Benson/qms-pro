const fs = require('fs');
const c = fs.readFileSync(process.env.USERPROFILE + '/Downloads/index.vue', 'utf8');
fs.mkdirSync('pages/audits', {recursive: true});
fs.writeFileSync('pages/audits/index.vue', c, 'utf8');
console.log('Audits page done: ' + c.length + ' chars');
