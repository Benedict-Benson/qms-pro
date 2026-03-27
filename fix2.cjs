const fs = require('fs');
['pages/audits/index.vue','pages/quality-control/index.vue'].forEach(f => {
  let c = fs.readFileSync(f, 'utf8');
  c = c.replace(/<table([^>]*)>\s*\n(\s*<tr)/g, '<table>\n<tbody>\n');
  c = c.replace(/(<\/tr>\s*\n\s*)<\/table>/g, '</tbody>\n</table>');
  fs.writeFileSync(f, c, 'utf8');
});
console.log('Tables fixed');
