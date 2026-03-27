const fs = require('fs');
let c = fs.readFileSync('pages/equipment/index.vue', 'utf8');
c = c.replace(
  '<div class="text-[11.5px] text-slate-500 mt-0.5">Open CAPAs</div>',
  '<div class="text-[11.5px] text-slate-500 mt-0.5">Linked CAPAs</div>'
).replace(
  "stats.openCapas > 0 ? 'text-red-500' : 'text-slate-400'",
  "stats.openCapas > 0 ? 'text-blue-600' : 'text-slate-400'"
);
fs.writeFileSync('pages/equipment/index.vue', c, 'utf8');
console.log('Fixed label:', c.includes('Linked CAPAs'));
